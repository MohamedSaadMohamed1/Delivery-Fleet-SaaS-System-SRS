import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import {
  CreateBucketCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import * as crypto from 'crypto';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB hard cap
const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB hard cap for PDF contracts

function isPdfMagicBytes(buf: Buffer): boolean {
  if (buf.length < 5) return false;
  return buf.subarray(0, 5).toString('ascii') === '%PDF-';
}

interface DetectedImage {
  mime: 'image/png' | 'image/jpeg' | 'image/webp';
  ext: 'png' | 'jpg' | 'webp';
}

function detectImageMagicBytes(buf: Buffer): DetectedImage | null {
  if (buf.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: 'png' };
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }
  // WebP: RIFF....WEBP
  if (
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return { mime: 'image/webp', ext: 'webp' };
  }
  return null;
}

@Injectable()
export class StorageService implements OnModuleInit {
  private readonly logger = new Logger(StorageService.name);
  private readonly s3: S3Client;
  private readonly signingS3: S3Client;
  private readonly bucket: string;
  private readonly signedUrlTtl: number;

  constructor() {
    const endpoint = process.env.S3_ENDPOINT || 'http://localhost:9044';
    const publicEndpoint = process.env.S3_PUBLIC_ENDPOINT || endpoint;
    const region = process.env.S3_REGION || 'us-east-1';
    const accessKeyId = process.env.S3_ACCESS_KEY || 'asateel_minio_admin';
    const secretAccessKey = process.env.S3_SECRET_KEY || 'AsateelMinio2026!Secret';
    const forcePathStyle = (process.env.S3_FORCE_PATH_STYLE || 'true') === 'true';

    this.bucket = process.env.S3_BUCKET || 'asateel-private-docs';
    this.signedUrlTtl = Number(process.env.S3_SIGNED_URL_TTL_SECONDS || 900); // 15 minutes

    const commonConfig = {
      region,
      forcePathStyle,
      credentials: { accessKeyId, secretAccessKey },
    };

    this.s3 = new S3Client({ ...commonConfig, endpoint });
    this.signingS3 =
      publicEndpoint !== endpoint
        ? new S3Client({ ...commonConfig, endpoint: publicEndpoint })
        : this.s3;
  }

  async onModuleInit() {
    await this.ensurePrivateBucket();
  }

  private async ensurePrivateBucket() {
    try {
      await this.s3.send(new HeadBucketCommand({ Bucket: this.bucket }));
      this.logger.log(`Private Object Storage ready (bucket: ${this.bucket})`);
    } catch {
      try {
        await this.s3.send(new CreateBucketCommand({ Bucket: this.bucket }));
        this.logger.log(`Created private bucket: ${this.bucket}`);
      } catch (err: any) {
        this.logger.warn(`Bucket init deferred (${err?.message || err})`);
      }
    }
  }

  /**
   * Validates image via binary magic bytes + 5MB limit and stores it in a private
   * tenant-prefixed S3/R2/MinIO object key (`{tenantId}/{folder}/{entityId}_{uuid}.{ext}`).
   */
  async uploadBase64Image(params: {
    tenantId: string;
    folder:
      | 'driver-docs'
      | 'custody-photos'
      | 'custody-signatures'
      | 'maintenance-invoices'
      | 'incident-photos'
      | 'avatars';
    entityId: string;
    kind: string;
    base64Input: string;
  }): Promise<string> {
    const trimmed = (params.base64Input || '').trim();
    if (!trimmed) {
      throw new BadRequestException('محتوى الصورة فارغ');
    }

    // If caller re-sent an already-stored object key belonging to the same tenant, keep it
    if (trimmed.startsWith(`${params.tenantId}/`)) {
      return trimmed;
    }

    const match = trimmed.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
    const rawBase64 = match ? match[2] : trimmed;
    const buffer = Buffer.from(rawBase64, 'base64');

    if (buffer.length < 32) {
      throw new BadRequestException('ملف الصورة غير صالح أو تالف');
    }
    if (buffer.length > MAX_IMAGE_BYTES) {
      throw new BadRequestException('حجم الصورة يتجاوز الحد الأقصى المسموح به (5 ميجابايت)');
    }

    const detected = detectImageMagicBytes(buffer);
    if (!detected) {
      throw new BadRequestException('صيغة الملف غير مدعومة — يُسمح فقط بصور PNG و JPEG و WebP');
    }

    const safeEntity = params.entityId.replace(/[^a-zA-Z0-9_-]/g, '');
    const safeKind = params.kind.replace(/[^a-zA-Z0-9_-]/g, '');
    const key = `${params.tenantId}/${params.folder}/${safeEntity}_${safeKind}_${crypto.randomUUID()}.${detected.ext}`;

    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: buffer,
        ContentType: detected.mime,
        Metadata: {
          tenant_id: params.tenantId,
          entity_id: safeEntity,
          kind: safeKind,
        },
      }),
    );

    return key;
  }

  /**
   * Validates PDF via `%PDF-` binary magic bytes + 10MB limit and stores it in a private
   * tenant-prefixed S3/MinIO object key (`{tenantId}/{folder}/{entityId}_{uuid}.pdf`).
   */
  async uploadBase64Pdf(params: {
    tenantId: string;
    folder: 'driver-contracts' | 'partner-contracts' | 'maintenance-invoices';
    entityId: string;
    filename?: string;
    base64Input: string;
  }): Promise<{ key: string; filename: string; sizeBytes: number }> {
    const trimmed = (params.base64Input || '').trim();
    if (!trimmed) {
      throw new BadRequestException('محتوى ملف العقد (PDF) فارغ');
    }

    if (trimmed.startsWith(`${params.tenantId}/`)) {
      return {
        key: trimmed,
        filename: params.filename || `${params.entityId}_contract.pdf`,
        sizeBytes: 0,
      };
    }

    const match = trimmed.match(/^data:application\/pdf(?:;[^;,]+)*;base64,(.+)$/i);
    const rawBase64 = match ? match[1] : trimmed;
    const buffer = Buffer.from(rawBase64, 'base64');

    if (buffer.length < 64) {
      throw new BadRequestException('ملف العقد (PDF) غير صالح أو تالف');
    }
    if (buffer.length > MAX_PDF_BYTES) {
      throw new BadRequestException('حجم ملف الـ PDF يتجاوز الحد الأقصى المسموح به (10 ميجابايت)');
    }
    if (!isPdfMagicBytes(buffer)) {
      throw new BadRequestException('صيغة الملف غير مدعومة — يُسمح فقط بملفات PDF صالحة (%PDF-)');
    }

    const safeEntity = params.entityId.replace(/[^a-zA-Z0-9_-]/g, '');
    const safeFilename = (params.filename || `${safeEntity}_contract.pdf`)
      .replace(/[^\w.\-\u0600-\u06FF ]/g, '_')
      .slice(0, 120);
    const key = `${params.tenantId}/${params.folder}/${safeEntity}_contract_${crypto.randomUUID()}.pdf`;

    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: buffer,
        ContentType: 'application/pdf',
        Metadata: {
          tenant_id: params.tenantId,
          entity_id: safeEntity,
          kind: 'contract_pdf',
        },
      }),
    );

    return { key, filename: safeFilename, sizeBytes: buffer.length };
  }

  /**
   * Stores a generated binary/text export file (XLSX / CSV / WPS SIF) in private tenant-scoped MinIO S3.
   */
  async uploadPrivateBuffer(params: {
    tenantId: string;
    folder: 'payroll-exports';
    entityId: string;
    filename: string;
    contentType: string;
    buffer: Buffer;
  }): Promise<{ key: string; filename: string; sizeBytes: number }> {
    const safeEntity = params.entityId.replace(/[^a-zA-Z0-9_-]/g, '');
    const safeFilename = params.filename.replace(/[^\w.\-\u0600-\u06FF ]/g, '_').slice(0, 120);
    const ext = safeFilename.includes('.') ? safeFilename.split('.').pop()!.toLowerCase() : 'bin';
    const key = `${params.tenantId}/${params.folder}/${safeEntity}_${crypto.randomUUID().slice(0, 8)}.${ext}`;

    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: params.buffer,
        ContentType: params.contentType,
        ContentDisposition: `attachment; filename="${safeFilename}"`,
        Metadata: {
          tenant_id: params.tenantId,
          entity_id: safeEntity,
          kind: 'payroll_export',
        },
      }),
    );

    return { key, filename: safeFilename, sizeBytes: params.buffer.length };
  }

  /**
   * Generates a 15-minute (900s) pre-signed URL strictly scoped to the caller's tenantId.
   */
  async getTenantSignedUrl(
    tenantId: string,
    objectKey?: string | null,
  ): Promise<string | null> {
    if (!objectKey || !objectKey.trim()) return null;
    const cleanKey = objectKey.trim();

    // Enforce strict tenant prefix boundary — blocks cross-tenant object key guessing!
    if (!cleanKey.startsWith(`${tenantId}/`)) {
      throw new ForbiddenException('غير مصرح بالوصول إلى هذا الملف خارج نطاق شركتك');
    }

    const cmd = new GetObjectCommand({
      Bucket: this.bucket,
      Key: cleanKey,
    });
    return getSignedUrl(this.signingS3, cmd, { expiresIn: this.signedUrlTtl });
  }

  /**
   * Generates a 5-minute tenant-scoped Presigned PUT URL for direct client upload to S3/MinIO
   * without inflating payload size with Base64 JSON.
   */
  async createPresignedUploadUrl(params: {
    tenantId: string;
    folder:
      | 'driver-docs'
      | 'custody-photos'
      | 'custody-signatures'
      | 'maintenance-invoices'
      | 'incident-photos'
      | 'driver-contracts'
      | 'partner-contracts'
      | 'avatars';
    entityId: string;
    kind: string;
    contentType: string;
  }): Promise<{ key: string; uploadUrl: string; expiresInSeconds: number; contentType: string }> {
    const allowedMimeToExt: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/jpg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'application/pdf': 'pdf',
    };
    const normalizedMime = (params.contentType || 'image/jpeg').trim().toLowerCase();
    const ext = allowedMimeToExt[normalizedMime];
    if (!ext) {
      throw new BadRequestException('نوع الملف غير مدعوم — يُسمح فقط بـ JPEG / PNG / WebP / PDF');
    }

    const safeEntity = (params.entityId || 'entity').replace(/[^a-zA-Z0-9_-]/g, '');
    const safeKind = (params.kind || 'photo').replace(/[^a-zA-Z0-9_-]/g, '');
    const key = `${params.tenantId}/${params.folder}/${safeEntity}_${safeKind}_${crypto.randomUUID()}.${ext}`;
    const expiresInSeconds = 300; // 5 minutes

    const cmd = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: normalizedMime === 'image/jpg' ? 'image/jpeg' : normalizedMime,
      Metadata: {
        tenant_id: params.tenantId,
        entity_id: safeEntity,
        kind: safeKind,
      },
    });

    const uploadUrl = await getSignedUrl(this.signingS3, cmd, { expiresIn: expiresInSeconds });
    return {
      key,
      uploadUrl,
      expiresInSeconds,
      contentType: normalizedMime === 'image/jpg' ? 'image/jpeg' : normalizedMime,
    };
  }

  async healthCheck(): Promise<{ status: 'OK' | 'ERROR'; bucket: string; latencyMs: number }> {
    const start = Date.now();
    try {
      await this.s3.send(new HeadBucketCommand({ Bucket: this.bucket }));
      return { status: 'OK', bucket: this.bucket, latencyMs: Date.now() - start };
    } catch {
      return { status: 'ERROR', bucket: this.bucket, latencyMs: Date.now() - start };
    }
  }
}
