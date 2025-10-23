import { createClient } from '@supabase/supabase-js';
import { DateRange, parseDateRange } from '../utils/date-range.utils.js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

export interface AnalyticsFilters {
  companyId?: string;
  startDate?: string;
  endDate?: string;
  range?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}

export class AnalyticsService {
  private buildQuery(filters: AnalyticsFilters) {
    let query = supabase.from('data_analytics').select('*');

    if (filters.companyId) {
      query = query.eq('company_id', filters.companyId);
    }

    const dateRange = parseDateRange(filters.startDate, filters.endDate, filters.range);
    query = query.gte('event_timestamp', dateRange.start.toISOString());
    query = query.lte('event_timestamp', dateRange.end.toISOString());

    if (filters.utmSource) {
      query = query.eq('utm_source', filters.utmSource);
    }

    if (filters.utmMedium) {
      query = query.eq('utm_medium', filters.utmMedium);
    }

    if (filters.utmCampaign) {
      query = query.eq('utm_campaign', filters.utmCampaign);
    }

    return query;
  }

  /**
   * Metric 1: Leads Created
   * Count of lead_created events
   */
  async getLeadsCreated(filters: AnalyticsFilters) {
    const query = this.buildQuery(filters).eq('event_type', 'lead_created');

    const { data, error, count } = await query;

    if (error) {
      throw new Error('Failed to fetch leads created');
    }

    return {
      count: data?.length || 0,
      leads: data || [],
    };
  }

  /**
   * Metric 2: Response Rate
   * Percentage of leads that have responded
   */
  async getResponseRate(filters: AnalyticsFilters) {
    // Get all lead IDs in the date range
    const leadsQuery = this.buildQuery(filters).eq('event_type', 'lead_created');
    const { data: leads, error: leadsError } = await leadsQuery;

    if (leadsError) {
      throw new Error('Failed to fetch leads for response rate');
    }

    const totalLeads = leads?.length || 0;

    if (totalLeads === 0) {
      return {
        totalLeads: 0,
        responded: 0,
        responseRate: 0,
      };
    }

    // Get unique contact IDs that responded
    const respondedQuery = this.buildQuery(filters).eq('event_type', 'responded');
    const { data: responses, error: responsesError } = await respondedQuery;

    if (responsesError) {
      throw new Error('Failed to fetch responses');
    }

    const uniqueResponded = new Set(responses?.map((r) => r.ghl_contact_id) || []);
    const respondedCount = uniqueResponded.size;

    return {
      totalLeads,
      responded: respondedCount,
      responseRate: totalLeads > 0 ? (respondedCount / totalLeads) * 100 : 0,
    };
  }

  /**
   * Metric 3: Conversion Rate
   * Won vs Lost percentages
   */
  async getConversionRate(filters: AnalyticsFilters) {
    const wonQuery = this.buildQuery(filters).eq('event_type', 'won');
    const lostQuery = this.buildQuery(filters).eq('event_type', 'lost');

    const [wonResult, lostResult] = await Promise.all([
      wonQuery,
      lostQuery,
    ]);

    if (wonResult.error || lostResult.error) {
      throw new Error('Failed to fetch conversion data');
    }

    const won = wonResult.data?.length || 0;
    const lost = lostResult.data?.length || 0;
    const total = won + lost;

    return {
      won,
      lost,
      total,
      conversionRate: total > 0 ? (won / total) * 100 : 0,
    };
  }

  /**
   * Metric 4: Appointment Stats
   * Showed, No Show, Canceled breakdown
   */
  async getAppointmentStats(filters: AnalyticsFilters) {
    const showedQuery = this.buildQuery(filters).eq('event_type', 'showed');
    const noShowQuery = this.buildQuery(filters).eq('event_type', 'no_show');
    const canceledQuery = this.buildQuery(filters).eq('event_type', 'canceled');

    const [showedResult, noShowResult, canceledResult] = await Promise.all([
      showedQuery,
      noShowQuery,
      canceledQuery,
    ]);

    if (showedResult.error || noShowResult.error || canceledResult.error) {
      throw new Error('Failed to fetch appointment stats');
    }

    const showed = showedResult.data?.length || 0;
    const noShow = noShowResult.data?.length || 0;
    const canceled = canceledResult.data?.length || 0;
    const total = showed + noShow + canceled;

    return {
      showed,
      noShow,
      canceled,
      total,
      showRate: total > 0 ? (showed / total) * 100 : 0,
    };
  }

  /**
   * Metric 5: Timeline
   * Leads over time (daily breakdown)
   */
  async getTimeline(filters: AnalyticsFilters, groupBy: 'day' | 'week' | 'month' = 'day') {
    const query = this.buildQuery(filters).eq('event_type', 'lead_created').order('event_timestamp');

    const { data, error } = await query;

    if (error) {
      throw new Error('Failed to fetch timeline data');
    }

    // Group by date
    const grouped: Record<string, number> = {};

    data?.forEach((event) => {
      const date = new Date(event.event_timestamp);
      let key: string;

      if (groupBy === 'day') {
        key = date.toISOString().split('T')[0];
      } else if (groupBy === 'week') {
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay());
        key = weekStart.toISOString().split('T')[0];
      } else {
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      }

      grouped[key] = (grouped[key] || 0) + 1;
    });

    const timeline = Object.entries(grouped)
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return {
      timeline,
      total: data?.length || 0,
    };
  }

  /**
   * Metric 6: UTM Analysis
   * Breakdown by UTM parameters
   */
  async getUTMAnalysis(filters: AnalyticsFilters) {
    const query = this.buildQuery(filters).eq('event_type', 'lead_created');

    const { data, error } = await query;

    if (error) {
      throw new Error('Failed to fetch UTM data');
    }

    const bySource: Record<string, number> = {};
    const byMedium: Record<string, number> = {};
    const byCampaign: Record<string, number> = {};
    const byAudience: Record<string, number> = {};
    const byAd: Record<string, number> = {};
    const byLeadform: Record<string, number> = {};

    data?.forEach((event) => {
      if (event.utm_source) {
        bySource[event.utm_source] = (bySource[event.utm_source] || 0) + 1;
      }
      if (event.utm_medium) {
        byMedium[event.utm_medium] = (byMedium[event.utm_medium] || 0) + 1;
      }
      if (event.utm_campaign) {
        byCampaign[event.utm_campaign] = (byCampaign[event.utm_campaign] || 0) + 1;
      }
      if (event.utm_audience) {
        byAudience[event.utm_audience] = (byAudience[event.utm_audience] || 0) + 1;
      }
      if (event.utm_ad) {
        byAd[event.utm_ad] = (byAd[event.utm_ad] || 0) + 1;
      }
      if (event.utm_leadform) {
        byLeadform[event.utm_leadform] = (byLeadform[event.utm_leadform] || 0) + 1;
      }
    });

    return {
      bySource: Object.entries(bySource).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
      byMedium: Object.entries(byMedium).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
      byCampaign: Object.entries(byCampaign).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
      byAudience: Object.entries(byAudience).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
      byAd: Object.entries(byAd).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
      byLeadform: Object.entries(byLeadform).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
      total: data?.length || 0,
    };
  }

  /**
   * Metric 7: Assignee Performance
   * Stats by assignee
   */
  async getAssigneePerformance(filters: AnalyticsFilters) {
    const query = this.buildQuery(filters);

    const { data, error } = await query;

    if (error) {
      throw new Error('Failed to fetch assignee data');
    }

    const byAssignee: Record<string, {
      leads: number;
      responded: number;
      won: number;
      lost: number;
      showed: number;
      noShow: number;
    }> = {};

    data?.forEach((event) => {
      const assignee = event.assignee || 'Unassigned';

      if (!byAssignee[assignee]) {
        byAssignee[assignee] = {
          leads: 0,
          responded: 0,
          won: 0,
          lost: 0,
          showed: 0,
          noShow: 0,
        };
      }

      if (event.event_type === 'lead_created') byAssignee[assignee].leads++;
      if (event.event_type === 'responded') byAssignee[assignee].responded++;
      if (event.event_type === 'won') byAssignee[assignee].won++;
      if (event.event_type === 'lost') byAssignee[assignee].lost++;
      if (event.event_type === 'showed') byAssignee[assignee].showed++;
      if (event.event_type === 'no_show') byAssignee[assignee].noShow++;
    });

    const performance = Object.entries(byAssignee).map(([assignee, stats]) => ({
      assignee,
      ...stats,
      responseRate: stats.leads > 0 ? (stats.responded / stats.leads) * 100 : 0,
      conversionRate: (stats.won + stats.lost) > 0 ? (stats.won / (stats.won + stats.lost)) * 100 : 0,
    })).sort((a, b) => b.leads - a.leads);

    return {
      performance,
      totalAssignees: performance.length,
    };
  }

  /**
   * Get all metrics at once for dashboard
   */
  async getDashboardMetrics(filters: AnalyticsFilters) {
    const [
      leadsCreated,
      responseRate,
      conversionRate,
      appointmentStats,
      timeline,
      utmAnalysis,
      assigneePerformance,
    ] = await Promise.all([
      this.getLeadsCreated(filters),
      this.getResponseRate(filters),
      this.getConversionRate(filters),
      this.getAppointmentStats(filters),
      this.getTimeline(filters),
      this.getUTMAnalysis(filters),
      this.getAssigneePerformance(filters),
    ]);

    return {
      leadsCreated,
      responseRate,
      conversionRate,
      appointmentStats,
      timeline,
      utmAnalysis,
      assigneePerformance,
    };
  }
}
