const express = require('express');
const multer = require('multer');
const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs/promises');
const { randomUUID } = require('node:crypto');

const pool = require('../config/db');
const { authenticate } = require('../middlewares/auth');

const router = express.Router();

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_DOCUMENTS = 5;

// Private development storage, outside the repository.
const DOCUMENT_DIR = path.join(
  os.homedir(),
  'EduConnect-private',
  'tutor-documents'
);

const parseUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
    fields: 0,
    parts: 1,
    fieldNameSize: 100,
  },
}).single('document');

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function publicDocument(row) {
  return {
    id: row.id,
    originalFilename: row.original_filename,
    mimeType: row.mime_type,
    sizeBytes: row.size_bytes,
    createdAt: row.created_at,
  };
}

function validateFile(file) {
  if (!file || file.size === 0) {
    throw httpError(400, 'Choose a non-empty qualification document.');
  }

  const originalFilename = path
    .basename(file.originalname.replace(/\\/g, '/'))
    .replace(/[\u0000-\u001f\u007f]/g, '_')
    .normalize('NFC');

  if (!originalFilename || originalFilename.length > 255) {
    throw httpError(400, 'The filename must contain 1 to 255 characters.');
  }

  const extension = path.extname(originalFilename).toLowerCase();
  const buffer = file.buffer;

  const isPdf =
    buffer.length >= 5 &&
    buffer.subarray(0, 5).equals(Buffer.from('%PDF-'));

  const isPng =
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    );

  const isJpeg =
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;

  if (extension === '.pdf' && isPdf) {
    return {
      originalFilename,
      extension: '.pdf',
      mimeType: 'application/pdf',
    };
  }

  if (extension === '.png' && isPng) {
    return {
      originalFilename,
      extension: '.png',
      mimeType: 'image/png',
    };
  }

  if (['.jpg', '.jpeg'].includes(extension) && isJpeg) {
    return {
      originalFilename,
      extension: '.jpg',
      mimeType: 'image/jpeg',
    };
  }

  throw httpError(
    400,
    'Upload a PDF, PNG, or JPEG whose file contents match its extension.'
  );
}

router.use(authenticate);

router.use((req, res, next) => {
  if (req.user.role !== 'tutor') {
    return res.status(403).json({
      status: 'error',
      message: 'This operation is available to tutor accounts only.',
    });
  }

  next();
});

// GET /api/tutor-documents
router.get('/', async (req, res) => {
  try {
    const [profiles] = await pool.query(
      'SELECT id FROM tutor_profiles WHERE user_id = ?',
      [req.user.id]
    );

    if (profiles.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Tutor profile not found.',
      });
    }

    const [documents] = await pool.query(
      `SELECT id, original_filename, mime_type, size_bytes, created_at
       FROM tutor_documents
       WHERE tutor_profile_id = ?
       ORDER BY created_at DESC, id DESC`,
      [profiles[0].id]
    );

    return res.status(200).json({
      status: 'success',
      data: {
        documents: documents.map(publicDocument),
      },
    });
  } catch (error) {
    console.error('List tutor documents failed:', error);

    return res.status(500).json({
      status: 'error',
      message: 'Unable to load qualification documents.',
    });
  }
});

// Parse multipart data only after authentication and role checks.
router.post(
  '/',
  (req, res, next) => {
    parseUpload(req, res, (error) => {
      if (!error) return next();

      const tooLarge = error.code === 'LIMIT_FILE_SIZE';

      return res.status(tooLarge ? 413 : 400).json({
        status: 'error',
        message: tooLarge
          ? 'The maximum document size is 5 MiB.'
          : 'Upload one file using the document field, without extra fields.',
      });
    });
  },
  async (req, res) => {
    let connection;
    let transactionStarted = false;
    let storedPath;
    let fileWritten = false;

    try {
      const accepted = validateFile(req.file);

      // The directory must already exist.
      const directory = await fs.lstat(DOCUMENT_DIR);

      if (
        !directory.isDirectory() ||
        directory.isSymbolicLink() ||
        (directory.mode & 0o077) !== 0
      ) {
        throw new Error(
          'Document directory must be a private directory with owner-only permissions.'
        );
      }

      connection = await pool.getConnection();

      await connection.beginTransaction();
      transactionStarted = true;

      // Serialize document/profile changes for this Tutor.
      const [profiles] = await connection.query(
        `SELECT id, verification_status
         FROM tutor_profiles
         WHERE user_id = ?
         FOR UPDATE`,
        [req.user.id]
      );

      if (profiles.length === 0) {
        throw httpError(404, 'Tutor profile not found.');
      }

      const profile = profiles[0];

      if (
        !['draft', 'rejected'].includes(profile.verification_status)
      ) {
        throw httpError(
          409,
          'Documents can only be added to draft or rejected applications. A verified profile must first be returned to draft through profile editing.'
        );
      }

      const [counts] = await connection.query(
        `SELECT COUNT(*) AS total
         FROM tutor_documents
         WHERE tutor_profile_id = ?`,
        [profile.id]
      );

      if (Number(counts[0].total) >= MAX_DOCUMENTS) {
        throw httpError(
          409,
          'You can store a maximum of 5 qualification documents.'
        );
      }

      const storageKey = `${randomUUID()}${accepted.extension}`;
      storedPath = path.join(DOCUMENT_DIR, storageKey);

      await fs.writeFile(storedPath, req.file.buffer, {
        flag: 'wx',
        mode: 0o600,
      });

      fileWritten = true;

      const [inserted] = await connection.query(
        `INSERT INTO tutor_documents
            (
              tutor_profile_id,
              original_filename,
              storage_key,
              mime_type,
              size_bytes
            )
         VALUES (?, ?, ?, ?, ?)`,
        [
          profile.id,
          accepted.originalFilename,
          storageKey,
          accepted.mimeType,
          req.file.size,
        ]
      );

      await connection.query(
        `UPDATE tutor_profiles
         SET verification_status = 'draft',
             is_verified = FALSE
         WHERE id = ?`,
        [profile.id]
      );

      const [documents] = await connection.query(
        `SELECT id, original_filename, mime_type, size_bytes, created_at
         FROM tutor_documents
         WHERE id = ?`,
        [inserted.insertId]
      );

      await connection.commit();
      transactionStarted = false;

      return res.status(201).json({
        status: 'success',
        message:
          'Qualification document uploaded. Your application remains a draft.',
        data: {
          document: publicDocument(documents[0]),
        },
      });
    } catch (error) {
      if (connection && transactionStarted) {
        try {
          await connection.rollback();
        } catch (rollbackError) {
          console.error('Document rollback failed:', rollbackError);
        }
      }

      if (fileWritten) {
        try {
          await fs.unlink(storedPath);
        } catch (cleanupError) {
          console.error('Document file cleanup failed:', cleanupError);
        }
      }

      if ([400, 404, 409].includes(error.status)) {
        return res.status(error.status).json({
          status: 'error',
          message: error.message,
        });
      }

      console.error('Upload tutor document failed:', error);

      return res.status(500).json({
        status: 'error',
        message: 'Unable to upload the qualification document.',
      });
    } finally {
      if (connection) connection.release();
    }
  }
);

module.exports = router;