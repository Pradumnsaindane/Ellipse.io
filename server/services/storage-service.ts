import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { config } from '../config.ts'
import { HttpError } from '../lib.ts'
import { log } from '../logger.ts'

interface ObjectStorageConfig {
  endpoint: string
  bucket: string
  accessKeyId: string
  secretAccessKey: string
  cdnBaseUrl: string
}

let client: S3Client | null = null

/**
 * Uploads are local-disk only until every R2/S3 value is present. A partial
 * configuration must never silently switch the backend and lose files.
 */
function objectStorage(): ObjectStorageConfig | null {
  const { endpoint, bucket, accessKeyId, secretAccessKey, cdnBaseUrl } = config.storage
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey || !cdnBaseUrl) return null
  return { endpoint, bucket, accessKeyId, secretAccessKey, cdnBaseUrl }
}

export function isObjectStorageEnabled(): boolean {
  return objectStorage() !== null
}

/** Date-prefixed keys keep bucket listings manageable at millions of uploads. */
export function objectKey(filename: string, date = new Date()): string {
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  return `uploads/${year}/${month}/${filename}`
}

function s3(storage: ObjectStorageConfig): S3Client {
  client ??= new S3Client({
    region: config.storage.region,
    endpoint: storage.endpoint,
    forcePathStyle: config.storage.forcePathStyle,
    credentials: {
      accessKeyId: storage.accessKeyId,
      secretAccessKey: storage.secretAccessKey,
    },
  })
  return client
}

export interface StoredUpload {
  url: string
  storage: 'object' | 'local'
}

/**
 * Writes validated bytes to R2/S3 when configured, otherwise to the local
 * uploads directory. The caller has already checked MIME and file signature.
 */
export async function storeUpload(
  buffer: Buffer,
  filename: string,
  contentType: string,
): Promise<StoredUpload> {
  const storage = objectStorage()
  if (!storage) {
    await mkdir(config.uploadsDir, { recursive: true })
    await writeFile(join(config.uploadsDir, filename), buffer, { flag: 'wx' })
    return { url: `/uploads/${filename}`, storage: 'local' }
  }

  const key = objectKey(filename)
  try {
    await s3(storage).send(
      new PutObjectCommand({
        Bucket: storage.bucket,
        Key: key,
        Body: buffer,
        ContentType: contentType,
        CacheControl: 'public, max-age=31536000, immutable',
        ContentDisposition: contentType === 'application/pdf' ? 'attachment' : 'inline',
      }),
    )
  } catch (error) {
    log('error', 'object_storage_upload_failed', {
      key,
      error: error instanceof Error ? error.message : String(error),
    })
    throw new HttpError(502, 'STORAGE_UNAVAILABLE', 'The file could not be stored. Please try again.')
  }

  return { url: `${storage.cdnBaseUrl}/${key}`, storage: 'object' }
}
