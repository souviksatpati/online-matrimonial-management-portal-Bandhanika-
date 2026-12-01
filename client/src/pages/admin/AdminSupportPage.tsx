import React, { useCallback, useEffect, useState } from 'react';
import { adminService } from '../../services/adminService.js';

export const AdminSupportPage: React.FC = () => {
  const [tickets, setTickets] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [replyMessage, setReplyMessage] = useState('');
  const [newStatus, setNewStatus] = useState('IN_PROGRESS');
  const [submitting, setSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadTickets = useCallback(() => {
    setLoading(true);
    adminService
      .getSupportTickets(1, 20, statusFilter)
      .then((data) => {
        setTickets(data.tickets || []);
        setTotal(data.total || 0);
      })
      .catch((err) => setFeedbackMsg({ type: 'error', text: err.message }))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const handleOpenTicket = async (ticketId: string) => {
    try {
      const data = await adminService.getTicketById(ticketId);
      setSelectedTicket(data);
      setNewStatus(data.status);
      setReplyMessage('');
      setTicketModalOpen(true);
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message });
    }
  };

  const handleSendReply = async () => {
    if (!selectedTicket || !replyMessage.trim()) return;
    setSubmitting(true);
    try {
      await adminService.replyTicket(selectedTicket.id, replyMessage.trim());
      setFeedbackMsg({ type: 'success', text: 'Reply sent to applicant.' });
      setReplyMessage('');
      // Reload ticket detail
      const refreshed = await adminService.getTicketById(selectedTicket.id);
      setSelectedTicket(refreshed);
      loadTickets();
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async () => {
    if (!selectedTicket) return;
    setSubmitting(true);
    try {
      await adminService.updateTicketStatus(selectedTicket.id, newStatus);
      setFeedbackMsg({ type: 'success', text: `Ticket status set to '${newStatus}'.` });
      setTicketModalOpen(false);
      loadTickets();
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
          <h2 className="text-xl font-bold text-white">Support & Grievance Tickets</h2>
          <p className="text-xs text-slate-400 mt-1">
            Manage inquiries, technical support, and statutory Grievance Officer complaints (§10.5, §18.1).
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-xs bg-slate-900 border border-slate-800 px-2.5 py-1.5 rounded-lg text-slate-300">
            {total} Tickets
          </span>
          <div className="text-xs bg-slate-900 border border-slate-800 p-2.5 rounded-lg flex items-center space-x-2 text-slate-300">
            <span className="text-amber-400 font-bold">Grievance Officer:</span>
            <span>Souvik Banerjee (24h SLA)</span>
          </div>
        </div>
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

      {/* Filter Tabs */}
      <div className="flex items-center space-x-2">
        {['', 'OPEN', 'IN_PROGRESS', 'WAITING_USER', 'RESOLVED'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${
              statusFilter === st
                ? 'bg-rose-950 text-rose-300 border-rose-800 font-semibold'
                : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
            }`}
          >
            {st ? st.replace(/_/g, ' ') : 'All Tickets'}
          </button>
        ))}
      </div>

      {/* Tickets Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
        {loading ? (
          <div className="p-8 text-center text-slate-400">Loading support tickets...</div>
        ) : tickets.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <span className="text-3xl block mb-2">🎫</span>
            <p className="text-sm">No support tickets found for this filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-850/80 text-slate-400 uppercase tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Ticket #</th>
                  <th className="py-3 px-4">Requester</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {tickets.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-850/50 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-semibold text-rose-300">{t.ticketNumber}</td>
                    <td className="py-3.5 px-4">
                      <div className="text-slate-200 font-medium">{t.user?.fullName || t.guestName}</div>
                      <div className="text-[11px] text-slate-500">{t.user?.email || t.guestEmail}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 capitalize">{t.category}</td>
                    <td className="py-3.5 px-4 text-slate-200 font-medium max-w-xs truncate">{t.subject}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                          t.priority === 'urgent'
                            ? 'bg-rose-950 text-rose-300 border border-rose-800'
                            : t.priority === 'high'
                            ? 'bg-amber-950 text-amber-300 border border-amber-800'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {t.priority}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                        {t.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">
                      {new Date(t.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => handleOpenTicket(t.id)}
                        className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded font-medium border border-slate-700"
                      >
                        View & Reply
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Ticket Detail & Thread Modal */}
      {ticketModalOpen && selectedTicket && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex justify-between items-start border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center space-x-2">
                  <span className="text-rose-400">{selectedTicket.ticketNumber}</span>
                  <span className="text-slate-300">— {selectedTicket.subject}</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  From: {selectedTicket.user?.fullName || selectedTicket.guestName} ({selectedTicket.user?.email || selectedTicket.guestEmail})
                </p>
              </div>
              <button onClick={() => setTicketModalOpen(false)} className="text-slate-400 hover:text-white">
                ✕
              </button>
            </div>

            {/* Original Request Statement */}
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-xs">
              <span className="text-[11px] font-semibold text-slate-400 uppercase block mb-1">
                Initial Description
              </span>
              <p className="text-slate-200 whitespace-pre-wrap">{selectedTicket.description}</p>
            </div>

            {/* Message Thread */}
            <div className="space-y-3 pt-2">
              <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                Conversation Thread ({selectedTicket.messages?.length || 0})
              </h4>
              <div className="space-y-2 max-h-56 overflow-y-auto p-2 bg-slate-950 rounded-lg border border-slate-800">
                {selectedTicket.messages && selectedTicket.messages.length > 0 ? (
                  selectedTicket.messages.map((m: any) => (
                    <div
                      key={m.id}
                      className={`p-2.5 rounded-lg text-xs ${
                        m.senderType === 'admin'
                          ? 'bg-rose-950/40 border border-rose-900/60 ml-6 text-rose-100'
                          : 'bg-slate-900 border border-slate-800 mr-6 text-slate-200'
                      }`}
                    >
                      <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                        <span className="font-semibold text-slate-300">{m.senderName} ({m.senderType})</span>
                        <span>{new Date(m.createdAt).toLocaleString()}</span>
                      </div>
                      <p className="whitespace-pre-wrap">{m.message}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 italic p-2">No replies in thread yet.</p>
                )}
              </div>
            </div>

            {/* Reply Input */}
            <div className="space-y-2 pt-2">
              <label className="block text-xs font-semibold text-slate-300 uppercase">
                Send Reply to Applicant
              </label>
              <textarea
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                placeholder="Type your response to the user..."
                rows={3}
                className="w-full p-2.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-rose-500"
              />
              <div className="flex justify-between items-center">
                <div className="flex items-center space-x-2">
                  <label className="text-xs text-slate-400">Change Status:</label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="p-1 bg-slate-950 border border-slate-700 rounded text-xs text-white"
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="IN_PROGRESS">IN PROGRESS</option>
                    <option value="WAITING_USER">WAITING USER</option>
                    <option value="RESOLVED">RESOLVED</option>
                    <option value="CLOSED">CLOSED</option>
                  </select>
                  <button
                    onClick={handleUpdateStatus}
                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs font-medium"
                  >
                    Update Status
                  </button>
                </div>
                <button
                  onClick={handleSendReply}
                  disabled={!replyMessage.trim() || submitting}
                  className="px-4 py-1.5 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white rounded text-xs font-semibold"
                >
                  Post Reply
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
