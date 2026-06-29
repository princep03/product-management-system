import { AppDataSource } from '@/config/database';
import { Category } from '@/entities/category.entity';

const categoryRepository = () => AppDataSource.getRepository(Category);

export class CategoryService {
  static async create(name: string): Promise<Category> {
    const existing = await categoryRepository().findOne({ where: { name } });
    if (existing) {
      throw new Error('Category with this name already exists');
    }

    const category = categoryRepository().create({ name });
    return categoryRepository().save(category);
  }

  static async findAll(): Promise<Category[]> {
    return categoryRepository().find({
      order: { createdAt: 'DESC' },
    });
  }

  static async findById(id: string): Promise<Category | null> {
    return categoryRepository().findOne({
      where: { id },
      relations: ['products'],
    });
  }

  static async update(id: string, name: string): Promise<Category> {
    const category = await categoryRepository().findOne({ where: { id } });
    if (!category) {
      throw new Error('Category not found');
    }

    // Check name uniqueness
    const existing = await categoryRepository().findOne({ where: { name } });
    if (existing && existing.id !== id) {
      throw new Error('Category with this name already exists');
    }

    category.name = name;
    return categoryRepository().save(category);
  }

  static async delete(id: string): Promise<void> {
    const category = await categoryRepository().findOne({ where: { id } });
    if (!category) {
      throw new Error('Category not found');
    }
    await categoryRepository().remove(category);
  }

  static async findByName(name: string): Promise<Category | null> {
    return categoryRepository().findOne({ where: { name } });
  }
}
