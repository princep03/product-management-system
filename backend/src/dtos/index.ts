import { IsEmail, IsString, MinLength, MaxLength } from 'class-validator';

export class RegisterDto {
  @IsEmail({}, { message: 'Invalid email format' })
  email!: string;

  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  @MaxLength(128, { message: 'Password must not exceed 128 characters' })
  password!: string;
}

export class LoginDto {
  @IsEmail({}, { message: 'Invalid email format' })
  email!: string;

  @IsString()
  @MinLength(1, { message: 'Password is required' })
  password!: string;
}

export class CreateCategoryDto {
  @IsString()
  @MinLength(1, { message: 'Category name is required' })
  @MaxLength(255, { message: 'Category name must not exceed 255 characters' })
  name!: string;
}

export class UpdateCategoryDto {
  @IsString()
  @MinLength(1, { message: 'Category name is required' })
  @MaxLength(255, { message: 'Category name must not exceed 255 characters' })
  name!: string;
}

export class CreateProductDto {
  @IsString()
  @MinLength(1, { message: 'Product name is required' })
  @MaxLength(255, { message: 'Product name must not exceed 255 characters' })
  name!: string;

  @IsString()
  @MinLength(1, { message: 'Category ID is required' })
  categoryId!: string;

  price!: number;
}

export class UpdateProductDto {
  @IsString()
  @MinLength(1, { message: 'Product name is required' })
  @MaxLength(255, { message: 'Product name must not exceed 255 characters' })
  name!: string;

  @IsString()
  @MinLength(1, { message: 'Category ID is required' })
  categoryId!: string;

  price!: number;
}

export class UpdateUserDto {
  @IsEmail({}, { message: 'Invalid email format' })
  email!: string;
}
