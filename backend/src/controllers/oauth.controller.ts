import { Request, Response } from 'express';
import { GHLOAuthService } from '../services/ghl-oauth.service.js';

const oauthService = new GHLOAuthService();

export class OAuthController {
  /**
   * Initiate OAuth flow - redirect to GHL
   */
  async authorize(req: Request, res: Response): Promise<void> {
    try {
      const user = req.user!;

      // Generate state to prevent CSRF
      const state = Buffer.from(JSON.stringify({ userId: user.userId })).toString('base64');

      const authUrl = oauthService.getAuthorizationUrl(state);

      res.redirect(authUrl);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Authorization failed';
      res.status(500).json({ error: message });
    }
  }

  /**
   * Handle OAuth callback from GHL
   */
  async callback(req: Request, res: Response): Promise<void> {
    try {
      const { code, state } = req.query;

      if (!code) {
        res.status(400).json({ error: 'Authorization code not provided' });
        return;
      }

      // Decode state to get user ID
      const stateData = state
        ? JSON.parse(Buffer.from(state as string, 'base64').toString())
        : null;

      // Exchange code for tokens
      const tokens = await oauthService.exchangeCodeForTokens(code as string);

      // Store in database
      await oauthService.storeOAuthConnection(
        tokens,
        stateData?.userId || req.user?.userId
      );

      // Redirect to frontend success page
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
      res.redirect(`${frontendUrl}/settings?oauth=success`);
    } catch (error) {
      console.error('OAuth callback error:', error);
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
      res.redirect(`${frontendUrl}/settings?oauth=error`);
    }
  }

  /**
   * Get current OAuth connection status
   */
  async getStatus(req: Request, res: Response): Promise<void> {
    try {
      const user = req.user!;

      const connection = await oauthService.getActiveConnection(
        user.role === 'platform_admin' ? undefined : user.userId
      );

      if (!connection) {
        res.json({ connected: false });
        return;
      }

      // Don't send tokens to client
      res.json({
        connected: true,
        expiresAt: connection.token_expires_at,
        scope: connection.scope,
        createdAt: connection.created_at,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to get status';
      res.status(500).json({ error: message });
    }
  }
}
