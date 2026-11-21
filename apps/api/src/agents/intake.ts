/**
 * Public intake — the /apply admissions surface. Anonymous by design:
 * validated strictly, rate-limited tighter than member routes, scored
 * only through the simulation provider (an anonymous caller must never
 * spend member API keys), and audit-provenanced as 'public-intake' so
 * an unauthenticated submission is never confused with a member action.
 */

export interface IntakeValidation {
  ok: boolean;
  error?: string;
  application?: Record<string, unknown>;
}

const MAX_STRING = 2_000;
const MAX_NAME = 200;

function cap(value: unknown, max = MAX_STRING): unknown {
  return typeof value === 'string' ? value.slice(0, max) : value;
}

export function validateIntakeApplication(raw: unknown): IntakeValidation {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Missing application payload' };
  }
  const app = (raw as { application?: unknown }).application;
  if (!app || typeof app !== 'object' || Array.isArray(app)) {
    return { ok: false, error: 'Missing application object' };
  }
  const record = app as Record<string, unknown>;
  if (typeof record.startupName !== 'string' || !record.startupName.trim()) {
    return { ok: false, error: 'application.startupName is required' };
  }

  const application: Record<string, unknown> = { ...record };
  application.startupName = cap(record.startupName, MAX_NAME);
  for (const key of ['problemStatement', 'targetAudience', 'solutionDescription', 'techStackSummary', 'sdgGoal']) {
    application[key] = cap(record[key]);
  }
  if (Array.isArray(record.founders)) {
    application.founders = record.founders.slice(0, 10).map(f => {
      const founder = (f ?? {}) as Record<string, unknown>;
      return { name: cap(founder.name, MAX_NAME), role: cap(founder.role, MAX_NAME), background: cap(founder.background) };
    });
  }
  return { ok: true, application };
}
