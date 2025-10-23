import { Router } from 'express';
import { AnalyticsController } from '../controllers/analytics.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();
const analyticsController = new AnalyticsController();

// All routes require authentication
router.use(authenticate);

// Get all dashboard metrics at once
router.get('/dashboard', (req, res) => analyticsController.getDashboard(req, res));

// Individual metric endpoints
router.get('/leads-created', (req, res) => analyticsController.getLeadsCreated(req, res));
router.get('/response-rate', (req, res) => analyticsController.getResponseRate(req, res));
router.get('/conversion-rate', (req, res) => analyticsController.getConversionRate(req, res));
router.get('/appointment-stats', (req, res) => analyticsController.getAppointmentStats(req, res));
router.get('/timeline', (req, res) => analyticsController.getTimeline(req, res));
router.get('/utm-analysis', (req, res) => analyticsController.getUTMAnalysis(req, res));
router.get('/assignee-performance', (req, res) => analyticsController.getAssigneePerformance(req, res));

export default router;
