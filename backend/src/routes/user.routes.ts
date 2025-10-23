import { Router } from 'express';
import { UserController } from '../controllers/user.controller.js';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';

const router = Router();
const userController = new UserController();

// All routes require authentication
router.use(authenticate);

// Get all users (platform_admin only)
router.get(
  '/',
  requireRole('platform_admin'),
  (req, res) => userController.getAll(req, res)
);

// Get user by ID
router.get('/:id', (req, res) => userController.getById(req, res));

// Update user
router.patch('/:id', (req, res) => userController.update(req, res));

// Delete user (platform_admin only)
router.delete(
  '/:id',
  requireRole('platform_admin'),
  (req, res) => userController.delete(req, res)
);

// Assign user to company (platform_admin only)
router.post(
  '/:id/companies',
  requireRole('platform_admin'),
  (req, res) => userController.assignToCompany(req, res)
);

// Remove user from company (platform_admin only)
router.delete(
  '/:id/companies/:companyId',
  requireRole('platform_admin'),
  (req, res) => userController.removeFromCompany(req, res)
);

// Get user's companies
router.get('/:id/companies', (req, res) => userController.getCompanies(req, res));

export default router;
