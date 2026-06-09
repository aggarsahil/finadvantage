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

  const tableRecords = parsePDFTable(text);
  if (tableRecords.length > 0) return tableRecords;

  return parsePDFLines(text);
}

const HEADER_KEYWORDS = [
  'date', 'description', 'amount', 'debit', 'credit', 'balance',
  'deposit', 'withdrawal', 'transaction', 'particulars', 'value',
  'chq', 'ref', 'narration', 'remarks', 'details', 'cheque',
  'dr', 'cr', 'payment', 'receipt', 'closing', 'opening',
];

function parsePDFTable(text) {
  const lines = text.split('\n').map(l => l.trimEnd()).filter(l => l.trim().length > 0);
  if (lines.length < 3) return [];

  // Find the most likely header row (first line with 2+ keyword matches or containing common headers)
  let headerIdx = -1;
  let headerColumns = [];

  for (let i = 0; i < Math.min(lines.length, 15); i++) {
    const lower = lines[i].toLowerCase();
    const matches = HEADER_KEYWORDS.filter(k => {
      // Match whole words for short keywords like dr/cr to avoid false matches
      if (k.length <= 3) {
        return new RegExp(`\\b${k}\\b`).test(lower);
      }
      return lower.includes(k);
    });

    if (matches.length >= 2 || /^\s*(date|txn|transaction|particulars|description)/i.test(lines[i])) {
      headerIdx = i;
      headerColumns = lines[i].split(/\s{2,}/).map(s => s.trim()).filter(Boolean);
      break;
    }
  }

  if (headerIdx === -1 || headerColumns.length < 2) return [];

  const colCount = headerColumns.length;
  const records = [];

  for (let i = headerIdx + 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.length < 5) continue;

    // Skip lines that look like summary/total rows
    if (/^(total|sub.?total|balance|closing|opening|grand\s*total)/i.test(line)) continue;

    // Split by 2+ spaces
    const parts = line.split(/\s{2,}/).map(s => s.trim()).filter(Boolean);

    // If split doesn't match column count, try splitting differently
    // Some PDFs have inconsistent spacing - try to extract what we can
    if (parts.length < 2) continue;

    const row = {};
    for (let c = 0; c < Math.min(parts.length, colCount); c++) {
      const colName = headerColumns[c].toLowerCase().replace(/[^a-z0-9_\/\s]/g, '').trim();
      row[colName] = parts[c];
    }

    const record = mapRowToRecord(row);
    if (record.date || record.amount !== 0) {
      records.push(record);
    }
  }

  return records;
}

function mapRowToRecord(row) {
  const record = { date: '', description: '', amount: 0, deposit: 0, withdrawal: 0, balance: 0 };

  for (const [key, val] of Object.entries(row)) {
    const lower = key.toLowerCase().replace(/[^a-z]/g, '');

    if (/date|txn|posting|value/.test(lower) && /^[\d\/\-\.]+$/.test(val.replace(/\s/g, ''))) {
      record.date = val.trim();
    }
    else if (/desc|particulars|narration|remark|detail|memo|ref|cheque|chq|notes/i.test(lower)) {
      record.description = val.trim();
    }
    else if (/closing|ledger|current|available/.test(lower) && /balance/.test(lower)) {
      record.balance = parseAmount(val);
    }
    else if (/^balance$/.test(lower)) {
      record.balance = parseAmount(val);
    }
    else if (/debit|dr|withdrawal|withdrawals|issue|payment/.test(lower)) {
      record.withdrawal = parseAmount(val);
    }
    else if (/credit|cr|deposit|deposits|receipt/.test(lower)) {
      record.deposit = parseAmount(val);
    }
    else if (/^amount/.test(lower) && !record.deposit && !record.withdrawal) {
      record.amount = parseAmount(val);
    }
  }

  // If only amount is set and no separate deposit/withdrawal, use sign detection
  if (record.amount !== 0 && record.deposit === 0 && record.withdrawal === 0) {
    if (record.amount < 0) {
      record.withdrawal = Math.abs(record.amount);
    } else {
      record.deposit = record.amount;
    }
  }

  return record;
}

function parseAmount(val) {
  if (val === undefined || val === null || val === '') return 0;
  if (typeof val === 'number') return val;
  const str = String(val).replace(/,/g, '').trim();
  if (/^\(.*\)$/.test(str)) {
    return -parseFloat(str.replace(/[()]/g, ''));
  }
  const num = parseFloat(str);
  return isNaN(num) ? 0 : num;
}

// Fallback: line-by-line parsing for non-tabular PDFs
function parsePDFLines(text) {
  const records = [];
  const lines = text.split('\n').filter(line => line.trim());

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.length < 10) continue;

    const datePattern = /(\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4})/;
    const amountPattern = /(\d{1,3}(?:[,\.]\d{3})*(?:\.\d{2})?)/g;

    const dateMatch = trimmed.match(datePattern);
    if (dateMatch) {
      const amounts = [];
      let match;
      while ((match = amountPattern.exec(trimmed)) !== null) {
        amounts.push(match[1]);
      }

      const description = trimmed
        .replace(datePattern, '')
        .replace(/\d{1,3}(?:[,\.]\d{3})*(?:\.\d{2})?/g, '')
        .replace(/\s+/g, ' ')
        .trim();

      records.push({
        date: dateMatch[1],
        description: description.substring(0, 150),
        amount: amounts[0] ? parseFloat(amounts[0].replace(/,/g, '')) : 0,
        withdrawal: 0,
        deposit: 0,
        balance: 0,
      });
    }
  }

  return records;
}
