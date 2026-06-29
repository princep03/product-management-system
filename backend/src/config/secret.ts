import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

export function getJwtSecret(): string {

  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length > 0) {
    return process.env.JWT_SECRET;
  }


  const secretFilePath = path.resolve(__dirname, '../../jwt_secret.txt');
  if (fs.existsSync(secretFilePath)) {
    const fileSecret = fs.readFileSync(secretFilePath, 'utf-8').trim();
    if (fileSecret.length > 0) {
      return fileSecret;
    }
  }

  return crypto.randomBytes(32).toString('hex');
}

let cachedSecret: string | null = null;

export function getSecret(): string {
  if (!cachedSecret) {
    cachedSecret = getJwtSecret();
  }
  return cachedSecret;
}
