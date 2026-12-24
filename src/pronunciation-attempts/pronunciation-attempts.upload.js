import path from 'node:path';
import multer from 'multer';
import { PronunciationError } from './pronunciation-attempts.domain.js';

const rawMaxAudioSizeMb = process.env.MAX_AUDIO_SIZE_MB;
const MAX_AUDIO_SIZE_MB =
  rawMaxAudioSizeMb === undefined || rawMaxAudioSizeMb === null || String(rawMaxAudioSizeMb).trim() === ''
    ? 10
    : Number(rawMaxAudioSizeMb);
const MAX_AUDIO_SIZE_BYTES = MAX_AUDIO_SIZE_MB * 1024 * 1024;

if (!Number.isFinite(MAX_AUDIO_SIZE_MB) || MAX_AUDIO_SIZE_MB <= 0) {
  throw new Error('MAX_AUDIO_SIZE_MB must be a positive number.');
}

const allowedMimeTypes = new Set([
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/x-m4a',
  'audio/webm',
]);

const allowedExtensions = new Set(['.wav', '.mp3', '.m4a', '.webm']);

function normalizeMimeType(mimetype) {
  if (typeof mimetype !== 'string') return '';
  return mimetype.split(';')[0].trim().toLowerCase();
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_AUDIO_SIZE_BYTES,
    files: 1,
  },
  fileFilter(req, file, callback) {
    const extension = path.extname(file.originalname || '').toLowerCase();
    const baseMimeType = normalizeMimeType(file.mimetype);

    if (!allowedMimeTypes.has(baseMimeType) || !allowedExtensions.has(extension)) {
      return callback(new PronunciationError(
        'Unsupported audio format. Allowed formats: wav, mp3, m4a, webm.',
        { statusCode: 415, code: 'UNSUPPORTED_AUDIO_TYPE' },
      ));
    }

    return callback(null, true);
  },
});

// Authentication is placed before this middleware in the route so
// unauthenticated requests do not cause audio files to be buffered in memory.
export function uploadAudio(req, res, next) {
  upload.single('audio')(req, res, (error) => {
    if (!error) return next();

    if (error instanceof PronunciationError) {
      return res.status(error.statusCode).json({
        success: false,
        errorCode: error.code,
        message: error.message,
      });
    }

    if (error instanceof multer.MulterError) {
      const isTooLarge = error.code === 'LIMIT_FILE_SIZE';
      return res.status(isTooLarge ? 413 : 400).json({
        success: false,
        errorCode: error.code,
        message: isTooLarge
          ? `Audio file exceeds the ${MAX_AUDIO_SIZE_MB} MB size limit.`
          : 'Invalid audio upload.',
      });
    }

    return res.status(400).json({
      success: false,
      errorCode: 'MALFORMED_MULTIPART_REQUEST',
      message: 'Malformed multipart form-data request.',
    });
  });
}
