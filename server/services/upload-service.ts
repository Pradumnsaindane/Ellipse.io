import { randomUUID } from 'node:crypto'
import { extname } from 'node:path'
import { HttpError } from '../lib.ts'

/** MIME allowlist shared by the upload route and the client-side file pickers. */
export const ALLOWED_UPLOADS = new Map<string, string>([
  ['image/png', '.png'],
  ['image/jpeg', '.jpg'],
  ['image/webp', '.webp'],
  ['application/pdf', '.pdf'],
])

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024

export function assertAllowedUpload(mimeType: string): void {
  if (!ALLOWED_UPLOADS.has(mimeType)) {
    throw new HttpError(400, 'INVALID_FILE', 'Upload a PNG, JPG, WebP, or PDF file.')
  }
}

/** UUID filenames prevent traversal, collisions, and cache poisoning. */
export function uploadFilename(mimeType: string, originalName: string): string {
  const extension = ALLOWED_UPLOADS.get(mimeType) ?? extname(originalName) ?? ''
  return `${randomUUID()}${extension}`
}
