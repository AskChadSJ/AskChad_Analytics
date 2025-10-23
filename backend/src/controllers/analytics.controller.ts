import { Request, Response } from 'express';
import { AnalyticsService } from '../services/analytics.service.js';
import { CompanyService } from '../services/company.service.js';

const analyticsService = new AnalyticsService();
const companyService = new CompanyService();

export class AnalyticsController {
  private async validateCompanyAccess(req: Request): Promise<string | null> {
    const user = req.user!;
    const companyId = req.query.companyId as string;

    // If no company specified and user is not platform_admin, return null
    if (!companyId && user.role !== 'platform_admin') {
      return null;
    }

    // Platform admins can access any company or all companies
    if (user.role === 'platform_admin') {
      return companyId || undefined;
    }

    // For non-admins, verify they have access to the requested company
    if (companyId) {
      const userCompanies = await companyService.getCompaniesByUser(user.userId);
      const hasAccess = userCompanies.some((c: any) => c.id === companyId);

      if (!hasAccess) {
        throw new Error('Access denied to this company');
      }

      return companyId;
    }

    return null;
  }

  private buildFilters(req: Request, companyId?: string) {
    return {
      companyId,
      startDate: req.query.startDate as string,
      endDate: req.query.endDate as string,
      range: req.query.range as string,
      utmSource: req.query.utmSource as string,
      utmMedium: req.query.utmMedium as string,
      utmCampaign: req.query.utmCampaign as string,
    };
  }

  async getDashboard(req: Request, res: Response): Promise<void> {
    try {
      const companyId = await this.validateCompanyAccess(req);
      const filters = this.buildFilters(req, companyId);

      const metrics = await analyticsService.getDashboardMetrics(filters);

      res.json({ metrics });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch dashboard metrics';
      const status = message.includes('Access denied') ? 403 : 500;
      res.status(status).json({ error: message });
    }
  }

  async getLeadsCreated(req: Request, res: Response): Promise<void> {
    try {
      const companyId = await this.validateCompanyAccess(req);
      const filters = this.buildFilters(req, companyId);

      const data = await analyticsService.getLeadsCreated(filters);

      res.json(data);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch leads';
      const status = message.includes('Access denied') ? 403 : 500;
      res.status(status).json({ error: message });
    }
  }

  async getResponseRate(req: Request, res: Response): Promise<void> {
    try {
      const companyId = await this.validateCompanyAccess(req);
      const filters = this.buildFilters(req, companyId);

      const data = await analyticsService.getResponseRate(filters);

      res.json(data);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch response rate';
      const status = message.includes('Access denied') ? 403 : 500;
      res.status(status).json({ error: message });
    }
  }

  async getConversionRate(req: Request, res: Response): Promise<void> {
    try {
      const companyId = await this.validateCompanyAccess(req);
      const filters = this.buildFilters(req, companyId);

      const data = await analyticsService.getConversionRate(filters);

      res.json(data);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch conversion rate';
      const status = message.includes('Access denied') ? 403 : 500;
      res.status(status).json({ error: message });
    }
  }

  async getAppointmentStats(req: Request, res: Response): Promise<void> {
    try {
      const companyId = await this.validateCompanyAccess(req);
      const filters = this.buildFilters(req, companyId);

      const data = await analyticsService.getAppointmentStats(filters);

      res.json(data);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch appointment stats';
      const status = message.includes('Access denied') ? 403 : 500;
      res.status(status).json({ error: message });
    }
  }

  async getTimeline(req: Request, res: Response): Promise<void> {
    try {
      const companyId = await this.validateCompanyAccess(req);
      const filters = this.buildFilters(req, companyId);
      const groupBy = (req.query.groupBy as 'day' | 'week' | 'month') || 'day';

      const data = await analyticsService.getTimeline(filters, groupBy);

      res.json(data);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch timeline';
      const status = message.includes('Access denied') ? 403 : 500;
      res.status(status).json({ error: message });
    }
  }

  async getUTMAnalysis(req: Request, res: Response): Promise<void> {
    try {
      const companyId = await this.validateCompanyAccess(req);
      const filters = this.buildFilters(req, companyId);

      const data = await analyticsService.getUTMAnalysis(filters);

      res.json(data);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch UTM analysis';
      const status = message.includes('Access denied') ? 403 : 500;
      res.status(status).json({ error: message });
    }
  }

  async getAssigneePerformance(req: Request, res: Response): Promise<void> {
    try {
      const companyId = await this.validateCompanyAccess(req);
      const filters = this.buildFilters(req, companyId);

      const data = await analyticsService.getAssigneePerformance(filters);

      res.json(data);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch assignee performance';
      const status = message.includes('Access denied') ? 403 : 500;
      res.status(status).json({ error: message });
    }
  }
}
