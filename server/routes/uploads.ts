import { Router } from 'express'
import multer from 'multer'
import { authUser, requireAuth } from '../auth.ts'
import { getOne, nowIso, run } from '../db.ts'
import { asyncHandler, HttpError } from '../lib.ts'
import { auditContext, recordAudit } from '../services/audit-service.ts'
import {
  createSignedAccessUrl,
  deleteUpload,
  parseObjectKey,
  storeUpload,
} from '../services/storage-service.ts'
import {
  assertAllowedUpload,
  assertFileSignature,
  MAX_UPLOAD_BYTES,
  uploadFilename,
} from '../services/upload-service.ts'

/**
 * Files are buffered in memory (MAX_UPLOAD_SIZE_MB cap) so the signature can be checked
 * before anything touches disk or object storage. Nothing invalid is ever
 * publicly reachable.
 */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: (_req, file, callback) => {
    try {
      assertAllowedUpload(file.mimetype)
      callback(null, true)
    } catch (error) {
      callback(error as Error)
    }
  },
})

export const uploadsRouter = Router()

/**
 * The per-account request limiter caps count; this caps bytes as well so one
 * account cannot fill the volume with repeated 8 MB uploads. Single-process
 * memory is sufficient while SQLite keeps the deployment to one writer.
 */
const UPLOAD_BUDGET_BYTES = 100 * 1024 * 1024
const UPLOAD_BUDGET_WINDOW_MS = 60 * 60 * 1000
const uploadBudgets = new Map<string, { resetAt: number; used: number }>()

function consumeUploadBudget(userId: string, bytes: number): void {
  const now = Date.now()
  const current = uploadBudgets.get(userId)
  const entry =
    !current || current.resetAt <= now
      ? { resetAt: now + UPLOAD_BUDGET_WINDOW_MS, used: 0 }
      : current

  if (entry.used + bytes > UPLOAD_BUDGET_BYTES) {
    throw new HttpError(
      429,
      'UPLOAD_QUOTA_EXCEEDED',
      'Upload quota reached. Try again in an hour or remove unused media.',
    )
  }

  entry.used += bytes
  uploadBudgets.set(userId, entry)

  if (uploadBudgets.size > 10_000) {
    for (const [key, value] of uploadBudgets) {
      if (value.resetAt <= now) uploadBudgets.delete(key)
    }
  }
}

uploadsRouter.post(
  '/',
  requireAuth,
  upload.single('file'),
  asyncHandler(async (req, res) => {
    const file = req.file
    if (!file) {
      throw new HttpError(400, 'NO_FILE', 'Choose a file to upload.')
    }

    assertFileSignature(file.buffer, file.mimetype)
    consumeUploadBudget(authUser(req).id, file.size)
    const filename = uploadFilename(file.mimetype, file.originalname)
    const stored = await storeUpload(file.buffer, filename, file.mimetype)
    await run(
      'INSERT INTO uploads (id, owner_id, storage_key, storage, created_at) VALUES (?, ?, ?, ?, ?)',
      [filename, authUser(req).id, stored.url, stored.storage, nowIso()],
    )

    await recordAudit({
      actorId: authUser(req).id,
      action: 'upload.created',
      entityType: 'upload',
      entityId: filename,
      metadata: { type: file.mimetype, size: file.size, storage: stored.storage },
      context: auditContext(req),
    })

    res.status(201).json({
      file: {
        url: stored.url,
        name: file.originalname,
        size: file.size,
        type: file.mimetype,
      },
    })
  }),
)

/**
 * Deletes an uploaded object. Only the uploader may delete it; ownership is
 * the `uploads` row written at upload time. Files uploaded before that
 * table existed are not deletable through the API.
 */
uploadsRouter.delete(
  '/:filename',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = authUser(req)
    const filename = Array.isArray(req.params.filename)
      ? (req.params.filename[0] ?? '')
      : req.params.filename
    const row = await getOne<{ owner_id: string; storage_key: string }>(
      'SELECT owner_id, storage_key FROM uploads WHERE id = ?',
      [filename],
    )
    if (!row) {
      throw new HttpError(404, 'NOT_FOUND', 'Upload not found.')
    }
    if (row.owner_id !== user.id) {
      throw new HttpError(403, 'FORBIDDEN', 'You do not own this upload.')
    }
    await deleteUpload(row.storage_key)
    await run('DELETE FROM uploads WHERE id = ?', [filename])
    await recordAudit({
      actorId: user.id,
      action: 'upload.deleted',
      entityType: 'upload',
      entityId: filename,
      context: auditContext(req),
    })
    res.json({ ok: true })
  }),
)

export const filesRouter = Router()

/**
 * Temporary access to private objects: validates the generated key shape,
 * requires sign-in for PDFs (pitch decks), and redirects to a fresh
 * five-minute signed URL. Signed URLs are minted per request and never
 * stored. Images stay reachable by their unguessable UUID key because they
 * are branding assets on public startup pages.
 */
filesRouter.get(
  '/uploads/:year/:month/:file',
  asyncHandler(async (req, res) => {
    const param = (value: string | string[] | undefined): string =>
      Array.isArray(value) ? (value[0] ?? '') : (value ?? '')
    const key = `uploads/${param(req.params.year)}/${param(req.params.month)}/${param(req.params.file)}`
    if (!parseObjectKey(key)) {
      throw new HttpError(404, 'NOT_FOUND', 'File not found.')
    }
    if (key.endsWith('.pdf') && !req.user) {
      throw new HttpError(401, 'UNAUTHORIZED', 'Please sign in to view this file.')
    }
    const signedUrl = await createSignedAccessUrl(key)
    res.setHeader('Cache-Control', 'private, no-store')
    res.redirect(302, signedUrl)
  }),
)
