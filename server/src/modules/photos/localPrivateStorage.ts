import fs from 'fs/promises';
import path from 'path';
import { config } from '../../config/index.js';
import { StorageInterface } from './storage.interface.js';
import { AppError, NotFoundError } from '../../utils/errors.js';

/**
 * LocalPrivateStorage (Development Only)
 * Stores photos in a private folder that is NEVER served as Express static files.
 */
export class LocalPrivateStorage implements StorageInterface {
  private readonly baseDir: string;

  constructor(baseDir?: string) {
    this.baseDir = path.resolve(process.cwd(), baseDir || config.LOCAL_PRIVATE_UPLOAD_DIR);
  }

  private resolveSafePath(key: string): string {
    const cleanKey = key.replace(/^\/+/, '');
    const resolved = path.resolve(this.baseDir, cleanKey);
    if (!resolved.startsWith(this.baseDir + path.sep) && resolved !== this.baseDir) {
      throw new AppError('Invalid storage key path.', 400);
    }
    return resolved;
  }

  async putObject(key: string, buffer: Buffer, _contentType: string): Promise<void> {
    const targetPath = this.resolveSafePath(key);
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.writeFile(targetPath, buffer);
  }

  async getObject(key: string): Promise<Buffer> {
    const targetPath = this.resolveSafePath(key);
    try {
      return await fs.readFile(targetPath);
    } catch {
      throw new NotFoundError('Stored photo file not found.');
    }
  }

  async deleteObject(key: string): Promise<void> {
    const targetPath = this.resolveSafePath(key);
    try {
      await fs.unlink(targetPath);
    } catch (err: unknown) {
      if ((err as NodeJS.ErrnoException)?.code !== 'ENOENT') {
        throw err;
      }
    }
  }
}

/**
 * S3-Compatible Storage Stub (For Production)
 */
export class S3StorageStub implements StorageInterface {
  async putObject(): Promise<void> {
    throw new Error('S3StorageStub: Configure S3 SDK and bucket credentials before using S3 storage.');
  }
  async getObject(): Promise<Buffer> {
    throw new Error('S3StorageStub: Configure S3 SDK and bucket credentials before using S3 storage.');
  }
  async deleteObject(): Promise<void> {
    throw new Error('S3StorageStub: Configure S3 SDK and bucket credentials before using S3 storage.');
  }
}

export const storageService: StorageInterface =
  config.STORAGE_PROVIDER === 's3' ? new S3StorageStub() : new LocalPrivateStorage();
