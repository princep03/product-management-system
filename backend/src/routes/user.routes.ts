import { Router } from 'express';
import { UserController } from '@/controllers/user.controller';
import { authMiddleware } from '@/middleware/auth.middleware';
import { validateDto } from '@/middleware/validate.middleware';
import { UpdateUserDto } from '@/dtos';

const router = Router();

// All user routes require authentication
router.use(authMiddleware);

router.get('/', UserController.findAll);
router.get('/:id', UserController.findById);
router.put('/:id', validateDto(UpdateUserDto), UserController.update);
router.delete('/:id', UserController.delete);

export default router;
