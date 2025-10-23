import { Request, Response } from 'express';
import { UserService } from '../services/user.service.js';

const userService = new UserService();

export class UserController {
  async getAll(req: Request, res: Response): Promise<void> {
    try {
      const users = await userService.getAllUsers();
      res.json({ users });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch users';
      res.status(500).json({ error: message });
    }
  }

  async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const user = await userService.getUserById(id);
      res.json({ user });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch user';
      res.status(404).json({ error: message });
    }
  }

  async update(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const currentUser = req.user!;

      // Users can only update themselves unless they're platform_admin
      if (currentUser.userId !== id && currentUser.role !== 'platform_admin') {
        res.status(403).json({ error: 'Cannot update other users' });
        return;
      }

      const { name, email, password } = req.body;

      const user = await userService.updateUser(id, { name, email, password });

      res.json({ user });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update user';
      res.status(400).json({ error: message });
    }
  }

  async delete(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      await userService.deleteUser(id);

      res.json({ success: true, message: 'User deleted' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete user';
      res.status(400).json({ error: message });
    }
  }

  async assignToCompany(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { companyId } = req.body;

      if (!companyId) {
        res.status(400).json({ error: 'Company ID is required' });
        return;
      }

      await userService.assignUserToCompany(id, companyId);

      res.json({ success: true, message: 'User assigned to company' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to assign user';
      res.status(400).json({ error: message });
    }
  }

  async removeFromCompany(req: Request, res: Response): Promise<void> {
    try {
      const { id, companyId } = req.params;

      await userService.removeUserFromCompany(id, companyId);

      res.json({ success: true, message: 'User removed from company' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to remove user';
      res.status(400).json({ error: message });
    }
  }

  async getCompanies(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const companies = await userService.getUserCompanies(id);

      res.json({ companies });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch companies';
      res.status(500).json({ error: message });
    }
  }
}
