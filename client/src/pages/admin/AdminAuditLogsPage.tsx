import React, { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService.js';

export const AdminAuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = () => {
    setLoading(true);
    adminService
      .getAuditLogs(1, 30)
      .then((data) => {
        setLogs(data.logs || []);
        setTotal(data.total || 0);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadLogs();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Append-Only Admin Audit Trail</h2>
          <p className="text-xs text-slate-500 mt-1">
            Immutable audit record of every administrative and moderation action (§10.3, D3).
          </p>
        </div>
        <span className="text-xs bg-white text-slate-700 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold shadow-sm">
          {total} Total Audited Actions
        </span>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Logs Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Loading audit trail...</div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center text-slate-500">No audit records found yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Admin Actor</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Target Type</th>
                  <th className="py-3 px-4">Target ID</th>
                  <th className="py-3 px-4">Reason / Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap font-mono text-[11px]">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{log.admin?.fullName}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{log.admin?.email}</div>
                    </td>
                    <td className="py-3 px-4 font-mono font-medium text-[#C81E3D]">
                      {log.action}
                    </td>
                    <td className="py-3 px-4 text-slate-700 capitalize">{log.targetType}</td>
                    <td className="py-3 px-4 font-mono text-slate-500 text-[11px]">
                      {log.targetId ? log.targetId.substring(0, 12) + '...' : 'N/A'}
                    </td>
                    <td className="py-3 px-4 text-slate-700 max-w-xs truncate">
                      {log.reason || JSON.stringify(log.details) || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
