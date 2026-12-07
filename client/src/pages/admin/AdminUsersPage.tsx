import React, { useCallback, useEffect, useState } from 'react';
import { adminService } from '../../services/adminService.js';
import { api } from '../../services/api.js';
import { ResponsiveTable } from '../../components/ui/ResponsiveTable.js';

export const AdminUsersPage: React.FC = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionModalOpen, setActionModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [actionType, setActionType] = useState<'hide' | 'suspend' | 'restore' | 'ban' | 'delete'>('hide');
  const [reason, setReason] = useState('');
  const [suspendDays, setSuspendDays] = useState(7);
  const [secondaryAdminId, setSecondaryAdminId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadUsers = useCallback(() => {
    setLoading(true);
    adminService
      .searchUsers(searchQuery, statusFilter, 1, 20)
      .then((data) => {
        setUsers(data.users || []);
        setTotal(data.total || 0);
      })
      .catch((err) => setFeedbackMsg({ type: 'error', text: err.message }))
      .finally(() => setLoading(false));
  }, [searchQuery, statusFilter]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadUsers();
  };

  const openActionModal = (user: any, type: 'hide' | 'suspend' | 'restore' | 'ban' | 'delete') => {
    setSelectedUser(user);
    setActionType(type);
    setReason('');
    setSecondaryAdminId('');
    setActionModalOpen(true);
  };

  const handleExecuteAction = async () => {
    if (!selectedUser || !reason.trim()) return;
    setSubmitting(true);
    try {
      if (actionType === 'hide') {
        await adminService.hideProfile(selectedUser.id, reason);
        setFeedbackMsg({ type: 'success', text: `Profile for ${selectedUser.fullName} hidden.` });
      } else if (actionType === 'suspend') {
        await adminService.suspendUser(selectedUser.id, suspendDays, reason);
        setFeedbackMsg({ type: 'success', text: `User ${selectedUser.fullName} suspended for ${suspendDays} days.` });
      } else if (actionType === 'restore') {
        await adminService.restoreUser(selectedUser.id, reason);
        setFeedbackMsg({ type: 'success', text: `User ${selectedUser.fullName} restored to active.` });
      } else if (actionType === 'ban') {
        if (!secondaryAdminId.trim()) {
          throw new Error('Secondary reviewer ID is required for permanent ban (§10.3)');
        }
        await adminService.banUser(selectedUser.id, secondaryAdminId.trim(), reason);
        setFeedbackMsg({ type: 'success', text: `User ${selectedUser.fullName} permanently banned.` });
      } else if (actionType === 'delete') {
        await api.delete(`/admin/users/${selectedUser.id}`, { data: { reason } });
        setFeedbackMsg({ type: 'success', text: `User ${selectedUser.fullName} deleted.` });
      }
      setActionModalOpen(false);
      loadUsers();
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">User Moderation & Enforcement</h2>
          <p className="text-xs text-slate-400 mt-1">
            Search applicant accounts, issue temporary suspensions, or execute co-signed permanent bans (§10.3).
          </p>
        </div>
        <span className="text-xs bg-slate-900 text-slate-300 px-3 py-1.5 rounded-lg border border-slate-800 font-semibold">
          {total} Total Matching Accounts
        </span>
      </div>

      {feedbackMsg && (
        <div
          className={`p-3 rounded-lg text-sm flex items-center justify-between ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-950 text-emerald-200 border border-emerald-800'
              : 'bg-rose-950 text-rose-200 border border-rose-800'
          }`}
        >
          <span>{feedbackMsg.text}</span>
          <button onClick={() => setFeedbackMsg(null)} className="text-xs opacity-75 hover:opacity-100">
            ✕
          </button>
        </div>
      )}

      {/* Search & Filter Bar */}
      <form onSubmit={handleSearchSubmit} className="flex flex-wrap gap-2">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by name, email, mobile or Matrimony ID..."
          className="flex-1 min-w-[240px] px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-rose-500"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-300 focus:outline-none focus:border-rose-500"
        >
          <option value="">All Account Statuses</option>
          <option value="active">Active</option>
          <option value="pending_verification">Pending Verification</option>
          <option value="suspended">Suspended</option>
          <option value="banned">Banned</option>
        </select>
        <button
          type="submit"
          className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold"
        >
          Search
        </button>
      </form>

      {/* Users Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
        {loading ? (
          <div className="p-8 text-center text-slate-400">Loading user accounts...</div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <span className="text-3xl block mb-2">👤</span>
            <p className="text-sm">No accounts found matching your query.</p>
          </div>
        ) : (
          <ResponsiveTable
            data={users}
            keyExtractor={(u) => u.id}
            emptyMessage="No accounts found matching your query."
            columns={[
              {
                key: 'applicant',
                header: 'Applicant',
                render: (u) => <span className="font-semibold text-slate-200">{u.fullName}</span>,
              },
              {
                key: 'matrimonyId',
                header: 'Matrimony ID',
                render: (u) => <span className="font-mono text-slate-400">{u.matrimonyId}</span>,
              },
              {
                key: 'contact',
                header: 'Contact',
                render: (u) => (
                  <div className="text-slate-300">
                    <div className="break-all">{u.email}</div>
                    <div className="text-[11px] text-slate-500">{u.mobile}</div>
                  </div>
                ),
              },
              {
                key: 'status',
                header: 'Status',
                render: (u) => (
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold uppercase ${
                      u.accountStatus === 'active'
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                        : u.accountStatus === 'suspended'
                        ? 'bg-amber-950 text-amber-300 border border-amber-800'
                        : u.accountStatus === 'banned'
                        ? 'bg-rose-950 text-rose-300 border border-rose-800'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {u.accountStatus}
                  </span>
                ),
              },
              {
                key: 'verification',
                header: 'Verification',
                render: (u) => <span className="text-slate-300">Level {u.verificationLevel}</span>,
              },
              {
                key: 'actions',
                header: 'Moderation Actions',
                hideOnMobile: true,
                render: (u) => (
                  <div className="flex justify-end gap-1.5">
                    <button
                      onClick={() => openActionModal(u, 'hide')}
                      className="min-h-[36px] px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded font-medium border border-slate-700"
                    >
                      Hide
                    </button>
                    {u.accountStatus === 'suspended' ? (
                      <button
                        onClick={() => openActionModal(u, 'restore')}
                        className="min-h-[36px] px-2.5 py-1 bg-emerald-800 hover:bg-emerald-700 text-emerald-100 rounded font-medium"
                      >
                        Restore
                      </button>
                    ) : (
                      <button
                        onClick={() => openActionModal(u, 'suspend')}
                        className="min-h-[36px] px-2.5 py-1 bg-amber-800 hover:bg-amber-700 text-amber-100 rounded font-medium"
                      >
                        Suspend
                      </button>
                    )}
                    <button
                      onClick={() => openActionModal(u, 'ban')}
                      className="min-h-[36px] px-2.5 py-1 bg-rose-900 hover:bg-rose-800 text-rose-100 rounded font-medium"
                    >
                      Ban
                    </button>
                    <button
                      onClick={() => openActionModal(u, 'delete')}
                      className="min-h-[36px] px-2.5 py-1 bg-slate-950 hover:bg-rose-950 text-rose-300 rounded font-medium border border-rose-900/60"
                    >
                      Delete
                    </button>
                  </div>
                ),
              },
            ]}
            renderMobileActions={(u) => (
              <>
                <button
                  onClick={() => openActionModal(u, 'hide')}
                  className="min-h-[44px] px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold border border-slate-700"
                >
                  Hide
                </button>
                {u.accountStatus === 'suspended' ? (
                  <button
                    onClick={() => openActionModal(u, 'restore')}
                    className="min-h-[44px] px-3 py-1.5 bg-emerald-800 text-emerald-100 rounded-lg text-xs font-semibold"
                  >
                    Restore
                  </button>
                ) : (
                  <button
                    onClick={() => openActionModal(u, 'suspend')}
                    className="min-h-[44px] px-3 py-1.5 bg-amber-800 text-amber-100 rounded-lg text-xs font-semibold"
                  >
                    Suspend
                  </button>
                )}
                <button
                  onClick={() => openActionModal(u, 'ban')}
                  className="min-h-[44px] px-3 py-1.5 bg-rose-900 text-rose-100 rounded-lg text-xs font-semibold"
                >
                  Ban
                </button>
              </>
            )}
          />
        )}
      </div>

      {/* Moderation Action Dialog */}
      {actionModalOpen && selectedUser && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 space-y-4">
            <h3 className="text-base font-bold text-white capitalize">
              {actionType === 'ban' ? 'Permanent Account Ban (§10.3)' : `${actionType} User Account`}
            </h3>
            <p className="text-xs text-slate-400">
              Target: <span className="text-white font-semibold">{selectedUser.fullName}</span> (
              {selectedUser.matrimonyId})
            </p>

            {actionType === 'suspend' && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">
                  Suspension Duration (Days)
                </label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={suspendDays}
                  onChange={(e) => setSuspendDays(parseInt(e.target.value, 10))}
                  className="w-full p-2 bg-slate-950 border border-slate-700 rounded text-xs text-white"
                />
              </div>
            )}

            {actionType === 'ban' && (
              <div className="bg-rose-950/40 border border-rose-800/80 p-3 rounded-lg space-y-2">
                <span className="text-[11px] font-semibold text-rose-300 uppercase block">
                  Two-Reviewer Requirement (§10.3 / D3)
                </span>
                <p className="text-[11px] text-slate-300">
                  Permanent ban requires co-signing by a secondary administrator. Enter their Admin ID or Email:
                </p>
                <input
                  type="text"
                  required
                  value={secondaryAdminId}
                  onChange={(e) => setSecondaryAdminId(e.target.value)}
                  placeholder="Secondary Reviewer Admin UUID..."
                  className="w-full p-2 bg-slate-950 border border-slate-700 rounded text-xs text-white"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">
                Reason (Logged to Append-Only Audit Trail)
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Specific reason for this enforcement action..."
                rows={3}
                className="w-full p-2 bg-slate-950 border border-slate-700 rounded text-xs text-white focus:outline-none focus:border-rose-500"
              />
            </div>

            <div className="flex justify-end space-x-2 pt-2">
              <button
                onClick={() => setActionModalOpen(false)}
                className="px-3 py-1.5 bg-slate-800 text-slate-300 rounded text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteAction}
                disabled={!reason.trim() || submitting}
                className="px-4 py-1.5 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white rounded text-xs font-semibold"
              >
                Confirm {actionType.toUpperCase()}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
