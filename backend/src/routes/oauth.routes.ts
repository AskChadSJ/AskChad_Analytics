import { Router } from 'express';
import { OAuthController } from '../controllers/oauth.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();
const oauthController = new OAuthController();

// Initiate OAuth flow (requires auth)
router.get('/ghl/authorize', authenticate, (req, res) => oauthController.authorize(req, res));

// OAuth callback (no auth required - state verified instead)
router.get('/ghl/callback', (req, res) => oauthController.callback(req, res));

// Get OAuth status (requires auth)
router.get('/ghl/status', authenticate, (req, res) => oauthController.getStatus(req, res));

export default router;
