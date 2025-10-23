import { Request, Response } from 'express';
import { CompanyService } from '../services/company.service.js';

const companyService = new CompanyService();

export class CompanyController {
  async getAll(req: Request, res: Response): Promise<void> {
    try {
      const user = req.user!;

      let companies;

      if (user.role === 'platform_admin') {
        // Platform admins see all companies
        companies = await companyService.getAllCompanies();
      } else {
        // Others only see their assigned companies
        companies = await companyService.getCompaniesByUser(user.userId);
      }

      res.json({ companies });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch companies';
      res.status(500).json({ error: message });
    }
  }

  async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const user = req.user!;

      const company = await companyService.getCompanyById(id);

      // Check access: platform_admin can access any, others must be assigned
      if (user.role !== 'platform_admin') {
        const userCompanies = await companyService.getCompaniesByUser(user.userId);
        const hasAccess = userCompanies.some((c: any) => c.id === id);

        if (!hasAccess) {
          res.status(403).json({ error: 'Access denied to this company' });
          return;
        }
      }

      res.json({ company });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch company';
      res.status(404).json({ error: message });
    }
  }

  async create(req: Request, res: Response): Promise<void> {
    try {
      const { name, address, city, state, zip, phone_number, ghl_location_id, location_url, default_date_range } = req.body;

      if (!name || !ghl_location_id) {
        res.status(400).json({ error: 'Name and GHL location ID are required' });
        return;
      }

      const company = await companyService.createCompany({
        name,
        address,
        city,
        state,
        zip,
        phone_number,
        ghl_location_id,
        location_url,
        default_date_range,
      });

      res.status(201).json({ company });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create company';
      res.status(400).json({ error: message });
    }
  }

  async update(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const updates = req.body;

      const company = await companyService.updateCompany(id, updates);

      res.json({ company });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update company';
      res.status(400).json({ error: message });
    }
  }

  async delete(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      await companyService.deleteCompany(id);

      res.json({ success: true, message: 'Company deleted' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete company';
      res.status(400).json({ error: message });
    }
  }

  async getUsers(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const users = await companyService.getUsersForCompany(id);

      res.json({ users });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch company users';
      res.status(500).json({ error: message });
    }
  }
}
