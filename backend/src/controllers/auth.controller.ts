import { Request, Response } from 'express';
import { AuthService } from '../services/auth.service.js';

const authService = new AuthService();

export class AuthController {
  async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required' });
        return;
      }

      const result = await authService.login({ email, password });

      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Login failed';
      res.status(401).json({ error: message });
    }
  }

  async register(req: Request, res: Response): Promise<void> {
    try {
      const { email, password, name, role, companyId } = req.body;

      if (!email || !password || !name || !role) {
        res.status(400).json({
          error: 'Email, password, name, and role are required',
        });
        return;
      }

      if (!['company_admin', 'user'].includes(role)) {
        res.status(400).json({
          error: 'Invalid role. Must be company_admin or user',
        });
        return;
      }

      const result = await authService.register({
        email,
        password,
        name,
        role,
        companyId,
      });

      res.status(201).json(result);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Registration failed';
      res.status(400).json({ error: message });
    }
  }

  async me(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Not authenticated' });
        return;
      }

      const user = await authService.getUserById(req.user.userId);
      const companies = await authService.getUserCompanies(req.user.userId);

      res.json({
        user,
        companies,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to fetch user data';
      res.status(500).json({ error: message });
    }
  }
}
