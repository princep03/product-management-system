import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { Request, Response, NextFunction } from 'express';

/**
 * Express middleware factory for DTO validation using class-validator.
 * Prevents untrusted input from reaching business logic.
 */
export function validateDto(DtoClass: any) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const dtoInstance = plainToInstance(DtoClass, req.body);
    const errors = await validate(dtoInstance, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });

    if (errors.length > 0) {
      const messages = errors.map((error) => {
        const constraints = error.constraints ? Object.values(error.constraints) : ['Invalid value'];
        return {
          field: error.property,
          errors: constraints,
        };
      });
      res.status(400).json({ message: 'Validation failed', errors: messages });
      return;
    }

    req.body = dtoInstance;
    next();
  };
}
