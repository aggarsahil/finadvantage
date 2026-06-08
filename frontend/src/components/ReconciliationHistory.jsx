import React, { useState, useEffect } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { apiUrl } from '../lib/api';

export default function ReconciliationHistory() {
  const { getToken, isSignedIn } = useAuth();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isSignedIn) return;
    fetchHistory();
  }, [isSignedIn, getToken]);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const token = await getToken();

      const response = await fetch(apiUrl('/api/reconcile/history'), {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (!response.ok) throw new Error('Failed to fetch history');

      const data = await response.json();
      setHistory(data.data || []);
    } catch (err) {
      console.error('Error fetching history:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getResultBadge = (result) => {
    const matchRate = parseFloat(result.matchRate);
    if (matchRate === 100) return 'Perfect Match';
    if (matchRate >= 95) return '95%+ Match';
    return matchRate + '%';
  };

  if (loading) return <div className="max-w-3xl mx-auto my-8 p-6 bg-white rounded-xl shadow-lg text-center text-slate-500">Loading history...</div>;
  if (error) return <div className="max-w-3xl mx-auto my-8 p-6 bg-red-50 rounded-xl shadow-lg border border-red-200 text-red-700">Error: {error}</div>;
  if (history.length === 0) {
    return <div className="max-w-3xl mx-auto my-8 p-6 bg-white rounded-xl shadow-lg text-center text-slate-500">No reconciliations yet</div>;
  }

  return (
    <div className="max-w-3xl mx-auto my-8 p-6 bg-white rounded-xl shadow-lg border border-slate-200">
      <h3 className="text-xl font-semibold text-slate-800 mb-4">Your Past Comparisons</h3>
      <div className="overflow-x-auto border border-slate-200 rounded-lg">
        <table className="w-full border-collapse text-sm">
          <thead className="bg-slate-100 border-b-2 border-slate-200">
            <tr>
              <th className="p-3 text-left font-semibold text-slate-700 whitespace-nowrap">Date</th>
              <th className="p-3 text-left font-semibold text-slate-700">Ledger File</th>
              <th className="p-3 text-left font-semibold text-slate-700">Statement File</th>
              <th className="p-3 text-center font-semibold text-slate-700">Matched</th>
              <th className="p-3 text-center font-semibold text-slate-700">Unmatched</th>
              <th className="p-3 text-center font-semibold text-slate-700">Result</th>
            </tr>
          </thead>
          <tbody>
            {history.map((rec) => (
              <tr key={rec.id} className="border-b border-slate-100 hover:bg-slate-50">
                <td className="p-3 text-slate-600 whitespace-nowrap">{formatDate(rec.created_at)}</td>
                <td className="p-3 text-slate-600">{rec.ledger_file_name}</td>
                <td className="p-3 text-slate-600">{rec.statement_file_name}</td>
                <td className="p-3 text-center text-slate-600 font-medium">{rec.result.matched}</td>
                <td className="p-3 text-center text-slate-600 font-medium">{rec.result.unmatched}</td>
                <td className="p-3 text-center font-semibold">{getResultBadge(rec.result)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
