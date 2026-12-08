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
        await api.delete(`/admin/moderation/users/${selectedUser.id}`, { data: { reason } });
        setFeedbackMsg({ type: 'success', text: `User ${selectedUser.fullName} marked as DELETED.` });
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
          <h2 className="text-xl font-bold text-slate-900">User Moderation & Enforcement</h2>
          <p className="text-xs text-slate-500 mt-1">
            Search applicant accounts, issue temporary suspensions, or execute co-signed permanent bans (§10.3).
          </p>
        </div>
        <span className="text-xs bg-white text-slate-700 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold shadow-sm">
          {total} Total Matching Accounts
        </span>
      </div>

      {feedbackMsg && (
        <div
          className={`p-3 rounded-lg text-sm flex items-center justify-between ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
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
          className="flex-1 min-w-[240px] px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 placeholder-slate-400 text-xs focus:outline-none focus:border-[#C81E3D]"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-[#C81E3D]"
        >
          <option value="">All Account Statuses</option>
          <option value="active">Active</option>
          <option value="pending_verification">Pending Verification</option>
          <option value="suspended">Suspended</option>
          <option value="banned">Banned</option>
        </select>
        <button
          type="submit"
          className="px-4 py-2 bg-[#C81E3D] hover:bg-[#a81832] text-white rounded-lg text-xs font-semibold"
        >
          Search
        </button>
      </form>

      {/* Users Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Loading user accounts...</div>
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
                render: (u) => <span className="font-semibold text-slate-900">{u.fullName}</span>,
              },
              {
                key: 'matrimonyId',
                header: 'Matrimony ID',
                render: (u) => <span className="font-mono text-slate-600">{u.matrimonyId}</span>,
              },
              {
                key: 'contact',
                header: 'Contact',
                render: (u) => (
                  <div className="text-slate-700">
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
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : u.accountStatus === 'suspended'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : u.accountStatus === 'banned'
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {u.accountStatus}
                  </span>
                ),
              },
              {
                key: 'verification',
                header: 'Verification',
                render: (u) => <span className="text-slate-700">Level {u.verificationLevel}</span>,
              },
              {
                key: 'actions',
                header: 'Moderation Actions',
                hideOnMobile: true,
                render: (u) => (
                  <div className="flex justify-end gap-1.5">
                    <button
                      onClick={() => openActionModal(u, 'hide')}
                      className="min-h-[36px] px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-medium border border-slate-300"
                    >
                      Hide
                    </button>
                    {u.accountStatus === 'suspended' ? (
                      <button
                        onClick={() => openActionModal(u, 'restore')}
                        className="min-h-[36px] px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-medium"
                      >
                        Restore
                      </button>
                    ) : (
                      <button
                        onClick={() => openActionModal(u, 'suspend')}
                        className="min-h-[36px] px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded font-medium"
                      >
                        Suspend
                      </button>
                    )}
                    <button
                      onClick={() => openActionModal(u, 'ban')}
                      className="min-h-[36px] px-2.5 py-1 bg-rose-700 hover:bg-rose-800 text-white rounded font-medium"
                    >
                      Ban
                    </button>
                    <button
                      onClick={() => openActionModal(u, 'delete')}
                      className="min-h-[36px] px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded font-medium"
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
                  className="min-h-[44px] px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold border border-slate-300"
                >
                  Hide
                </button>
                {u.accountStatus === 'suspended' ? (
                  <button
                    onClick={() => openActionModal(u, 'restore')}
                    className="min-h-[44px] px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold"
                  >
                    Restore
                  </button>
                ) : (
                  <button
                    onClick={() => openActionModal(u, 'suspend')}
                    className="min-h-[44px] px-3 py-1.5 bg-amber-600 text-white rounded-lg text-xs font-semibold"
                  >
                    Suspend
                  </button>
                )}
                <button
                  onClick={() => openActionModal(u, 'ban')}
                  className="min-h-[44px] px-3 py-1.5 bg-rose-700 text-white rounded-lg text-xs font-semibold"
                >
                  Ban
                </button>
                <button
                  onClick={() => openActionModal(u, 'delete')}
                  className="min-h-[44px] px-3 py-1.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold"
                >
                  Delete
                </button>
              </>
            )}
          />
        )}
      </div>

      {/* Moderation Action Dialog */}
      {actionModalOpen && selectedUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-slate-900 capitalize">
              {actionType === 'ban' ? 'Permanent Account Ban (§10.3)' : `${actionType} User Account`}
            </h3>
            <p className="text-xs text-slate-500">
              Target: <span className="text-slate-900 font-semibold">{selectedUser.fullName}</span> (
              {selectedUser.matrimonyId})
            </p>

            {actionType === 'suspend' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Suspension Duration (Days)
                </label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={suspendDays}
                  onChange={(e) => setSuspendDays(parseInt(e.target.value, 10))}
                  className="w-full p-2 bg-white border border-slate-300 rounded text-xs text-slate-900"
                />
              </div>
            )}

            {actionType === 'ban' && (
              <div className="bg-rose-50 border border-rose-200 p-3 rounded-lg space-y-2">
                <span className="text-[11px] font-semibold text-rose-700 uppercase block">
                  Two-Reviewer Requirement (§10.3 / D3)
                </span>
                <p className="text-[11px] text-slate-600">
                  Permanent ban requires co-signing by a secondary administrator. Enter their Admin ID or Email:
                </p>
                <input
                  type="text"
                  required
                  value={secondaryAdminId}
                  onChange={(e) => setSecondaryAdminId(e.target.value)}
                  placeholder="Secondary Reviewer Admin UUID..."
                  className="w-full p-2 bg-white border border-slate-300 rounded text-xs text-slate-900"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Reason (Logged to Append-Only Audit Trail)
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Specific reason for this enforcement action..."
                rows={3}
                className="w-full p-2 bg-white border border-slate-300 rounded text-xs text-slate-900 focus:outline-none focus:border-[#C81E3D]"
              />
            </div>

            <div className="flex justify-end space-x-2 pt-2">
              <button
                onClick={() => setActionModalOpen(false)}
                className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteAction}
                disabled={!reason.trim() || submitting}
                className="px-4 py-1.5 bg-[#C81E3D] hover:bg-[#a81832] disabled:opacity-50 text-white rounded text-xs font-semibold"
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
