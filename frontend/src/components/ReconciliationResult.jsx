import React, { useState, useEffect } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { apiUrl } from '../lib/api';

export default function ReconciliationResult({ ledgerData, statementData, ledgerFileName, statementFileName, onBack }) {
  const { getToken } = useAuth();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (ledgerData && statementData) {
      compareFiles();
    }
  }, [ledgerData, statementData]);

  const compareFiles = async () => {
    try {
      setLoading(true);
      const token = await getToken();

      const response = await fetch(apiUrl('/api/reconcile/compare'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          ledgerData,
          statementData,
          ledgerFileName,
          statementFileName,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="max-w-4xl mx-auto my-8 p-8 bg-white rounded-xl shadow-lg text-center text-slate-500">Comparing files...</div>;
  if (error) return <div className="max-w-4xl mx-auto my-8 p-8 bg-red-50 rounded-xl shadow-lg border border-red-200 text-red-700">Error: {error}</div>;
  if (!result) return <div className="max-w-4xl mx-auto my-8 p-8 bg-white rounded-xl shadow-lg text-center text-slate-500">No results</div>;

  return (
    <div className="max-w-4xl mx-auto my-8 p-8 bg-white rounded-xl shadow-lg border border-slate-200">
      <h2 className="text-2xl font-bold text-slate-800 mb-4">Reconciliation Results</h2>

      <div className="flex justify-center items-center gap-3 mb-6 pb-4 border-b-2 border-slate-200 text-sm text-slate-500 flex-wrap">
        <span className="px-3 py-2 bg-slate-100 rounded-md max-w-xs truncate">{ledgerFileName}</span>
        <span className="font-semibold text-slate-400 bg-transparent">vs</span>
        <span className="px-3 py-2 bg-slate-100 rounded-md max-w-xs truncate">{statementFileName}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 my-8">
        <div className="p-6 rounded-xl text-center text-white bg-emerald-600">
          <div className="text-4xl font-bold">{result.matched}</div>
          <p className="mt-2 text-sm opacity-90">Records Matched</p>
        </div>
        <div className="p-6 rounded-xl text-center text-white bg-red-500">
          <div className="text-4xl font-bold">{result.unmatched}</div>
          <p className="mt-2 text-sm opacity-90">Records Unmatched</p>
        </div>
        <div className="p-6 rounded-xl text-center text-white bg-blue-600">
          <div className="text-4xl font-bold">{result.matchRate}%</div>
          <p className="mt-2 text-sm opacity-90">Match Rate</p>
        </div>
      </div>

      {result.matchedRecords?.length > 0 && (
        <div className="mt-8">
          <h3 className="text-lg font-semibold text-slate-700 mb-3">&#10003; Matched Records ({result.matched})</h3>

          {/* Desktop table */}
          <div className="hidden sm:block overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-slate-100">
                <tr>
                  <th className="p-3 text-left font-semibold text-slate-700">Date</th>
                  <th className="p-3 text-left font-semibold text-slate-700">Description</th>
                  <th className="p-3 text-left font-semibold text-slate-700">Amount</th>
                  <th className="p-3 text-left font-semibold text-slate-700">Balance</th>
                </tr>
              </thead>
              <tbody>
                {result.matchedRecords.map((record, idx) => (
                  <tr key={idx} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="p-3 text-slate-600">{record.ledger.date}</td>
                    <td className="p-3 text-slate-600">{record.ledger.description}</td>
                    <td className="p-3 text-slate-600">{record.ledger.deposit || record.ledger.withdrawal}</td>
                    <td className="p-3 text-slate-600">{record.ledger.balance}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="sm:hidden space-y-2">
            {result.matchedRecords.map((record, idx) => (
              <div key={idx} className="border border-slate-200 rounded-lg p-3 bg-white shadow-sm">
                <div className="flex justify-between items-start mb-1">
                  <span className="text-xs font-medium text-slate-700">{record.ledger.date}</span>
                  <span className="text-xs text-emerald-600 font-semibold">Matched</span>
                </div>
                <p className="text-sm text-slate-600 truncate">{record.ledger.description}</p>
                <div className="flex justify-between mt-1 text-sm">
                  <span className="text-slate-500">Amount:</span>
                  <span className="font-medium text-slate-700">{record.ledger.deposit || record.ledger.withdrawal}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Balance:</span>
                  <span className="text-slate-700">{record.ledger.balance}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {result.unmatchedRecords?.length > 0 && (
        <div className="mt-8">
          <h3 className="text-lg font-semibold text-slate-700 mb-3">&#10007; Unmatched Records ({result.unmatched})</h3>

          {/* Desktop table */}
          <div className="hidden sm:block overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-slate-100">
                <tr>
                  <th className="p-3 text-left font-semibold text-slate-700">Source</th>
                  <th className="p-3 text-left font-semibold text-slate-700">Date</th>
                  <th className="p-3 text-left font-semibold text-slate-700">Description</th>
                  <th className="p-3 text-left font-semibold text-slate-700">Amount</th>
                </tr>
              </thead>
              <tbody>
                {result.unmatchedRecords.map((record, idx) => (
                  <tr key={idx} className={`border-b border-slate-100 hover:bg-slate-50 ${record.type === 'ledger_only' ? 'bg-amber-50' : 'bg-red-50'}`}>
                    <td className="p-3 text-slate-600">{record.type === 'ledger_only' ? 'Ledger Only' : 'Statement Only'}</td>
                    <td className="p-3 text-slate-600">{record.record.date}</td>
                    <td className="p-3 text-slate-600">{record.record.description}</td>
                    <td className="p-3 text-slate-600">{record.record.deposit || record.record.withdrawal}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="sm:hidden space-y-2">
            {result.unmatchedRecords.map((record, idx) => (
              <div key={idx} className={`border rounded-lg p-3 shadow-sm ${record.type === 'ledger_only' ? 'border-amber-200 bg-amber-50' : 'border-red-200 bg-red-50'}`}>
                <div className="flex justify-between items-start mb-1">
                  <span className="text-xs font-medium text-slate-700">{record.record.date}</span>
                  <span className={`text-xs font-semibold ${record.type === 'ledger_only' ? 'text-amber-700' : 'text-red-600'}`}>
                    {record.type === 'ledger_only' ? 'Ledger Only' : 'Statement Only'}
                  </span>
                </div>
                <p className="text-sm text-slate-600 truncate">{record.record.description}</p>
                <div className="flex justify-between mt-1 text-sm">
                  <span className="text-slate-500">Amount:</span>
                  <span className="font-medium text-slate-700">{record.record.deposit || record.record.withdrawal}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <button onClick={onBack} className="mt-8 px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors">
        Back to Upload
      </button>
    </div>
  );
}
