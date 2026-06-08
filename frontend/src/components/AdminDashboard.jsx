import React, { useState, useEffect } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { apiUrl } from '../lib/api';

export default function AdminDashboard() {
  const { getToken, isSignedIn } = useAuth();
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedUserHistory, setSelectedUserHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isSignedIn) return;
    fetchUsers();
  }, [isSignedIn, getToken]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const token = await getToken();

      const response = await fetch(apiUrl('/api/admin/users'), {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (!response.ok) throw new Error('Failed to fetch users');

      const data = await response.json();
      setUsers(data.data || []);
      setError(null);
    } catch (err) {
      console.error('Error fetching users:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserHistory = async (userId) => {
    try {
      const token = await getToken();

      const response = await fetch(
        apiUrl(`/api/admin/users/${userId}/history`),
        {
          headers: { 'Authorization': `Bearer ${token}` },
        }
      );

      if (!response.ok) throw new Error('Failed to fetch user history');

      const data = await response.json();
      setSelectedUserHistory(data.reconciliations || []);
    } catch (err) {
      console.error('Error fetching user history:', err);
      setError(err.message);
    }
  };

  const handleSelectUser = (user) => {
    setSelectedUser(user);
    fetchUserHistory(user.id);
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
    if (matchRate === 100) return '✓';
    if (matchRate >= 95) return '✓';
    if (matchRate >= 80) return '⚠';
    return '✗';
  };

  if (loading) return <div className="text-center text-slate-500 py-12">Loading...</div>;

  return (
    <div className="py-8">
      <h1 className="text-3xl font-bold text-slate-800 mb-8">Admin Dashboard</h1>

      {error && <p className="mb-4 p-3 bg-red-50 text-red-700 rounded-md border-l-4 border-red-500 text-sm">{error}</p>}

      <div className="grid grid-cols-1 lg:grid-cols-[350px_1fr] gap-8 min-h-[600px]">
        {/* Users List */}
        <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">All Users ({users.length})</h2>
          <div className="flex flex-col gap-3 max-h-[600px] overflow-y-auto">
            {users.map((user) => (
              <div
                key={user.id}
                onClick={() => handleSelectUser(user)}
                className={`p-4 rounded-lg border-2 cursor-pointer transition-all bg-slate-50 hover:border-blue-400 hover:bg-blue-50 ${selectedUser?.id === user.id ? 'border-blue-500 bg-blue-50 shadow-md shadow-blue-200' : 'border-slate-200'}`}
              >
                <div className="font-semibold text-slate-800 mb-1">{user.name || 'Unknown'}</div>
                <div className="text-sm text-slate-500 mb-2">{user.email}</div>
                <div className="flex justify-between items-center text-xs">
                  <span className={`px-2 py-0.5 rounded font-semibold uppercase ${user.role === 'admin' ? 'bg-amber-100 text-amber-800' : 'bg-cyan-100 text-cyan-800'}`}>{user.role}</span>
                  <span className="text-slate-400">{user.reconciliationCount} comparisons</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* User History */}
        <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-6">
          {selectedUser ? (
            <>
              <h2 className="text-lg font-semibold text-slate-800 mb-4">{selectedUser.name}'s Reconciliations</h2>
              <div className="flex justify-between items-center pb-4 mb-4 border-b-2 border-slate-200 text-sm">
                <span className="text-slate-500">{selectedUser.email}</span>
                <span className={`px-2 py-0.5 rounded font-semibold uppercase text-xs ${selectedUser.role === 'admin' ? 'bg-amber-100 text-amber-800' : 'bg-cyan-100 text-cyan-800'}`}>{selectedUser.role}</span>
              </div>

              {selectedUserHistory.length > 0 ? (
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full border-collapse text-sm">
                    <thead className="bg-slate-100 border-b-2 border-slate-200">
                      <tr>
                        <th className="p-3 text-left font-semibold text-slate-700">Date</th>
                        <th className="p-3 text-left font-semibold text-slate-700">Ledger</th>
                        <th className="p-3 text-left font-semibold text-slate-700">Statement</th>
                        <th className="p-3 text-center font-semibold text-slate-700">Matched</th>
                        <th className="p-3 text-center font-semibold text-slate-700">Unmatched</th>
                        <th className="p-3 text-center font-semibold text-slate-700">Match%</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedUserHistory.map((rec) => (
                        <tr key={rec.id} className="border-b border-slate-100 hover:bg-slate-50">
                          <td className="p-3 text-slate-600">{formatDate(rec.created_at)}</td>
                          <td className="p-3 text-slate-600 text-xs max-w-[150px] truncate">{rec.ledger_file_name}</td>
                          <td className="p-3 text-slate-600 text-xs max-w-[150px] truncate">{rec.statement_file_name}</td>
                          <td className="p-3 text-center text-slate-600 font-medium">{rec.result.matched}</td>
                          <td className="p-3 text-center text-slate-600 font-medium">{rec.result.unmatched}</td>
                          <td className="p-3 text-center font-semibold">{getResultBadge(rec.result)} {rec.result.matchRate}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-center text-slate-400 py-8">No reconciliations yet</p>
              )}
            </>
          ) : (
            <div className="flex items-center justify-center h-full text-slate-400 text-center">
              <p>Select a user to view their reconciliation history</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
