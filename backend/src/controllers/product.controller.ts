import { Response } from 'express';
import { AuthRequest } from '@/middleware/auth.middleware';
import { ProductService, ProductQuery } from '@/services/product.service';
import { validateMagicBytes, removeFile, UPLOAD_DIR } from '@/middleware/upload.middleware';
import * as path from 'path';
import * as ExcelJS from 'exceljs';

export class ProductController {
  static async create(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { name, price, categoryId } = req.body;
      let imagePath: string | null = null;

      // Handle image upload with magic bytes validation
      if (req.file) {
        const filePath = req.file.path;
        const isValid = await validateMagicBytes(filePath, req.file.mimetype);
        if (!isValid) {
          removeFile(filePath);
          res.status(400).json({ message: 'Invalid image file: content does not match file type' });
          return;
        }
        imagePath = req.file.filename;
      }

      const product = await ProductService.create({
        name,
        price: parseFloat(price),
        categoryId,
        image: imagePath,
      });

      res.status(201).json({ message: 'Product created successfully', data: product });
    } catch (error: any) {
      // Cleanup uploaded file on error
      if (req.file) {
        removeFile(req.file.path);
      }
      if (error.message === 'Category not found') {
        res.status(404).json({ message: error.message });
        return;
      }
      console.error('Error creating product:', error.message);
      res.status(500).json({ message: 'Failed to create product' });
    }
  }

  static async findAll(req: AuthRequest, res: Response): Promise<void> {
    try {
      const query: ProductQuery = {
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 10,
        sortBy: (req.query.sortBy as string) || 'createdAt',
        sortOrder: ((req.query.sortOrder as string) || 'DESC').toUpperCase() as 'ASC' | 'DESC',
        search: req.query.search as string,
        category: req.query.category as string,
      };

      const result = await ProductService.findAll(query);
      res.status(200).json(result);
    } catch (error: any) {
      console.error('Error fetching products:', error.message);
      res.status(500).json({ message: 'Failed to fetch products' });
    }
  }

  static async findById(req: AuthRequest, res: Response): Promise<void> {
    try {
      const product = await ProductService.findById(req.params.id as string);
      if (!product) {
        res.status(404).json({ message: 'Product not found' });
        return;
      }
      res.status(200).json({ data: product });
    } catch (error: any) {
      console.error('Error fetching product:', error.message);
      res.status(500).json({ message: 'Failed to fetch product' });
    }
  }

  static async update(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { name, price, categoryId } = req.body;
      let imagePath: string | undefined;

      if (req.file) {
        const filePath = req.file.path;
        const isValid = await validateMagicBytes(filePath, req.file.mimetype);
        if (!isValid) {
          removeFile(filePath);
          res.status(400).json({ message: 'Invalid image file: content does not match file type' });
          return;
        }
        imagePath = req.file.filename;
      }

      const product = await ProductService.update(req.params.id as string, {
        name,
        price: parseFloat(price),
        categoryId,
        image: imagePath,
      });

      res.status(200).json({ message: 'Product updated successfully', data: product });
    } catch (error: any) {
      if (req.file) {
        removeFile(req.file.path);
      }
      if (error.message === 'Product not found' || error.message === 'Category not found') {
        res.status(404).json({ message: error.message });
        return;
      }
      console.error('Error updating product:', error.message);
      res.status(500).json({ message: 'Failed to update product' });
    }
  }

  static async delete(req: AuthRequest, res: Response): Promise<void> {
    try {
      await ProductService.delete(req.params.id as string);
      res.status(200).json({ message: 'Product deleted successfully' });
    } catch (error: any) {
      if (error.message === 'Product not found') {
        res.status(404).json({ message: error.message });
        return;
      }
      console.error('Error deleting product:', error.message);
      res.status(500).json({ message: 'Failed to delete product' });
    }
  }

  /**
   * Bulk upload products from CSV.
   * Uses streaming to handle large files without 504 timeout.
   */
  static async bulkUpload(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.file) {
        res.status(400).json({ message: 'CSV file is required' });
        return;
      }

      const result = await ProductService.bulkUpload(req.file.path);
      res.status(200).json({
        message: 'Bulk upload completed',
        data: result,
      });
    } catch (error: any) {
      console.error('Error during bulk upload:', error.message);
      res.status(500).json({ message: 'Bulk upload failed' });
    }
  }

  /**
   * Stream CSV report directly to response.
   * No buffering — prevents 504 timeout on large datasets.
   */
  static async reportCsv(_req: AuthRequest, res: Response): Promise<void> {
    try {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="products-report.csv"');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'no-store');

      // Write CSV header
      res.write('UniqueID,Name,Price,Category,Image,CreatedAt\n');

      const products = await ProductService.streamAllProducts();

      for (const product of products) {
        // Escape CSV fields to prevent injection
        const row = [
          ProductController.escapeCsvField(product.uniqueId),
          ProductController.escapeCsvField(product.name),
          product.price.toString(),
          ProductController.escapeCsvField(product.category?.name || ''),
          ProductController.escapeCsvField(product.image || ''),
          product.createdAt.toISOString(),
        ].join(',');

        res.write(row + '\n');
      }

      res.end();
    } catch (error: any) {
      console.error('Error generating CSV report:', error.message);
      if (!res.headersSent) {
        res.status(500).json({ message: 'Failed to generate CSV report' });
      } else {
        res.end();
      }
    }
  }

  static async reportXlsx(_req: AuthRequest, res: Response): Promise<void> {
    try {
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', 'attachment; filename="products-report.xlsx"');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'no-store');

      const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
        stream: res as any,
        useStyles: true,
      });

      const worksheet = workbook.addWorksheet('Products');

      // Define columns
      worksheet.columns = [
        { header: 'UniqueID', key: 'uniqueId', width: 15 },
        { header: 'Name', key: 'name', width: 30 },
        { header: 'Price', key: 'price', width: 12 },
        { header: 'Category', key: 'category', width: 20 },
        { header: 'Image', key: 'image', width: 30 },
        { header: 'Created At', key: 'createdAt', width: 25 },
      ];

      // Style header row
      const headerRow = worksheet.getRow(1);
      headerRow.font = { bold: true };
      headerRow.commit();

      const products = await ProductService.streamAllProducts();

      for (const product of products) {
        worksheet.addRow({
          uniqueId: product.uniqueId,
          name: product.name,
          price: product.price,
          category: product.category?.name || '',
          image: product.image || '',
          createdAt: product.createdAt.toISOString(),
        }).commit();
      }

      await workbook.commit();
    } catch (error: any) {
      console.error('Error generating XLSX report:', error.message);
      if (!res.headersSent) {
        res.status(500).json({ message: 'Failed to generate XLSX report' });
      } else {
        res.end();
      }
    }
  }

  static async serveImage(req: AuthRequest, res: Response): Promise<void> {
    try {
      const filename = path.basename(req.params.filename as string);
      const filePath = path.join(UPLOAD_DIR, filename);

      const resolvedPath = path.resolve(filePath);
      if (!resolvedPath.startsWith(UPLOAD_DIR + path.sep)) {
        res.status(403).json({ message: 'Access denied' });
        return;
      }

      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
      res.sendFile(resolvedPath, (err: any) => {
        if (err) {
          console.error('Error serving image:', err.message);
          if (!res.headersSent) {
            res.status(404).json({ message: 'Image not found' });
          }
        }
      });
    } catch (error: any) {
      console.error('Error preparing image path:', error.message);
      res.status(500).json({ message: 'Internal server error' });
    }
  }

  private static escapeCsvField(value: string): string {
    if (value.includes(',') || value.includes('"') || value.includes('\n') || value.includes('\r')) {
      return `"${value.replace(/"/g, '""')}"`;
    }

    if (/^[=+\-@\t\r]/.test(value)) {
      return `"'${value}"`;
    }
    return value;
  }
}
