import crypto from 'crypto';
import { config } from '../../config/index.js';
import { StorageInterface } from './storage.interface.js';
import { AppError, NotFoundError } from '../../utils/errors.js';

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac('sha256', key).update(data, 'utf8').digest();
}

function sha256Hex(data: Buffer | string): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

function encodeRfc3986Path(pathStr: string): string {
  return pathStr
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
}

/**
 * S3-Compatible Private Object Storage using AWS SigV4 (works with Cloudflare R2,
 * Supabase Storage S3 endpoint, AWS S3, and MinIO without extra SDK dependencies).
 */
export class S3CompatibleStorage implements StorageInterface {
  private readonly bucket: string;
  private readonly region: string;
  private readonly endpoint: string;
  private readonly accessKeyId: string;
  private readonly secretAccessKey: string;

  constructor(opts?: {
    bucket?: string;
    region?: string;
    endpoint?: string;
    accessKeyId?: string;
    secretAccessKey?: string;
  }) {
    this.bucket = (opts?.bucket ?? config.S3_BUCKET).trim();
    this.region = (opts?.region ?? config.S3_REGION ?? 'auto').trim() || 'auto';
    const rawEndpoint = (opts?.endpoint ?? config.S3_ENDPOINT).trim().replace(/\/+$/, '');
    this.endpoint = rawEndpoint || `https://s3.${this.region}.amazonaws.com`;
    this.accessKeyId = (opts?.accessKeyId ?? config.S3_ACCESS_KEY_ID).trim();
    this.secretAccessKey = (opts?.secretAccessKey ?? config.S3_SECRET_ACCESS_KEY).trim();

    if (!this.bucket || !this.accessKeyId || !this.secretAccessKey) {
      throw new AppError(
        'S3 storage is enabled but S3_BUCKET, S3_ACCESS_KEY_ID, or S3_SECRET_ACCESS_KEY is missing.',
        500
      );
    }
  }

  private buildSignedRequest(
    method: 'PUT' | 'GET' | 'DELETE',
    key: string,
    body: Buffer | string = '',
    extraHeaders: Record<string, string> = {}
  ): { url: string; headers: Record<string, string> } {
    const cleanKey = key.replace(/^\/+/, '');
    const parsed = new URL(this.endpoint);
    const basePath = parsed.pathname.replace(/\/+$/, '');
    const objectPath = encodeRfc3986Path(`${basePath}/${this.bucket}/${cleanKey}`);
    const url = `${parsed.origin}${objectPath}`;

    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.slice(0, 8);
    const payloadHash = sha256Hex(body);

    const headers: Record<string, string> = {
      host: parsed.host,
      'x-amz-date': amzDate,
      'x-amz-content-sha256': payloadHash,
      ...extraHeaders,
    };

    const sortedHeaderKeys = Object.keys(headers)
      .map((k) => k.toLowerCase())
      .sort();

    const canonicalHeaders = sortedHeaderKeys
      .map((k) => {
        const val = headers[Object.keys(headers).find((orig) => orig.toLowerCase() === k)!] ?? '';
        return `${k}:${val.trim()}\n`;
      })
      .join('');

    const signedHeaders = sortedHeaderKeys.join(';');
    const canonicalRequest = [
      method,
      objectPath,
      '', // no query string
      canonicalHeaders,
      signedHeaders,
      payloadHash,
    ].join('\n');

    const credentialScope = `${dateStamp}/${this.region}/s3/aws4_request`;
    const stringToSign = [
      'AWS4-HMAC-SHA256',
      amzDate,
      credentialScope,
      sha256Hex(canonicalRequest),
    ].join('\n');

    const kDate = hmacSha256(`AWS4${this.secretAccessKey}`, dateStamp);
    const kRegion = hmacSha256(kDate, this.region);
    const kService = hmacSha256(kRegion, 's3');
    const kSigning = hmacSha256(kService, 'aws4_request');
    const signature = crypto.createHmac('sha256', kSigning).update(stringToSign, 'utf8').digest('hex');

    headers['Authorization'] =
      `AWS4-HMAC-SHA256 Credential=${this.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

    return { url, headers };
  }

  async putObject(key: string, buffer: Buffer, contentType: string): Promise<void> {
    const { url, headers } = this.buildSignedRequest('PUT', key, buffer, {
      'content-type': contentType,
      'content-length': String(buffer.length),
    });

    const res = await fetch(url, {
      method: 'PUT',
      headers,
      body: new Uint8Array(buffer),
    });

    if (!res.ok) {
      throw new AppError(`S3 putObject failed with status ${res.status}.`, 502);
    }
  }

  async getObject(key: string): Promise<Buffer> {
    const { url, headers } = this.buildSignedRequest('GET', key);
    const res = await fetch(url, { method: 'GET', headers });

    if (res.status === 404) {
      throw new NotFoundError('Stored photo file not found.');
    }
    if (!res.ok) {
      throw new AppError(`S3 getObject failed with status ${res.status}.`, 502);
    }
    const ab = await res.arrayBuffer();
    return Buffer.from(ab);
  }

  async deleteObject(key: string): Promise<void> {
    const { url, headers } = this.buildSignedRequest('DELETE', key);
    const res = await fetch(url, { method: 'DELETE', headers });

    if (res.status === 404 || res.status === 204 || res.ok) {
      return;
    }
    throw new AppError(`S3 deleteObject failed with status ${res.status}.`, 502);
  }
}
