import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.middleware';
import { IDENTITY_CONTROLLER } from './identity.controller';

const router = Router();

router.post('/role', authenticate, IDENTITY_CONTROLLER.setRole);

// Define identity-related routes
router.get('/me', authenticate, authorize(['CUSTOMER', 'OWNER', 'ADMIN']), IDENTITY_CONTROLLER.getMe);
router.put('/me/username', authenticate, authorize(['CUSTOMER', 'OWNER', 'ADMIN']), IDENTITY_CONTROLLER.setUsername);
router.patch('/me', authenticate, authorize(['CUSTOMER', 'OWNER', 'ADMIN']), IDENTITY_CONTROLLER.updateMe);

export default router;
