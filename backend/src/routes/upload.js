import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { parseCSV, parseExcel, parsePDF } from '../utils/fileParser.js';

const router = express.Router();

const uploadDir = process.env.UPLOAD_DIR || './uploads';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10485760 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (['.csv', '.xlsx', '.xls', '.pdf'].includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV, Excel, and PDF files are allowed'));
    }
  },
});

router.post('/bank-ledger', upload.single('file'), async (req, res) => {
  try {
    const filePath = req.file.path;
    const fileName = req.file.originalname;

    let data = [];
    const ext = path.extname(fileName).toLowerCase();

    if (ext === '.csv') {
      data = await parseCSV(filePath);
    } else if (['.xlsx', '.xls'].includes(ext)) {
      data = await parseExcel(filePath);
    } else if (ext === '.pdf') {
      data = await parsePDF(filePath);
    }

    // Clean up temporary file
    fs.unlink(filePath, (err) => {
      if (err) console.error('Error deleting temp file:', err);
    });

    // Return parsed data directly (no DB storage)
    res.json({
      success: true,
      fileName,
      records: data.length,
      data,
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/bank-statement', upload.single('file'), async (req, res) => {
  try {
    const filePath = req.file.path;
    const fileName = req.file.originalname;

    let data = [];
    const ext = path.extname(fileName).toLowerCase();

    if (ext === '.csv') {
      data = await parseCSV(filePath);
    } else if (['.xlsx', '.xls'].includes(ext)) {
      data = await parseExcel(filePath);
    } else if (ext === '.pdf') {
      data = await parsePDF(filePath);
    }

    // Clean up temporary file
    fs.unlink(filePath, (err) => {
      if (err) console.error('Error deleting temp file:', err);
    });

    // Return parsed data directly (no DB storage)
    res.json({
      success: true,
      fileName,
      records: data.length,
      data,
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
