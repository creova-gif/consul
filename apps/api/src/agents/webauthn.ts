import crypto from 'node:crypto';
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server';
import { consulDb } from '../db/sqlite.js';

/**
 * WebAuthn signing ceremonies for the vault — hardware-bound signatures.
 *
 * Two ceremonies, both challenge-bound and single-use:
 *
 *   register — binds an authenticator credential to a signer role+name.
 *     Attestation type 'none': we record the credential's public key and
 *     counter; no attestation trust chain is claimed.
 *
 *   sign — issues an assertion challenge bound to (actionId, signerRole,
 *     signerName). The vault verifies the authenticator's ECDSA signature
 *     over authenticatorData + clientDataHash (which contains this very
 *     challenge) — the signature is cryptographically bound to the action
 *     the challenge was issued for. The stored signature IS the
 *     authenticator signature, scheme 'WEBAUTHN'.
 *
 * Verification runs through injected SimpleWebAuthn functions so the
 * ceremony lifecycle (challenge issue/consume, role binding, replay
 * rejection) is unit-testable without a hardware authenticator.
 */

export interface WebAuthnDeps {
  generateRegistrationOptions: typeof generateRegistrationOptions;
  verifyRegistrationResponse: typeof verifyRegistrationResponse;
  generateAuthenticationOptions: typeof generateAuthenticationOptions;
  verifyAuthenticationResponse: typeof verifyAuthenticationResponse;
}

const CHALLENGE_TTL_MS = 10 * 60_000;

function hex(buf: Uint8Array): string {
  return Buffer.from(buf).toString('hex');
}

function unhex(s: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(Buffer.from(s, 'hex'));
}

function b64urlToHex(s: string): string {
  return Buffer.from(s, 'base64url').toString('hex');
}

export class VaultWebAuthnService {
  constructor(
    private deps: WebAuthnDeps = {
      generateRegistrationOptions,
      verifyRegistrationResponse,
      generateAuthenticationOptions,
      verifyAuthenticationResponse,
    }
  ) {}

  get rpId(): string {
    return process.env.WEBAUTHN_RP_ID || 'localhost';
  }

  get expectedOrigin(): string | string[] {
    return (process.env.WEBAUTHN_ORIGIN || 'http://localhost:3000').split(',').map(s => s.trim());
  }

  private saveChallenge(purpose: string, context: Record<string, unknown>, challenge: string) {
    consulDb.saveWebAuthnChallenge({
      challenge,
      purpose,
      context_json: JSON.stringify(context),
      expires_at: new Date(Date.now() + CHALLENGE_TTL_MS).toISOString(),
      created_at: new Date().toISOString(),
    });
  }

  private takeChallenge(challenge: string, purpose: string): Record<string, unknown> {
    const row = consulDb.takeWebAuthnChallenge(challenge, purpose);
    if (!row) throw new Error('WebAuthn challenge is invalid, expired, or already used — issue a fresh ceremony.');
    return JSON.parse(row.context_json) as Record<string, unknown>;
  }

  async issueRegistrationOptions(signerRole: string, signerName: string) {
    const existing = consulDb.listWebAuthnCredentials(signerRole, signerName);
    const options = await this.deps.generateRegistrationOptions({
      rpName: 'Consul Vault',
      rpID: this.rpId,
      userName: `${signerRole}:${signerName}`,
      userDisplayName: `${signerName} (${signerRole})`,
      attestationType: 'none',
      excludeCredentials: existing.map(c => ({ id: c.credential_id, transports: JSON.parse(c.transports ?? '[]') })),
      authenticatorSelection: { residentKey: 'preferred', userVerification: 'required' },
    });
    this.saveChallenge('register', { signerRole, signerName }, options.challenge);
    return options;
  }

  async verifyRegistration(challenge: string, response: unknown) {
    const ctx = this.takeChallenge(challenge, 'register');
    const result = await this.deps.verifyRegistrationResponse({
      response: response as never,
      expectedChallenge: challenge,
      expectedOrigin: this.expectedOrigin,
      expectedRPID: this.rpId,
    });
    if (!result.verified || !result.registrationInfo) {
      throw new Error('WebAuthn attestation verification failed — credential not stored.');
    }
    const cred = result.registrationInfo.credential;
    consulDb.saveWebAuthnCredential({
      credential_id: cred.id,
      signer_role: String(ctx.signerRole),
      signer_name: String(ctx.signerName),
      public_key: hex(cred.publicKey),
      counter: cred.counter,
      transports: JSON.stringify(cred.transports ?? []),
      registered_at: new Date().toISOString(),
    });
    consulDb.appendAuditEvent('vault.webauthn_credential_registered', {
      credentialId: cred.id,
      signerRole: ctx.signerRole,
      signerName: ctx.signerName,
    });
    return { credentialId: cred.id, signerRole: ctx.signerRole, signerName: ctx.signerName };
  }

  async issueSignOptions(actionId: string, signerRole: string, signerName: string) {
    const creds = consulDb.listWebAuthnCredentials(signerRole, signerName);
    if (creds.length === 0) {
      throw new Error(`No hardware credential registered for ${signerRole} (${signerName}) — register a key first or use the dev HMAC path.`);
    }
    const options = await this.deps.generateAuthenticationOptions({
      rpID: this.rpId,
      allowCredentials: creds.map(c => ({ id: c.credential_id, transports: JSON.parse(c.transports ?? '[]') })),
      userVerification: 'required',
    });
    this.saveChallenge('sign', { actionId, signerRole, signerName }, options.challenge);
    return options;
  }

  /**
   * Verifies an assertion for a sign ceremony. Consumes the challenge
   * (single-use) and checks the credential is bound to the signer's
   * role+name and the challenge to this actionId.
   */
  async verifySignAssertion(challenge: string, expectedActionId: string, response: { id: string; response: { signature: string } } & Record<string, unknown>) {
    const ctx = this.takeChallenge(challenge, 'sign');
    if (ctx.actionId !== expectedActionId) {
      throw new Error('Sign challenge was issued for a different action — refusing to bind.');
    }
    const cred = consulDb.getWebAuthnCredential(response.id);
    if (!cred || cred.signer_role !== ctx.signerRole || cred.signer_name !== ctx.signerName) {
      throw new Error('Credential is not bound to the signer this challenge was issued for.');
    }
    const result = await this.deps.verifyAuthenticationResponse({
      response: response as never,
      expectedChallenge: challenge,
      expectedOrigin: this.expectedOrigin,
      expectedRPID: this.rpId,
      credential: {
        id: cred.credential_id,
        publicKey: unhex(cred.public_key),
        counter: cred.counter,
        transports: JSON.parse(cred.transports ?? '[]'),
      },
    });
    if (!result.verified) {
      throw new Error('WebAuthn assertion verification failed — signature not recorded.');
    }
    consulDb.bumpWebAuthnCounter(cred.credential_id, result.authenticationInfo.newCounter);
    consulDb.appendAuditEvent('vault.webauthn_assertion_verified', {
      credentialId: cred.credential_id,
      actionId: expectedActionId,
      signerRole: cred.signer_role,
      signerName: cred.signer_name,
    });
    return {
      credentialId: cred.credential_id,
      signerRole: cred.signer_role,
      signerName: cred.signer_name,
      signatureHash: b64urlToHex(response.response.signature),
      signerPublicKey: cred.public_key,
    };
  }

  hasCredentials(signerRole: string, signerName: string): boolean {
    return consulDb.listWebAuthnCredentials(signerRole, signerName).length > 0;
  }

  listCredentials() {
    return consulDb.listWebAuthnCredentials().map(c => ({
      credentialId: c.credential_id,
      signerRole: c.signer_role,
      signerName: c.signer_name,
      counter: c.counter,
      registeredAt: c.registered_at,
    }));
  }

  /** Deterministic challenge id for audit correlation — not the challenge itself. */
  static challengeDigest(challenge: string): string {
    return crypto.createHash('sha256').update(challenge).digest('hex').slice(0, 16);
  }
}

export const vaultWebAuthn = new VaultWebAuthnService();
