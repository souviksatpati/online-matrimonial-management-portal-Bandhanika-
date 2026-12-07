import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { config } from '../../config/index.js';
import { StorageInterface } from './storage.interface.js';
import { NotFoundError } from '../../utils/errors.js';

/**
 * S3-Compatible Private Storage (Production)
 * Works with Supabase Storage (S3 protocol), Cloudflare R2, and AWS S3.
 */
export class S3PrivateStorage implements StorageInterface {
  private readonly client: S3Client;
  private readonly bucket: string;

  constructor() {
    this.bucket = config.S3_BUCKET;
    this.client = new S3Client({
      region: config.S3_REGION || 'ap-south-1',
      endpoint: config.S3_ENDPOINT || undefined,
      forcePathStyle: config.S3_FORCE_PATH_STYLE,
      credentials: {
        accessKeyId: config.S3_ACCESS_KEY_ID,
        secretAccessKey: config.S3_SECRET_ACCESS_KEY,
      },
    });
  }

  private cleanKey(key: string): string {
    return key.replace(/^\/+/, '');
  }

  async putObject(key: string, buffer: Buffer, contentType: string): Promise<void> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: this.cleanKey(key),
        Body: buffer,
        ContentType: contentType,
      })
    );
  }

  async getObject(key: string): Promise<Buffer> {
    try {
      const response = await this.client.send(
        new GetObjectCommand({
          Bucket: this.bucket,
          Key: this.cleanKey(key),
        })
      );
      if (!response.Body) {
        throw new NotFoundError('Stored photo file not found.');
      }
      const bytes = await response.Body.transformToByteArray();
      return Buffer.from(bytes);
    } catch (err: unknown) {
      const name = (err as { name?: string })?.name;
      if (name === 'NoSuchKey' || name === 'NotFound') {
        throw new NotFoundError('Stored photo file not found.');
      }
      throw err;
    }
  }

  async deleteObject(key: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: this.cleanKey(key),
      })
    );
  }
}
