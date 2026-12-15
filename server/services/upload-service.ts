import { randomUUID } from 'node:crypto'
import { extname } from 'node:path'
import { config } from '../config.ts'
import { HttpError } from '../lib.ts'

/** MIME allowlist shared by the upload route and the client-side file pickers. */
export const ALLOWED_UPLOADS = new Map<string, string>([
  ['image/png', '.png'],
  ['image/jpeg', '.jpg'],
  ['image/webp', '.webp'],
  ['application/pdf', '.pdf'],
])

/** Configurable via MAX_UPLOAD_SIZE_MB (default 5 MB). */
export const MAX_UPLOAD_BYTES = Math.floor(config.storage.maxUploadMb * 1024 * 1024)

export function assertAllowedUpload(mimeType: string): void {
  if (!ALLOWED_UPLOADS.has(mimeType)) {
    throw new HttpError(400, 'INVALID_FILE', 'Upload a PNG, JPG, WebP, or PDF file.')
  }
}

/**
 * Browsers send a client-controlled Content-Type. Checking the file signature
 * stops an HTML/JS payload from being uploaded as `image/png` and later served
 * from the app origin.
 */
export function assertFileSignature(buffer: Buffer, mimeType: string): void {
  const valid =
    (mimeType === 'image/png' &&
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) ||
    (mimeType === 'image/jpeg' &&
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff) ||
    (mimeType === 'image/webp' &&
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP') ||
    (mimeType === 'application/pdf' &&
      buffer.length >= 5 &&
      buffer.subarray(0, 5).toString('ascii') === '%PDF-')

  if (!valid) {
    throw new HttpError(
      400,
      'INVALID_FILE_CONTENT',
      'The file contents do not match the declared file type.',
    )
  }
}

/** UUID filenames prevent traversal, collisions, and cache poisoning. */
export function uploadFilename(mimeType: string, originalName: string): string {
  const extension = ALLOWED_UPLOADS.get(mimeType) ?? extname(originalName) ?? ''
  return `${randomUUID()}${extension}`
}
