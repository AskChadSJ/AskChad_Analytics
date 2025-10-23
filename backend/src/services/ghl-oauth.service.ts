import { createClient } from '@supabase/supabase-js';
import { EncryptionService } from './encryption.service.js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

export class GHLOAuthService {
  private encryptionService = new EncryptionService();
  private clientId = process.env.GHL_CLIENT_ID;
  private clientSecret = process.env.GHL_CLIENT_SECRET;
  private redirectUri = process.env.GHL_REDIRECT_URI;

  /**
   * Generate authorization URL
   */
  getAuthorizationUrl(state?: string): string {
    const scope = process.env.GHL_AGENCY_SCOPE || 'contacts.readonly locations.readonly';

    const params = new URLSearchParams({
      client_id: this.clientId!,
      redirect_uri: this.redirectUri!,
      response_type: 'code',
      scope,
      ...(state && { state }),
    });

    return `https://marketplace.gohighlevel.com/oauth/chooselocation?${params.toString()}`;
  }

  /**
   * Exchange authorization code for tokens
   */
  async exchangeCodeForTokens(code: string): Promise<{
    access_token: string;
    refresh_token: string;
    expires_in: number;
    scope: string;
  }> {
    const response = await fetch('https://services.leadconnectorhq.com/oauth/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: this.clientId!,
        client_secret: this.clientSecret!,
        grant_type: 'authorization_code',
        code,
        redirect_uri: this.redirectUri!,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`OAuth token exchange failed: ${error}`);
    }

    return response.json();
  }

  /**
   * Refresh access token
   */
  async refreshAccessToken(refreshToken: string): Promise<{
    access_token: string;
    refresh_token: string;
    expires_in: number;
  }> {
    const response = await fetch('https://services.leadconnectorhq.com/oauth/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: this.clientId!,
        client_secret: this.clientSecret!,
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Token refresh failed: ${error}`);
    }

    return response.json();
  }

  /**
   * Store OAuth connection in database
   */
  async storeOAuthConnection(
    tokens: any,
    userId: string,
    agencyId?: string
  ): Promise<void> {
    const encryptedAccessToken = this.encryptionService.encrypt(tokens.access_token);
    const encryptedRefreshToken = this.encryptionService.encrypt(tokens.refresh_token);

    const expiresAt = new Date();
    expiresAt.setSeconds(expiresAt.getSeconds() + tokens.expires_in);

    const { error } = await supabase.from('oauth_connections').insert({
      provider: 'ghl',
      access_token: encryptedAccessToken,
      refresh_token: encryptedRefreshToken,
      token_expires_at: expiresAt.toISOString(),
      scope: tokens.scope,
      agency_id: agencyId,
      created_by: userId,
      is_active: true,
    });

    if (error) {
      throw new Error('Failed to store OAuth connection');
    }
  }

  /**
   * Get active OAuth connection
   */
  async getActiveConnection(userId?: string): Promise<any> {
    let query = supabase
      .from('oauth_connections')
      .select('*')
      .eq('provider', 'ghl')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (userId) {
      query = query.eq('created_by', userId);
    }

    const { data, error } = await query.limit(1).single();

    if (error || !data) {
      return null;
    }

    // Decrypt tokens
    return {
      ...data,
      access_token: this.encryptionService.decrypt(data.access_token),
      refresh_token: this.encryptionService.decrypt(data.refresh_token),
    };
  }
}
