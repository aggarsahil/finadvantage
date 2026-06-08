export function compareRecords(ledgerData, statementData) {
  const matched = [];
  const unmatched = [];
  const differences = [];

  // Normalize key field names
  const normalizeKey = (obj) => ({
    date: obj.date || obj.Date || obj.DATE || obj.transaction_date,
    description: obj.description || obj.Description || obj.DESCRIPTION || obj.memo,
    balance: parseFloat(obj.balance || obj.Balance || obj.BALANCE || obj.current_balance || 0),
    withdrawal: parseFloat(obj.withdrawal || obj.Withdrawal || obj.WITHDRAWAL || obj.debit || 0),
    deposit: parseFloat(obj.deposit || obj.Deposit || obj.DEPOSIT || obj.credit || 0),
  });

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

  // Match records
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

  // Find unmatched statement records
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
