export function compareRecords(ledgerData, statementData) {
  const matched = [];
  const unmatched = [];

  const normalizeKey = (obj) => {
    const keys = Object.keys(obj);

    const get = (...variants) => {
      // 1. Try exact match
      for (const key of variants) {
        if (obj[key] !== undefined && obj[key] !== null && obj[key] !== '') return obj[key];
      }

      // 2. Try lowercase exact match
      const lowerMap = {};
      for (const key of keys) {
        lowerMap[key.toLowerCase().trim()] = key;
      }
      for (const variant of variants) {
        const match = lowerMap[variant.toLowerCase().trim()];
        if (match && obj[match] !== undefined && obj[match] !== null && obj[match] !== '') return obj[match];
      }

      // 3. Try prefix/substring match — handles "Amount (in Rs.)", "Debit Amount", etc.
      const normalizedVariants = variants.map(v => v.toLowerCase().replace(/[^a-z0-9]/g, ''));
      for (const key of keys) {
        const normalizedKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');
        for (const nv of normalizedVariants) {
          if (normalizedKey.startsWith(nv) || normalizedKey.includes(nv) || nv.startsWith(normalizedKey)) {
            return obj[key];
          }
        }
      }

      return undefined;
    };

    const date = get('date', 'Date', 'DATE', 'transaction_date', 'Transaction Date', 'txn_date',
      'Txn Date', 'value_date', 'Value Date', 'posting_date', 'Posting Date', 'ValueDate',
      'TransactionDate', 'TxnDate', 'PostingDate');

    const description = get('description', 'Description', 'DESCRIPTION', 'memo', 'Memo',
      'particulars', 'Particulars', 'narration', 'Narration', 'NARRATION', 'remarks', 'Remarks',
      'details', 'Details', 'transaction_details', 'Transaction Details', 'reference', 'Reference',
      'notes', 'Notes', 'cheque_no', 'Cheque No', 'chq_no', 'Chq No', 'ref_no', 'Ref No',
      'particular', 'Particular');

    const balance = parseFloat(get('balance', 'Balance', 'BALANCE', 'current_balance',
      'Current Balance', 'closing_balance', 'Closing Balance', 'available_balance',
      'Available Balance', 'ledger_balance', 'Ledger Balance') || 0);

    const withdrawalRaw = get('withdrawal', 'Withdrawal', 'WITHDRAWAL', 'withdrawals', 'Withdrawals',
      'debit', 'Debit', 'DEBIT', 'debits', 'Debits', 'dr', 'Dr', 'DR',
      'debit_amount', 'Debit Amount', 'issue', 'Issue', 'payment', 'Payment',
      'Debit (Dr)', 'Dr (Debit)', 'Debit/DR');

    const depositRaw = get('deposit', 'Deposit', 'DEPOSIT', 'deposits', 'Deposits',
      'credit', 'Credit', 'CREDIT', 'credits', 'Credits', 'cr', 'Cr', 'CR',
      'credit_amount', 'Credit Amount', 'receipt', 'Receipt', 'deposit_amount', 'Deposit Amount',
      'Credit (Cr)', 'Cr (Credit)', 'Credit/CR');

    const amountRaw = get('amount', 'Amount', 'AMOUNT', 'transaction_value', 'Transaction Value',
      'txn_amount', 'Txn Amount', 'Transaction Amount', 'TransactionAmount',
      'Amount (in Rs.)', 'Amount (INR)', 'Amount (USD)', 'Amount ($)');

    function parseAmount(val) {
      if (val === undefined || val === null || val === '') return NaN;
      if (typeof val === 'number') return val;
      const str = String(val).replace(/,/g, '').trim();
      if (/^\(.*\)$/.test(str)) {
        return -parseFloat(str.replace(/[()]/g, ''));
      }
      return parseFloat(str);
    }

    let withdrawal = parseAmount(withdrawalRaw);
    let deposit = parseAmount(depositRaw);

    if ((isNaN(withdrawal) || withdrawal === 0) && (isNaN(deposit) || deposit === 0) && !isNaN(parseAmount(amountRaw))) {
      const amount = parseAmount(amountRaw);
      if (amount < 0) {
        withdrawal = Math.abs(amount);
        deposit = 0;
      } else {
        deposit = amount;
        withdrawal = 0;
      }
    }

    return {
      date: date || '',
      description: description || '',
      balance: isNaN(balance) ? 0 : balance,
      withdrawal: isNaN(withdrawal) ? 0 : withdrawal,
      deposit: isNaN(deposit) ? 0 : deposit,
    };
  };

  const ledgerNormalized = ledgerData.map((item, idx) => ({
    ...normalizeKey(item),
    sourceIndex: idx,
    source: 'ledger',
  }));

  const statementNormalized = statementData.map((item, idx) => ({
    ...normalizeKey(item),
    sourceIndex: idx,
    source: 'statement',
  }));

  const usedIndices = new Set();

  for (const ledgerRecord of ledgerNormalized) {
    let found = false;

    for (let i = 0; i < statementNormalized.length; i++) {
      if (usedIndices.has(i)) continue;

      const statementRecord = statementNormalized[i];
      const diffs = findDifferences(ledgerRecord, statementRecord);

      if (diffs.length === 0) {
        matched.push({
          ledger: ledgerRecord,
          statement: statementRecord,
        });
        usedIndices.add(i);
        found = true;
        break;
      }
    }

    if (!found) {
      unmatched.push({
        type: 'ledger_only',
        record: ledgerRecord,
      });
    }
  }

  for (let i = 0; i < statementNormalized.length; i++) {
    if (!usedIndices.has(i)) {
      unmatched.push({
        type: 'statement_only',
        record: statementNormalized[i],
      });
    }
  }

  return {
    matched: matched.length,
    unmatched: unmatched.length,
    matchRate: ledgerNormalized.length > 0
      ? ((matched.length / ledgerNormalized.length) * 100).toFixed(2)
      : 0,
    matchedRecords: matched,
    unmatchedRecords: unmatched,
  };
}

function findDifferences(ledger, statement) {
  const diffs = [];

  const keys = ['date', 'description', 'balance', 'withdrawal', 'deposit'];
  for (const key of keys) {
    if (String(ledger[key]).trim() !== String(statement[key]).trim()) {
      diffs.push({
        field: key,
        ledger: ledger[key],
        statement: statement[key],
      });
    }
  }

  return diffs;
}
