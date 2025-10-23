import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

export interface WebhookEvent {
  type: string;
  locationId: string;
  contactId: string;
  timestamp: string;
  data: any;
}

export class GHLWebhookService {
  /**
   * Verify webhook signature from GHL
   */
  verifySignature(payload: string, signature: string): boolean {
    const secret = process.env.GHL_WEBHOOK_SECRET;

    if (!secret) {
      console.warn('GHL_WEBHOOK_SECRET not configured, skipping signature verification');
      return true; // Allow in development
    }

    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex');

    return signature === expectedSignature;
  }

  /**
   * Map GHL event type to our event types
   */
  private mapEventType(ghlEventType: string): string | null {
    const mapping: Record<string, string> = {
      'contact.created': 'lead_created',
      'contact_create': 'lead_created',
      'lead.created': 'lead_created',
      'message.inbound': 'responded',
      'opportunity.won': 'won',
      'opportunity.lost': 'lost',
      'appointment.showed': 'showed',
      'appointment.no_show': 'no_show',
      'appointment.cancelled': 'canceled',
      'appointment.canceled': 'canceled',
    };

    return mapping[ghlEventType.toLowerCase()] || null;
  }

  /**
   * Extract UTM parameters from contact custom fields or other data
   */
  private extractUTMParameters(data: any): {
    utm_source?: string;
    utm_medium?: string;
    utm_campaign?: string;
    utm_audience?: string;
    utm_ad?: string;
    utm_leadform?: string;
  } {
    const customFields = data.customFields || data.custom_fields || {};

    return {
      utm_source: customFields.utm_source || data.utm_source,
      utm_medium: customFields.utm_medium || data.utm_medium,
      utm_campaign: customFields.utm_campaign || data.utm_campaign,
      utm_audience: customFields.utm_audience || data.utm_audience,
      utm_ad: customFields.utm_ad || data.utm_ad,
      utm_leadform: customFields.utm_leadform || data.utm_leadform,
    };
  }

  /**
   * Process incoming webhook and store in database
   */
  async processWebhook(event: WebhookEvent): Promise<void> {
    const eventType = this.mapEventType(event.type);

    if (!eventType) {
      console.log(`Ignoring unknown event type: ${event.type}`);
      return;
    }

    // Find company by location_id
    const { data: company } = await supabase
      .from('companies')
      .select('id')
      .eq('ghl_location_id', event.locationId)
      .single();

    const utmParams = this.extractUTMParameters(event.data);

    // Extract additional data
    const assignee = event.data.assignedTo || event.data.assigned_to || event.data.owner;
    const state = event.data.state || event.data.status;
    const newTag = event.data.newTag || event.data.tag_added;
    const allTags = Array.isArray(event.data.tags)
      ? event.data.tags.join(', ')
      : event.data.tags;

    // Insert into data_analytics
    const { error } = await supabase.from('data_analytics').insert({
      ghl_contact_id: event.contactId,
      location_id: event.locationId,
      company_id: company?.id,
      event_type: eventType,
      event_timestamp: event.timestamp,
      assignee,
      state,
      new_tag: newTag,
      all_tags: allTags,
      ...utmParams,
    });

    if (error) {
      console.error('Failed to insert analytics data:', error);
      throw new Error('Failed to store webhook data');
    }

    console.log(`✅ Stored ${eventType} event for contact ${event.contactId}`);
  }
}
