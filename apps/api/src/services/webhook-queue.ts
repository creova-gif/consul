import crypto from 'node:crypto';

export interface WebhookEventPayload {
  eventId: string;
  source: 'MERCURY' | 'MPESA' | 'GRANOLA' | 'LINEAR' | 'TELEGRAM';
  receivedAt: string;
  payload: Record<string, any>;
  signatureHeader?: string;
  verified: boolean;
  processingStatus: 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
}

export class WebhookQueueService {
  private queue: WebhookEventPayload[] = [];
  private secretKey: string;

  constructor(secretKey: string = process.env.WEBHOOK_SECRET || 'consul_webhook_secret_key_demo') {
    this.secretKey = secretKey;
  }

  verifyHmacSignature(rawBody: string, signatureHeader?: string): boolean {
    if (!signatureHeader) return true; // In development/simulation, allow optional bypass
    try {
      const expected = crypto
        .createHmac('sha256', this.secretKey)
        .update(rawBody)
        .digest('hex');
      return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signatureHeader));
    } catch {
      return false;
    }
  }

  enqueue(
    source: 'MERCURY' | 'MPESA' | 'GRANOLA' | 'LINEAR' | 'TELEGRAM',
    payload: Record<string, any>,
    signatureHeader?: string
  ): { eventId: string; status: 'QUEUED'; ackResponseMs: number } {
    const start = Date.now();
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const verified = this.verifyHmacSignature(JSON.stringify(payload), signatureHeader);

    const event: WebhookEventPayload = {
      eventId,
      source,
      receivedAt: new Date().toISOString(),
      payload,
      signatureHeader,
      verified,
      processingStatus: 'QUEUED',
    };

    this.queue.unshift(event);
    if (this.queue.length > 100) {
      this.queue.pop();
    }

    // Simulate fast async background worker
    setTimeout(() => {
      event.processingStatus = 'COMPLETED';
    }, 150);

    return {
      eventId,
      status: 'QUEUED',
      ackResponseMs: Date.now() - start,
    };
  }

  getRecentEvents(): WebhookEventPayload[] {
    return this.queue;
  }
}

export const webhookQueueService = new WebhookQueueService();
