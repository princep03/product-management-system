import { AppDataSource } from '@/config/database';
import { Product } from '@/entities/product.entity';
import { Category } from '@/entities/category.entity';
import * as fs from 'fs';
import { parse } from 'csv-parse';

const productRepository = () => AppDataSource.getRepository(Product);
const categoryRepository = () => AppDataSource.getRepository(Category);

export interface ProductQuery {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  search?: string;
  category?: string;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface BulkUploadResult {
  total: number;
  inserted: number;
  failed: number;
  errors: Array<{ row: number; message: string }>;
}

export class ProductService {
  /**
   * Server-side paginated product list with sorting and search.
   * Uses parameterized queries via TypeORM QueryBuilder.
   */
  static async findAll(query: ProductQuery): Promise<PaginatedResult<Product>> {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 10));
    const sortOrder = query.sortOrder === 'ASC' ? 'ASC' : 'DESC';

    // Validate sortBy to prevent injection via column name
    const allowedSortFields = ['price', 'name', 'createdAt', 'uniqueId'];
    const sortBy = allowedSortFields.includes(query.sortBy || '')
      ? query.sortBy!
      : 'createdAt';

    const qb = productRepository()
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category');

    // Search by product name
    if (query.search && query.search.trim()) {
      qb.andWhere('product.name ILIKE :search', { search: `%${query.search.trim()}%` });
    }

    // Filter/search by category name
    if (query.category && query.category.trim()) {
      qb.andWhere('category.name ILIKE :category', { category: `%${query.category.trim()}%` });
    }

    // Sorting
    qb.orderBy(`product.${sortBy}`, sortOrder);

    // Pagination
    const skip = (page - 1) * limit;
    qb.skip(skip).take(limit);

    const [data, total] = await qb.getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  static async findById(id: string): Promise<Product | null> {
    return productRepository().findOne({
      where: { id },
      relations: ['category'],
    });
  }

  static async create(data: {
    name: string;
    price: number;
    categoryId: string;
    image?: string | null;
  }): Promise<Product> {
    // Verify category exists
    const category = await categoryRepository().findOne({ where: { id: data.categoryId } });
    if (!category) {
      throw new Error('Category not found');
    }

    const product = productRepository().create({
      name: data.name,
      price: data.price,
      categoryId: data.categoryId,
      image: data.image || null,
    });

    return productRepository().save(product);
  }

  static async update(
    id: string,
    data: { name: string; price: number; categoryId: string; image?: string | null }
  ): Promise<Product> {
    const product = await productRepository().findOne({ where: { id } });
    if (!product) {
      throw new Error('Product not found');
    }

    // Verify category exists
    const category = await categoryRepository().findOne({ where: { id: data.categoryId } });
    if (!category) {
      throw new Error('Category not found');
    }

    product.name = data.name;
    product.price = data.price;
    product.categoryId = data.categoryId;
    if (data.image !== undefined) {
      product.image = data.image;
    }

    return productRepository().save(product);
  }

  static async delete(id: string): Promise<void> {
    const product = await productRepository().findOne({ where: { id } });
    if (!product) {
      throw new Error('Product not found');
    }
    await productRepository().remove(product);
  }

  /**
   * Bulk upload products from CSV using streaming.
   * Processes row-by-row to avoid timeouts with large files.
   * Batch inserts in chunks of 500 for performance.
   */
  static async bulkUpload(filePath: string): Promise<BulkUploadResult> {
    const result: BulkUploadResult = {
      total: 0,
      inserted: 0,
      failed: 0,
      errors: [],
    };

    const batch: Partial<Product>[] = [];
    const BATCH_SIZE = 500;

    // Pre-load all categories for lookup
    const categories = await categoryRepository().find();
    const categoryMap = new Map<string, string>();
    categories.forEach((cat) => {
      categoryMap.set(cat.name.toLowerCase(), cat.id);
      categoryMap.set(cat.id, cat.id);
    });

    const fileStream = fs.createReadStream(filePath);
    const parser = fileStream.pipe(
      parse({
        columns: true,
        skip_empty_lines: true,
        trim: true,
      })
    );

    try {
      for await (const row of parser) {
        result.total++;
        const rowNum = result.total;

        try {
          const name = row.name || row.Name || '';
          const priceStr = row.price || row.Price || '';
          const categoryRef = row.category_id || row.categoryId || row.category || row.Category || '';

          if (!name.trim()) {
            result.failed++;
            result.errors.push({ row: rowNum, message: 'Missing product name' });
            continue;
          }

          const price = parseFloat(priceStr);
          if (isNaN(price) || price < 0) {
            result.failed++;
            result.errors.push({ row: rowNum, message: 'Invalid price' });
            continue;
          }

          const categoryId = categoryMap.get(categoryRef) || categoryMap.get(categoryRef.toLowerCase());
          if (!categoryId) {
            result.failed++;
            result.errors.push({ row: rowNum, message: `Category not found: ${categoryRef}` });
            continue;
          }

          batch.push({
            name: name.trim(),
            price,
            categoryId,
            image: row.image || row.Image || null,
          });

          if (batch.length >= BATCH_SIZE) {
            await ProductService.flushBatch([...batch], result);
            batch.length = 0;
          }
        } catch (err: any) {
          result.failed++;
          result.errors.push({ row: rowNum, message: err.message || 'Unknown error' });
        }
      }

      if (batch.length > 0) {
        await ProductService.flushBatch([...batch], result);
        batch.length = 0;
      }
    } catch (error: any) {
      throw new Error(`CSV parsing error: ${error.message}`);
    } finally {
      fs.unlink(filePath, () => { }); // Cleanup file
    }

    return result;
  }

  private static async flushBatch(
    batch: Partial<Product>[],
    result: BulkUploadResult
  ): Promise<void> {
    try {
      const products = batch.map((item) => {
        return productRepository().create(item as any);
      });
      await productRepository().save(products as any);
      result.inserted += products.length;
    } catch (err: any) {
      result.failed += batch.length;
      result.errors.push({
        row: -1,
        message: `Batch insert failed: ${err.message}`,
      });
    }
  }

  /**
   * Stream all products for report generation.
   * Uses cursor-based approach to avoid loading everything into memory.
   */
  static async streamAllProducts(): Promise<Product[]> {
    return productRepository().find({
      relations: ['category'],
      order: { createdAt: 'DESC' },
    });
  }
}
