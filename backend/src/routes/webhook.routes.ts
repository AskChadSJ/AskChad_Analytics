import { Router } from 'express';
import { WebhookController } from '../controllers/webhook.controller.js';

const router = Router();
const webhookController = new WebhookController();

// GHL webhook endpoint (no auth required - verified by signature)
router.post('/ghl', (req, res) => webhookController.handleGHL(req, res));

export default router;
