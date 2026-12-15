import { mkdir, unlink, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { config } from '../config.ts'
import { HttpError } from '../lib.ts'
import { log } from '../logger.ts'

/**
 * Storage backends:
 * - Supabase Storage (preferred) when SUPABASE_URL + SUPABASE_SECRET_KEY are
 *   set. Objects live in a PRIVATE bucket under date-prefixed keys. SQLite
 *   stores only the object key (inside the returned `/api/files/...` path);
 *   `GET /api/files/<key>` mints a short-lived signed URL per request.
 * - Local disk (`UPLOAD_DIR`) otherwise, served from `/uploads/<filename>`.
 * A partial Supabase configuration must never silently split files between
 * backends — config warns at startup and uploads stay local.
 */

export const FILE_URL_PREFIX = '/api/files/'
const SIGNED_URL_TTL_SECONDS = 300

interface SupabaseConfig {
  url: string
  secretKey: string
  bucket: string
}

let client: SupabaseClient | null = null

function supabaseConfig(): SupabaseConfig | null {
  const { supabaseUrl, supabaseSecretKey, bucket, enabled } = config.storage
  if (!enabled || !supabaseUrl || !supabaseSecretKey || !bucket) return null
  return { url: supabaseUrl, secretKey: supabaseSecretKey, bucket }
}

export function isObjectStorageEnabled(): boolean {
  return supabaseConfig() !== null
}

function supabase(cfg: SupabaseConfig): SupabaseClient {
  client ??= createClient(cfg.url, cfg.secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  return client
}

/** Date-prefixed keys keep bucket listings manageable at millions of uploads. */
export function objectKey(filename: string, date = new Date()): string {
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  return `uploads/${year}/${month}/${filename}`
}

const KEY_PATTERN = /^uploads\/\d{4}\/\d{2}\/[a-f0-9-]+\.(png|jpg|jpeg|webp|pdf)$/
const LOCAL_PATTERN = /^[a-f0-9-]+\.(png|jpg|jpeg|webp|pdf)$/

/**
 * Accepts a stored reference (`/api/files/uploads/2026/01/<uuid>.png`,
 * a bare object key, or a legacy `/uploads/<uuid>.png`) and returns the
 * Supabase object key, or null for anything that does not match the strict
 * generated-key format. This is the path-traversal guard for file serving
 * and deletion: user input can never escape the generated key namespace.
 */
export function parseObjectKey(ref: string): string | null {
  const cleaned = ref
    .split(/[?#]/)[0]!
    .replace(/^\/+/, '')
  const key = cleaned.startsWith('api/files/') ? cleaned.slice('api/files/'.length) : cleaned
  const decoded = safeDecode(key)
  return KEY_PATTERN.test(decoded) ? decoded : null
}

export function parseLocalFilename(ref: string): string | null {
  const cleaned = basename(ref.split(/[?#]/)[0] ?? '')
  const decoded = safeDecode(cleaned)
  return LOCAL_PATTERN.test(decoded) ? decoded : null
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

export interface StoredUpload {
  url: string
  storage: 'object' | 'local'
}

/**
 * Writes validated bytes to Supabase Storage when configured, otherwise to
 * the local uploads directory. The caller has already checked MIME, file
 * signature, and size. The returned `url` is a stable identifier that is
 * stored in SQLite — never an expiring signed URL.
 */
export async function storeUpload(
  buffer: Buffer,
  filename: string,
  contentType: string,
): Promise<StoredUpload> {
  const cfg = supabaseConfig()
  if (!cfg) {
    await mkdir(config.uploadsDir, { recursive: true })
    await writeFile(join(config.uploadsDir, filename), buffer, { flag: 'wx' })
    return { url: `/uploads/${filename}`, storage: 'local' }
  }

  const key = objectKey(filename)
  const { error } = await supabase(cfg)
    .storage.from(cfg.bucket)
    .upload(key, buffer, { contentType, upsert: false })
  if (error) {
    log('error', 'supabase_upload_failed', { key, error: error.message })
    throw new HttpError(502, 'STORAGE_UNAVAILABLE', 'The file could not be stored. Please try again.')
  }

  return { url: `${FILE_URL_PREFIX}${key}`, storage: 'object' }
}

/**
 * Mints a short-lived signed URL for a private object, or returns the local
 * `/uploads/...` path when local storage is active. Called per request by
 * the file-access route; signed URLs are never persisted.
 */
export async function createSignedAccessUrl(key: string): Promise<string> {
  const cfg = supabaseConfig()
  if (!cfg) {
    return `/uploads/${basename(key)}`
  }
  const { data, error } = await supabase(cfg)
    .storage.from(cfg.bucket)
    .createSignedUrl(key, SIGNED_URL_TTL_SECONDS)
  if (error || !data?.signedUrl) {
    log('error', 'supabase_signed_url_failed', {
      key,
      error: error?.message ?? 'missing signed URL',
    })
    throw new HttpError(502, 'STORAGE_UNAVAILABLE', 'The file could not be accessed right now.')
  }
  return data.signedUrl
}

/**
 * Deletes an object by stored reference. Accepts any reference shape that
 * `parseObjectKey` / `parseLocalFilename` recognise and rejects everything
 * else. Returns true when an object was removed (or already absent locally).
 */
export async function deleteUpload(ref: string): Promise<boolean> {
  const key = parseObjectKey(ref)
  const cfg = supabaseConfig()
  if (cfg && key) {
    const { error } = await supabase(cfg).storage.from(cfg.bucket).remove([key])
    if (error) {
      log('error', 'supabase_delete_failed', { key, error: error.message })
      throw new HttpError(502, 'STORAGE_UNAVAILABLE', 'The file could not be deleted right now.')
    }
    return true
  }

  const filename = parseLocalFilename(ref)
  if (!filename) return false
  try {
    await unlink(join(config.uploadsDir, filename))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }
  return true
}
