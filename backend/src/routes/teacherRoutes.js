import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import manageRoutes from './manageRoutes.js';

const router = Router();
router.use(protect, authorize('teacher'));
router.use('/', manageRoutes);
export default router;
