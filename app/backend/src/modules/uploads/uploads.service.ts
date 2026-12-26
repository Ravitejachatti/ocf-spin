import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import * as crypto from 'crypto';
import { bi } from '../../common/i18n';

const CASE_EVIDENCE_BUCKET = 'case-evidence';
const CASE_EVIDENCE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime'];

const LESSON_CONTENT_BUCKET = 'lesson-content';
const LESSON_CONTENT_MIME_TYPES = [
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'audio/mpeg',
  'audio/mp4',
  'audio/wav',
  'application/pdf',
];

const CASE_VOICE_BUCKET = 'case-voice';
// What phone and desktop browsers produce when they record the microphone.
const CASE_VOICE_MIME_TYPES = ['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/x-m4a', 'audio/aac'];

const SOIL_REPORT_BUCKET = 'soil-reports';
const SOIL_REPORT_MIME_TYPES = ['application/pdf'];

const PRODUCT_IMAGE_BUCKET = 'product-images';
const PRODUCT_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25MB

// Supports both Cloudflare R2 (STORAGE_PROVIDER=r2 — 10GB free, $0 egress)
// and Supabase Storage (default fallback when R2 env vars aren't configured).
@Injectable()
export class UploadsService {
  private readonly provider: 'r2' | 'supabase';
  private readonly supabaseClient?: SupabaseClient;
  private readonly r2Client?: S3Client;
  private readonly r2Bucket?: string;
  private readonly r2PublicUrl?: string;
  private readonly readyBuckets = new Set<string>();

  constructor(private readonly config: ConfigService) {
    const requested = this.config.get<string>('STORAGE_PROVIDER')?.toLowerCase();
    this.provider = requested === 'r2' ? 'r2' : 'supabase';

    if (this.provider === 'r2') {
      const accountId = this.config.getOrThrow<string>('R2_ACCOUNT_ID');
      this.r2Bucket = this.config.getOrThrow<string>('R2_BUCKET');
      this.r2PublicUrl = this.config.getOrThrow<string>('R2_PUBLIC_URL').replace(/\/$/, '');
      this.r2Client = new S3Client({
        region: 'auto',
        endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
        credentials: {
          accessKeyId: this.config.getOrThrow<string>('R2_ACCESS_KEY_ID'),
          secretAccessKey: this.config.getOrThrow<string>('R2_SECRET_ACCESS_KEY'),
        },
      });
    } else {
      this.supabaseClient = createClient(
        this.config.getOrThrow<string>('SUPABASE_URL'),
        this.config.getOrThrow<string>('SUPABASE_SERVICE_ROLE_KEY'),
      );
    }
  }

  async uploadCaseEvidence(caseId: string, file: Express.Multer.File): Promise<string> {
    return this.upload({
      file,
      bucket: CASE_EVIDENCE_BUCKET,
      allowedMimeTypes: CASE_EVIDENCE_MIME_TYPES,
      pathPrefix: `cases/${caseId}`,
      typeErrorMessage: bi(
        'Only JPEG/PNG/WEBP photos or MP4/WEBM/MOV videos are allowed',
        'JPEG/PNG/WEBP ఫోటోలు లేదా MP4/WEBM/MOV వీడియోలు మాత్రమే అనుమతించబడతాయి',
      ),
    });
  }

  async uploadBookingPhoto(bookingId: string, file: Express.Multer.File): Promise<string> {
    return this.upload({
      file,
      bucket: CASE_EVIDENCE_BUCKET,
      allowedMimeTypes: PRODUCT_IMAGE_MIME_TYPES,
      pathPrefix: `bookings/${bookingId}`,
      typeErrorMessage: bi('Only JPEG/PNG/WEBP photos are allowed', 'JPEG/PNG/WEBP ఫోటోలు మాత్రమే అనుమతించబడతాయి'),
    });
  }

  async uploadCaseVoice(caseId: string, file: Express.Multer.File): Promise<string> {
    if (file) file.mimetype = file.mimetype.split(';')[0].trim();
    return this.upload({
      file,
      bucket: CASE_VOICE_BUCKET,
      allowedMimeTypes: CASE_VOICE_MIME_TYPES,
      pathPrefix: `cases/${caseId}`,
      typeErrorMessage: bi('Only audio recordings are allowed', 'ఆడియో రికార్డింగ్‌లు మాత్రమే అనుమతించబడతాయి'),
    });
  }

  async uploadLessonContent(lessonId: string, file: Express.Multer.File): Promise<string> {
    return this.upload({
      file,
      bucket: LESSON_CONTENT_BUCKET,
      allowedMimeTypes: LESSON_CONTENT_MIME_TYPES,
      pathPrefix: `lessons/${lessonId}`,
      typeErrorMessage: bi(
        'Only MP4/WEBM/MOV video, MP3/WAV audio, or PDF files are allowed',
        'MP4/WEBM/MOV వీడియో, MP3/WAV ఆడియో, లేదా PDF ఫైళ్లు మాత్రమే అనుమతించబడతాయి',
      ),
    });
  }

  async uploadSoilReport(sampleId: string, file: Express.Multer.File): Promise<string> {
    return this.upload({
      file,
      bucket: SOIL_REPORT_BUCKET,
      allowedMimeTypes: SOIL_REPORT_MIME_TYPES,
      pathPrefix: `samples/${sampleId}`,
      typeErrorMessage: bi('Only PDF files are allowed', 'PDF ఫైళ్లు మాత్రమే అనుమతించబడతాయి'),
    });
  }

  async uploadProductImage(productId: string, file: Express.Multer.File): Promise<string> {
    return this.upload({
      file,
      bucket: PRODUCT_IMAGE_BUCKET,
      allowedMimeTypes: PRODUCT_IMAGE_MIME_TYPES,
      pathPrefix: `products/${productId}`,
      typeErrorMessage: bi('Only JPEG/PNG/WEBP photos are allowed', 'JPEG/PNG/WEBP ఫోటోలు మాత్రమే అనుమతించబడతాయి'),
    });
  }

  // Issues a 5-minute presigned PUT URL for direct client -> R2 uploads (bypasses server RAM).
  async createPresignedR2Upload(params: {
    folder: 'case-evidence' | 'case-voice' | 'lesson-content' | 'soil-reports' | 'product-images';
    entityId: string;
    contentType: string;
    ext: string;
  }): Promise<{ uploadUrl: string; publicUrl: string; key: string }> {
    if (this.provider !== 'r2' || !this.r2Client || !this.r2Bucket || !this.r2PublicUrl) {
      throw new BadRequestException(bi('Direct upload is only enabled with R2 storage', 'డైరెక్ట్ అప్‌లోడ్ R2 స్టోరేజ్‌తో మాత్రమే పనిచేస్తుంది'));
    }
    const cleanExt = params.ext.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'bin';
    const key = `${params.folder}/${params.entityId}/${crypto.randomUUID()}.${cleanExt}`;
    const command = new PutObjectCommand({
      Bucket: this.r2Bucket,
      Key: key,
      ContentType: params.contentType,
    });
    const uploadUrl = await getSignedUrl(this.r2Client, command, { expiresIn: 300 });
    return {
      uploadUrl,
      publicUrl: `${this.r2PublicUrl}/${key}`,
      key,
    };
  }

  private async upload(params: {
    file: Express.Multer.File;
    bucket: string;
    allowedMimeTypes: string[];
    pathPrefix: string;
    typeErrorMessage: string;
  }): Promise<string> {
    const { file, bucket, allowedMimeTypes, pathPrefix, typeErrorMessage } = params;
    if (!file) {
      throw new BadRequestException(bi('No file provided', 'ఫైల్ అందించబడలేదు'));
    }
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(typeErrorMessage);
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException(bi('File is too large (max 25MB)', 'ఫైల్ చాలా పెద్దది (గరిష్టం 25MB)'));
    }

    const ext = file.originalname.includes('.') ? file.originalname.split('.').pop() : 'bin';
    const path = `${pathPrefix}/${crypto.randomUUID()}.${ext}`;

    if (this.provider === 'r2' && this.r2Client && this.r2Bucket && this.r2PublicUrl) {
      const key = `${bucket}/${path}`;
      try {
        await this.r2Client.send(
          new PutObjectCommand({
            Bucket: this.r2Bucket,
            Key: key,
            Body: file.buffer,
            ContentType: file.mimetype,
          }),
        );
      } catch {
        throw new BadRequestException(bi('Could not upload file', 'ఫైల్‌ను అప్‌లోడ్ చేయలేకపోయాము'));
      }
      return `${this.r2PublicUrl}/${key}`;
    }

    if (!this.supabaseClient) {
      throw new BadRequestException(bi('Storage provider is not configured', 'స్టోరేజ్ ప్రొవైడర్ కాన్ఫిగర్ చేయబడలేదు'));
    }

    await this.ensureBucket(bucket);
    const { error } = await this.supabaseClient.storage.from(bucket).upload(path, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });
    if (error) {
      throw new BadRequestException(bi('Could not upload file', 'ఫైల్‌ను అప్‌లోడ్ చేయలేకపోయాము'));
    }

    return this.supabaseClient.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  }

  private async ensureBucket(bucket: string): Promise<void> {
    if (!this.supabaseClient || this.readyBuckets.has(bucket)) return;
    const { data: buckets } = await this.supabaseClient.storage.listBuckets();
    if (!buckets?.some((b) => b.name === bucket)) {
      await this.supabaseClient.storage.createBucket(bucket, { public: true, fileSizeLimit: MAX_FILE_SIZE_BYTES });
    }
    this.readyBuckets.add(bucket);
  }
}
