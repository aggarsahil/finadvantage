import React, { useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import ReconciliationHistory from './ReconciliationHistory';
import { apiUrl } from '../lib/api';

export default function FileUpload({ onUploadComplete }) {
  const { getToken } = useAuth();
  const [ledgerFile, setLedgerFile] = useState(null);
  const [statementFile, setStatementFile] = useState(null);
  const [ledgerData, setLedgerData] = useState(null);
  const [statementData, setStatementData] = useState(null);
  const [ledgerLoading, setLedgerLoading] = useState(false);
  const [statementLoading, setStatementLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleFileSelect = (e, type) => {
    const file = e.target.files[0];
    if (file) {
      if (['.csv', '.xlsx', '.xls', '.pdf'].some(ext => file.name.endsWith(ext))) {
        if (type === 'ledger') setLedgerFile(file);
        else setStatementFile(file);
        setError(null);
      } else {
        setError('Only CSV, Excel, and PDF files are allowed');
      }
    }
  };

  const uploadFile = async (file, type) => {
    if (!file) return;

    const loading = type === 'ledger' ? setLedgerLoading : setStatementLoading;
    loading(true);

    try {
      const token = await getToken();
      const formData = new FormData();
      formData.append('file', file);

      const endpoint = type === 'ledger' ? '/api/upload/bank-ledger' : '/api/upload/bank-statement';
      const response = await fetch(apiUrl(endpoint), {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      if (type === 'ledger') {
        setLedgerData(data.data);
      } else {
        setStatementData(data.data);
      }

      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      loading(false);
    }
  };

  const handleCompare = () => {
    if (ledgerData && statementData && ledgerFile && statementFile) {
      onUploadComplete({
        ledgerData,
        statementData,
        ledgerFileName: ledgerFile.name,
        statementFileName: statementFile.name,
      });
    }
  };

  const uploadSection = (label, type, file, data, loading, setter) => (
    <div className="mb-6">
      <h3 className="text-lg font-semibold text-slate-700 mb-3">{label}</h3>
      <input
        type="file"
        accept=".csv,.xlsx,.xls,.pdf"
        onChange={(e) => handleFileSelect(e, type)}
        className="block w-full mb-2 p-2 border border-slate-300 rounded-md text-sm file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
      />
      <button
        onClick={() => uploadFile(file, type)}
        disabled={!file || loading}
        className="px-5 py-2 rounded-md text-sm font-medium transition-colors disabled:bg-slate-300 disabled:cursor-not-allowed disabled:text-slate-500 bg-blue-600 text-white hover:bg-blue-700"
      >
        {loading ? 'Uploading...' : `Upload ${label}`}
      </button>
      {data && <p className="mt-2 text-sm text-emerald-600 font-semibold">&#10003; {label} uploaded ({data.length} records)</p>}
      {file && !data && <p className="mt-1 text-xs text-slate-500">File: {file.name}</p>}
    </div>
  );

  return (
    <>
      <div className="max-w-xl mx-auto my-8 p-8 bg-white rounded-xl shadow-lg border border-slate-200">
        <h2 className="text-2xl font-bold text-slate-800 mb-6">Upload Bank Files</h2>

        {uploadSection('Bank Ledger', 'ledger', ledgerFile, ledgerData, ledgerLoading, setLedgerFile)}
        {uploadSection('Bank Statement', 'statement', statementFile, statementData, statementLoading, setStatementFile)}

        {error && (
          <p className="text-red-700 mt-3 p-3 bg-red-50 rounded-md border-l-4 border-red-500 text-sm">{error}</p>
        )}

        <button
          onClick={handleCompare}
          disabled={!ledgerData || !statementData}
          className="w-full mt-4 px-6 py-3 rounded-lg text-base font-semibold transition-colors disabled:bg-slate-300 disabled:cursor-not-allowed disabled:text-slate-500 bg-indigo-600 text-white hover:bg-indigo-700"
        >
          Compare Files
        </button>
      </div>

      <ReconciliationHistory />
    </>
  );
}
