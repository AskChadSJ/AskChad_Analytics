import { Request, Response } from 'express';
import { GHLWebhookService } from '../services/ghl-webhook.service.js';

const webhookService = new GHLWebhookService();

export class WebhookController {
  async handleGHL(req: Request, res: Response): Promise<void> {
    try {
      const signature = req.headers['x-ghl-signature'] as string;
      const payload = JSON.stringify(req.body);

      // Verify signature
      if (signature && !webhookService.verifySignature(payload, signature)) {
        res.status(401).json({ error: 'Invalid webhook signature' });
        return;
      }

      // Extract event data
      const event = {
        type: req.body.type || req.body.event_type,
        locationId: req.body.locationId || req.body.location_id,
        contactId: req.body.contactId || req.body.contact_id || req.body.id,
        timestamp: req.body.timestamp || req.body.created_at || new Date().toISOString(),
        data: req.body.data || req.body,
      };

      // Process webhook
      await webhookService.processWebhook(event);

      // Always respond with 200 to acknowledge receipt
      res.status(200).json({ success: true, message: 'Webhook processed' });
    } catch (error) {
      console.error('Webhook processing error:', error);

      // Still respond with 200 to prevent GHL from retrying
      res.status(200).json({
        success: false,
        error: error instanceof Error ? error.message : 'Processing failed',
      });
    }
  }
}
