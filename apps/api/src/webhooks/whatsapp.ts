import crypto from 'node:crypto';
import { Request, Response } from 'express';
import { orchestratorService } from '../orchestrator/orchestrator.js';

export interface WhatsAppInboundMessage {
  from: string;
  id: string;
  timestamp: string;
  text?: { body: string };
  type: 'text' | 'document' | 'audio' | 'image';
  document?: {
    id: string;
    filename: string;
    mime_type: string;
  };
}

export class WhatsAppWebhookController {
  private verifyToken = process.env.WHATSAPP_VERIFY_TOKEN;
  private appSecret = process.env.WHATSAPP_APP_SECRET;

  private verifySignature(req: Request): boolean {
    const header = req.headers['x-hub-signature-256'];
    if (!this.appSecret || typeof header !== 'string' || !header.startsWith('sha256=')) return false;
    const raw: Buffer = (req as any).rawBody ?? Buffer.from(JSON.stringify(req.body ?? {}));
    const expected = 'sha256=' + crypto.createHmac('sha256', this.appSecret).update(raw).digest('hex');
    try {
      return crypto.timingSafeEqual(Buffer.from(header), Buffer.from(expected));
    } catch {
      return false;
    }
  }

  // Meta Webhook Verification Challenge (GET)
  verifyWebhook = (req: Request, res: Response) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    if (this.verifyToken && mode === 'subscribe' && token === this.verifyToken) {
      console.log('[WhatsApp Webhook] Verification successful');
      return res.status(200).send(challenge);
    }
    return res.status(403).send('Forbidden: Invalid verification token');
  };

  // Inbound Message Handler (POST)
  handleInbound = (req: Request, res: Response) => {
    const signatureVerified = this.verifySignature(req);
    if (this.appSecret && !signatureVerified) {
      return res.status(401).json({ error: 'invalid webhook signature' });
    }

    // 1. FAST ACK: Return 200 OK within <50ms to satisfy WhatsApp 3-second SLA
    res.status(200).json({ status: 'EVENT_RECEIVED' });

    // 2. Asynchronously process payload
    setImmediate(async () => {
      try {
        const body = req.body;
        const entry = body?.entry?.[0];
        const changes = entry?.changes?.[0];
        const value = changes?.value;
        const message: WhatsAppInboundMessage | undefined = value?.messages?.[0];

        if (!message) {
          // May be delivery status update (sent, delivered, read)
          return;
        }

        console.log(`[WhatsApp Webhook] Inbound message from: ${message.from}, type: ${message.type}`);

        let rawText = message.text?.body || '';
        let attachmentNote = '';

        if (message.type === 'document' && message.document) {
          attachmentNote = ` [Attached Pitch Deck: ${message.document.filename} (${message.document.mime_type})]`;
        }

        // Parse startup application text from message
        const applicationId = `wa_${message.from}_${Date.now()}`;
        const startupName = this.extractStartupName(rawText) || `Startup-${message.from.slice(-4)}`;

        const application = {
          id: applicationId,
          startupName,
          founders: [{ name: `WhatsApp Applicant (${message.from})`, role: 'Founder', background: 'Mobile applicant' }],
          problemStatement: rawText || 'Application pitch submitted via WhatsApp document.',
          targetAudience: 'Accelerated cohort target market',
          solutionDescription: `${rawText}${attachmentNote}`,
          sdgGoal: 'SDG 8: Decent Work & Economic Growth',
          tractionMetrics: {
            pilotPartners: ['WhatsApp Onboarding Pipeline'],
          },
          techStackSummary: 'Mobile-first application',
        };

        // Check for interactive conversational intents
        const upper = rawText.toUpperCase();

        if (upper.includes('MILESTONE') || upper.includes('PROOF') || upper.includes('DISBURSE')) {
          if (!signatureVerified) {
            console.log(`[WhatsApp Webhook] Refused unsigned milestone intent from ${message.from}`);
            return;
          }
          console.log(`[WhatsApp Webhook] Detected Milestone submission intent from ${message.from}`);
          const milestoneId = `wa_ms_${message.from}_${Date.now()}`;
          const milestoneResult = await orchestratorService.verifyAndDisburseMilestone({
            milestoneId,
            startupId: `wa_fnd_${message.from.slice(-6)}`,
            startupName: startupName,
            milestoneTitle: 'WhatsApp Milestone Submission',
            milestoneTargetDescription: 'Proof submitted directly via WhatsApp chat',
            submittedProofDetails: rawText + attachmentNote,
            sdg8JobsCreatedReported: 5,
            requestedDisbursementUSD: 500,
            recipientMobileMoney: {
              phoneNumber: message.from.startsWith('+') ? message.from : `+${message.from}`,
              carrierOrNetwork: 'MPESA',
              currency: 'USD',
            },
          });
          console.log(`[WhatsApp Webhook] Milestone verified: ${milestoneResult.status} (Disbursed: $${milestoneResult.disbursement?.disbursedAmount || 0})`);
          return;
        }

        console.log(`[WhatsApp Webhook] Triggering Scorer Agent for application: ${startupName} (${applicationId})`);
        const scoreResult = await orchestratorService.scoreApplication(application);
        console.log(`[WhatsApp Webhook] Application ${applicationId} scored: ${scoreResult.overallScore}/100 (${scoreResult.recommendation})`);

      } catch (err) {
        console.error('[WhatsApp Webhook] Error in async processing:', err);
      }
    });
  };

  private extractStartupName(text: string): string | null {
    const match = text.match(/(?:startup|company|project|name):\s*([A-Za-z0-9\s]+)/i);
    return match ? match[1].trim() : null;
  }
}

export const whatsAppWebhookController = new WhatsAppWebhookController();
