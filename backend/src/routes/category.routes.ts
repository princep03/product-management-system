import { Router } from 'express';
import { CategoryController } from '@/controllers/category.controller';
import { authMiddleware } from '@/middleware/auth.middleware';
import { validateDto } from '@/middleware/validate.middleware';
import { CreateCategoryDto, UpdateCategoryDto } from '@/dtos';

const router = Router();

// All category routes require authentication
router.use(authMiddleware);

router.post('/', validateDto(CreateCategoryDto), CategoryController.create);
router.get('/', CategoryController.findAll);
router.get('/:id', CategoryController.findById);
router.put('/:id', validateDto(UpdateCategoryDto), CategoryController.update);
router.delete('/:id', CategoryController.delete);

export default router;
