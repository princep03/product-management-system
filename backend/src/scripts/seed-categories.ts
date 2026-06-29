import 'reflect-metadata';
import { AppDataSource } from '../config/database';
import { Category } from '../entities/category.entity';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// Categories required by the bulk_upload_20k.csv file
const categories = [
  'Books',
  'Clothing',
  'Electronics',
  'Health & Beauty',
  'Home & Garden',
  'Sports',
  'Toys'
];

async function seed() {
  try {
    await AppDataSource.initialize();
    console.log('✅ Database connected.');

    const categoryRepo = AppDataSource.getRepository(Category);

    for (const catName of categories) {
      // Check if it already exists to avoid duplicates
      const exists = await categoryRepo.findOneBy({ name: catName });
      
      if (!exists) {
        const newCat = categoryRepo.create({ name: catName });
        await categoryRepo.save(newCat);
        console.log(`✨ Created category: ${catName} (ID: ${newCat.uniqueId})`);
      } else {
        console.log(`⏭️  Category already exists: ${catName}`);
      }
    }

    console.log('🎉 Seeding completed successfully!');
  } catch (error) {
    console.error('❌ Error seeding database:', error);
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  }
}

seed();
