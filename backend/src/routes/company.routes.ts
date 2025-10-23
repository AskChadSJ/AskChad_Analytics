import { Router } from 'express';
import { CompanyController } from '../controllers/company.controller.js';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';

const router = Router();
const companyController = new CompanyController();

// All routes require authentication
router.use(authenticate);

// Get all companies (filtered by user role)
router.get('/', (req, res) => companyController.getAll(req, res));

// Get company by ID
router.get('/:id', (req, res) => companyController.getById(req, res));

// Create company (platform_admin only)
router.post(
  '/',
  requireRole('platform_admin'),
  (req, res) => companyController.create(req, res)
);

// Update company
router.patch('/:id', (req, res) => companyController.update(req, res));

// Delete company (platform_admin only)
router.delete(
  '/:id',
  requireRole('platform_admin'),
  (req, res) => companyController.delete(req, res)
);

// Get users for a company
router.get('/:id/users', (req, res) => companyController.getUsers(req, res));

export default router;
