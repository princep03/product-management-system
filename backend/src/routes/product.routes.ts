import { Router } from 'express';
import { ProductController } from '@/controllers/product.controller';
import { authMiddleware } from '@/middleware/auth.middleware';
import { imageUpload, csvUpload } from '@/middleware/upload.middleware';

const router = Router();

// All product routes require authentication
router.use(authMiddleware);

// CRUD routes
router.post('/', imageUpload.single('image'), ProductController.create);
router.get('/', ProductController.findAll);
router.get('/report/csv', ProductController.reportCsv);
router.get('/report/xlsx', ProductController.reportXlsx);
router.get('/:id', ProductController.findById);
router.put('/:id', imageUpload.single('image'), ProductController.update);
router.delete('/:id', ProductController.delete);

// Bulk upload
router.post('/bulk-upload', csvUpload.single('file'), ProductController.bulkUpload);

// Image serving (public)
export const imageRouter = Router();
imageRouter.get('/:filename', ProductController.serveImage);

export default router;
