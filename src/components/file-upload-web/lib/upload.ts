import { api } from '../../../lib/api'
import { MAX_BYTES } from '../files'

export { MAX_BYTES }

export interface UploadTarget {
  name: string
  size: number
  file?: File
}

export class UploadError extends Error {
  readonly code: 'aborted'

  constructor(message: string, code: 'aborted') {
    super(message)
    this.code = code
  }
}

export function uploadFile(
  file: UploadTarget,
  onProgress: (fraction: number) => void,
  signal?: AbortSignal,
): Promise<{ url: string }> {
  if (!file.file) {
    return Promise.reject(new Error('The selected file is no longer available. Please choose it again.'))
  }
  return api.upload(file.file, { signal, onProgress }).catch((error: unknown) => {
    if (signal?.aborted) throw new UploadError('Upload cancelled', 'aborted')
    throw error
  })
}

/** The upload endpoint validates the file before returning, so there is no extra finalize step. */
export function finalizeUploads(): Promise<void> {
  return Promise.resolve()
}
