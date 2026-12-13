import { mkdirSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Router } from 'express'
import multer from 'multer'
import { authUser, requireAuth } from '../auth.ts'
import { config } from '../config.ts'
import { asyncHandler, HttpError } from '../lib.ts'
import { auditContext, recordAudit } from '../services/audit-service.ts'
import {
  assertAllowedUpload,
  assertFileSignature,
  MAX_UPLOAD_BYTES,
  uploadFilename,
} from '../services/upload-service.ts'

mkdirSync(config.uploadsDir, { recursive: true })

/**
 * Files are buffered in memory (8 MB cap) so the signature can be checked
 * before anything touches disk. Nothing invalid is ever publicly reachable.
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
    const filename = uploadFilename(file.mimetype, file.originalname)
    await writeFile(join(config.uploadsDir, filename), file.buffer, { flag: 'wx' })

    recordAudit({
      actorId: authUser(req).id,
      action: 'upload.created',
      entityType: 'upload',
      entityId: filename,
      metadata: { type: file.mimetype, size: file.size },
      context: auditContext(req),
    })

    res.status(201).json({
      file: {
        url: `/uploads/${filename}`,
        name: file.originalname,
        size: file.size,
        type: file.mimetype,
      },
    })
  }),
)
