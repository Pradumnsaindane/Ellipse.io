import { Router } from 'express'
import multer from 'multer'
import { authUser, requireAuth } from '../auth.ts'
import { asyncHandler, HttpError } from '../lib.ts'
import { auditContext, recordAudit } from '../services/audit-service.ts'
import { storeUpload } from '../services/storage-service.ts'
import {
  assertAllowedUpload,
  assertFileSignature,
  MAX_UPLOAD_BYTES,
  uploadFilename,
} from '../services/upload-service.ts'

/**
 * Files are buffered in memory (8 MB cap) so the signature can be checked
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

    recordAudit({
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
