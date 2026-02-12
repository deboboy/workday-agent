import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import pool from '../database/connection.js';

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = process.env.UPLOAD_DIR || './uploads';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = uuidv4();
    const ext = path.extname(file.originalname);
    cb(null, `${uniqueSuffix}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only images, PDFs, and Word documents are allowed.'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024 // 10MB default
  }
});

router.post('/upload', upload.single('document'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded'
      });
    }

    const { employeeId, documentType, description } = req.body;

    if (!employeeId || !documentType) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({
        success: false,
        error: 'Employee ID and document type are required'
      });
    }

    const query = `
      INSERT INTO documents (
        employee_id, document_type, file_name, file_path, 
        file_size, mime_type, description
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;

    const values = [
      employeeId,
      documentType,
      req.file.originalname,
      req.file.path,
      req.file.size,
      req.file.mimetype,
      description || null
    ];

    const result = await pool.query(query, values);
    const document = result.rows[0];

    res.status(201).json({
      success: true,
      data: document,
      message: 'Document uploaded successfully'
    });

  } catch (error) {
    if (req.file) {
      fs.unlinkSync(req.file.path);
    }
    console.error('Document upload error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to upload document',
      details: error.message
    });
  }
});

router.get('/employee/:employeeId', async (req, res) => {
  try {
    const { employeeId } = req.params;

    const query = `
      SELECT * FROM documents 
      WHERE employee_id = $1 
      ORDER BY upload_date DESC
    `;

    const result = await pool.query(query, [employeeId]);

    res.json({
      success: true,
      data: result.rows
    });

  } catch (error) {
    console.error('Fetch documents error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch documents',
      details: error.message
    });
  }
});

router.get('/:documentId/download', async (req, res) => {
  try {
    const { documentId } = req.params;

    const query = 'SELECT * FROM documents WHERE id = $1';
    const result = await pool.query(query, [documentId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Document not found'
      });
    }

    const document = result.rows[0];

    if (!fs.existsSync(document.file_path)) {
      return res.status(404).json({
        success: false,
        error: 'File not found on server'
      });
    }

    res.download(document.file_path, document.file_name);

  } catch (error) {
    console.error('Document download error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to download document',
      details: error.message
    });
  }
});

router.put('/:documentId/verify', async (req, res) => {
  try {
    const { documentId } = req.params;
    const { status, verifiedBy, verificationNotes } = req.body;

    if (!['verified', 'rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Status must be verified or rejected'
      });
    }

    const query = `
      UPDATE documents 
      SET status = $1, verified_by = $2, verification_notes = $3
      WHERE id = $4
      RETURNING *
    `;

    const values = [status, verifiedBy, verificationNotes, documentId];
    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Document not found'
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: `Document ${status} successfully`
    });

  } catch (error) {
    console.error('Document verification error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to verify document',
      details: error.message
    });
  }
});

router.delete('/:documentId', async (req, res) => {
  try {
    const { documentId } = req.params;

    const query = 'SELECT * FROM documents WHERE id = $1';
    const result = await pool.query(query, [documentId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Document not found'
      });
    }

    const document = result.rows[0];

    await pool.query('DELETE FROM documents WHERE id = $1', [documentId]);

    if (fs.existsSync(document.file_path)) {
      fs.unlinkSync(document.file_path);
    }

    res.json({
      success: true,
      message: 'Document deleted successfully'
    });

  } catch (error) {
    console.error('Document deletion error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete document',
      details: error.message
    });
  }
});

export default router;