import { Response } from 'express';
import { AuthRequest } from '@/middleware/auth.middleware';
import { CategoryService } from '@/services/category.service';

export class CategoryController {
  static async create(req: AuthRequest, res: Response): Promise<void> {
    try {
      const category = await CategoryService.create(req.body.name);
      res.status(201).json({ message: 'Category created successfully', data: category });
    } catch (error: any) {
      if (error.message === 'Category with this name already exists') {
        res.status(409).json({ message: error.message });
        return;
      }
      console.error('Error creating category:', error.message);
      res.status(500).json({ message: 'Failed to create category' });
    }
  }

  static async findAll(_req: AuthRequest, res: Response): Promise<void> {
    try {
      const categories = await CategoryService.findAll();
      res.status(200).json({ data: categories });
    } catch (error: any) {
      console.error('Error fetching categories:', error.message);
      res.status(500).json({ message: 'Failed to fetch categories' });
    }
  }

  static async findById(req: AuthRequest, res: Response): Promise<void> {
    try {
      const category = await CategoryService.findById(req.params.id as string);
      if (!category) {
        res.status(404).json({ message: 'Category not found' });
        return;
      }
      res.status(200).json({ data: category });
    } catch (error: any) {
      console.error('Error fetching category:', error.message);
      res.status(500).json({ message: 'Failed to fetch category' });
    }
  }

  static async update(req: AuthRequest, res: Response): Promise<void> {
    try {
      const category = await CategoryService.update(req.params.id as string, req.body.name);
      res.status(200).json({ message: 'Category updated successfully', data: category });
    } catch (error: any) {
      if (error.message === 'Category not found') {
        res.status(404).json({ message: error.message });
        return;
      }
      if (error.message === 'Category with this name already exists') {
        res.status(409).json({ message: error.message });
        return;
      }
      console.error('Error updating category:', error.message);
      res.status(500).json({ message: 'Failed to update category' });
    }
  }

  static async delete(req: AuthRequest, res: Response): Promise<void> {
    try {
      await CategoryService.delete(req.params.id as string);
      res.status(200).json({ message: 'Category deleted successfully' });
    } catch (error: any) {
      if (error.message === 'Category not found') {
        res.status(404).json({ message: error.message });
        return;
      }
      console.error('Error deleting category:', error.message);
      res.status(500).json({ message: 'Failed to delete category' });
    }
  }
}
