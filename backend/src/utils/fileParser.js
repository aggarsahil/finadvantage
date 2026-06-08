import fs from 'fs';
import { parse } from 'csv-parse/sync';
import XLSX from 'xlsx';
import {PDFParse}  from 'pdf-parse';

export async function parseCSV(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const records = parse(content, {
    columns: true,
    skip_empty_lines: true,
  });
  return records;
}

export async function parseExcel(filePath) {
  const workbook = XLSX.readFile(filePath);
  const worksheet = workbook.Sheets[workbook.SheetNames[0]];
  const records = XLSX.utils.sheet_to_json(worksheet);
  return records;
}

export async function parsePDF(filePath) {
  const fileBuffer = fs.readFileSync(filePath);
  const parser = new PDFParse({ data: fileBuffer });
  const textResult = await parser.getText();
  const text = textResult.text;

  const records = [];
  const lines = text.split('\n').filter(line => line.trim());

  // Try to extract structured data from PDF text
  // This is a basic implementation - PDF parsing can vary by format
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    // Skip empty lines and common headers
    if (!line || line.match(/^(Date|Description|Amount|Balance|Debit|Credit|Transaction|Statement)/i)) {
      continue;
    }

    // Simple pattern matching for common bank statement formats
    const datePattern = /(\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4})/;
    const amountPattern = /(\d+(?:[,\.]\d{2})?)/g;

    const dateMatch = line.match(datePattern);
    if (dateMatch) {
      const amounts = line.match(amountPattern) || [];
      const description = line.replace(datePattern, '').replace(/\d+[,\.]\d{2}/g, '').trim();

      records.push({
        date: dateMatch[1],
        description: description.substring(0, 100),
        amount: amounts[0] ? parseFloat(amounts[0].replace(/[,]/g, '')) : 0,
        raw_line: line,
      });
    }
  }

  return records.length > 0 ? records : parsePDFAsTable(textResult);
}

// Alternative parser for table-based PDFs
function parsePDFAsTable(pdfData) {
  const text = pdfData.text;
  const records = [];
  const lines = text.split('\n');

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.length < 10) continue;

    // Create a record with the raw line
    records.push({
      content: trimmed,
      date: extractDate(trimmed),
      description: trimmed,
      raw_text: trimmed,
    });
  }

  return records;
}

function extractDate(text) {
  const patterns = [
    /\d{1,2}\/\d{1,2}\/\d{2,4}/,
    /\d{1,2}-\d{1,2}-\d{2,4}/,
    /\d{4}-\d{1,2}-\d{1,2}/,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return match[0];
  }
  return null;
}
