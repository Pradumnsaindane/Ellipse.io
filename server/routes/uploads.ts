import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Router } from 'express'
import multer from 'multer'
import { requireAuth } from '../auth.ts'
import { HttpError } from '../lib.ts'
import {
  assertAllowedUpload,
  MAX_UPLOAD_BYTES,
  uploadFilename,
} from '../services/upload-service.ts'

const here = dirname(fileURLToPath(import.meta.url))
export const uploadsDir = resolve(here, '..', 'uploads')
mkdirSync(uploadsDir, { recursive: true })

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, uploadsDir),
  filename: (_req, file, callback) => callback(null, uploadFilename(file.mimetype, file.originalname)),
})

const upload = multer({
  storage,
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

uploadsRouter.post('/', requireAuth, upload.single('file'), (req, res) => {
  if (!req.file) {
    throw new HttpError(400, 'NO_FILE', 'Choose a file to upload.')
  }
  res.status(201).json({
    file: {
      url: `/uploads/${req.file.filename}`,
      name: req.file.originalname,
      size: req.file.size,
      type: req.file.mimetype,
    },
  })
})
