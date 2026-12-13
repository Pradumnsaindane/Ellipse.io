import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname, extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Router } from 'express'
import multer from 'multer'
import { requireAuth } from '../auth.ts'
import { HttpError } from '../lib.ts'

const here = dirname(fileURLToPath(import.meta.url))
export const uploadsDir = resolve(here, '..', 'uploads')
mkdirSync(uploadsDir, { recursive: true })

const allowed = new Map<string, string>([
  ['image/png', '.png'],
  ['image/jpeg', '.jpg'],
  ['image/webp', '.webp'],
  ['application/pdf', '.pdf'],
])

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, uploadsDir),
  filename: (_req, file, callback) => {
    const extension = allowed.get(file.mimetype) ?? extname(file.originalname) ?? ''
    callback(null, `${randomUUID()}${extension}`)
  },
})

const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!allowed.has(file.mimetype)) {
      callback(new HttpError(400, 'INVALID_FILE', 'Upload a PNG, JPG, WebP, or PDF file.'))
      return
    }
    callback(null, true)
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
