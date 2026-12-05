'use client';

import React, { useEffect, useState } from 'react';
import {
  Loader2, Building2, Search, CheckCircle2, AlertCircle, X, Save,
  Undo2, Users, Wallet, CalendarDays, HandCoins,
} from 'lucide-react';

type Branch = { _id: string; name: string; isActive: boolean };

type Partner = {
  _id: string;
  member: { _id: string; name: string; email: string } | null;
  categoryName: string;
  amount: number;
  frequency: 'monthly' | 'one-time';
  startMonth: string;
  payment: { _id: string; amount: number; note: string; createdAt: string } | null;
};

type Summary = {
  totalPartners: number;
  paidCount: number;
  expected: number;
  received: number;
};

type Filter = 'all' | 'unpaid' | 'paid';

const formatNaira = (amount: number) => `₦${amount.toLocaleString('en-US')}`;

// Current month as "YYYY-MM"
const currentMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

// "2026-12" -> "December 2026"
const monthLabel = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
};

export default function PartnershipPaymentsPage() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchId, setBranchId] = useState('');
  const [month, setMonth] = useState(currentMonth());
  const [partners, setPartners] = useState<Partner[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [branchesLoading, setBranchesLoading] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');

  // Modals
  const [paying, setPaying] = useState<Partner | null>(null);
  const [note, setNote] = useState('');
  const [voiding, setVoiding] = useState<Partner | null>(null);
  const [reason, setReason] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showBanner = (type: 'success' | 'error', text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 4000);
  };

  // Load branches once, and pick the first one
  useEffect(() => {
    const loadBranches = async () => {
      try {
        const res = await fetch('/api/admin/branches');
        const data = await res.json();
        if (!res.ok) {
          showBanner('error', data.message || 'Failed to load branches.');
          return;
        }
        setBranches(data.branches);
        if (data.branches.length > 0) setBranchId(data.branches[0]._id);
      } catch (error) {
        console.error('Fetch branches error:', error);
        showBanner('error', 'Network error loading branches.');
      } finally {
        setBranchesLoading(false);
      }
    };
    loadBranches();
  }, []);

  const fetchPartners = async () => {
    if (!branchId || !month) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/partnerships?branch=${branchId}&month=${month}`);
      const data = await res.json();
      if (!res.ok) {
        showBanner('error', data.message || 'Failed to load partners.');
        return;
      }
      setPartners(data.partners);
      setSummary(data.summary);
    } catch (error) {
      console.error('Fetch partners error:', error);
      showBanner('error', 'Network error loading partners.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPartners();
  }, [branchId, month]);

  const handleMarkPaid = async () => {
    if (!paying) return;
    setIsSaving(true);
    try {
      const res = await fetch('/api/admin/partnerships/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ partnershipId: paying._id, month, note }),
      });
      const data = await res.json();

      if (!res.ok) {
        showBanner('error', data.message || 'Failed to record payment.');
        return;
      }

      showBanner('success', `${paying.member?.name ?? 'Member'} marked as paid for ${monthLabel(month)}.`);
      setPaying(null);
      setNote('');
      fetchPartners();
    } catch (error) {
      console.error('Mark paid error:', error);
      showBanner('error', 'Network error recording payment.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleVoid = async () => {
    if (!voiding?.payment) return;
    setIsSaving(true);
    try {
      const res = await fetch(`/api/admin/partnerships/payments/${voiding.payment._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      const data = await res.json();

      if (!res.ok) {
        showBanner('error', data.message || 'Failed to void payment.');
        return;
      }

      showBanner('success', 'Payment voided.');
      setVoiding(null);
      setReason('');
      fetchPartners();
    } catch (error) {
      console.error('Void payment error:', error);
      showBanner('error', 'Network error voiding payment.');
    } finally {
      setIsSaving(false);
    }
  };

  const term = search.trim().toLowerCase();
  const visible = partners.filter((p) => {
    if (filter === 'paid' && !p.payment) return false;
    if (filter === 'unpaid' && p.payment) return false;
    if (!term) return true;
    return (
      p.member?.name.toLowerCase().includes(term) ||
      p.member?.email.toLowerCase().includes(term)
    );
  });

  const inputClass =
    'w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-[#3a3e98] focus:border-[#3a3e98] text-gray-900 bg-white';

  if (branchesLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 text-[#3a3e98] animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Partnership Payments</h1>
        <p className="text-sm text-gray-500">
          Confirm members' partnership payments after checking the branch account.
        </p>
      </div>

      {/* Inline feedback */}
      {banner && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium border ${
            banner.type === 'success'
              ? 'bg-green-50 text-green-700 border-green-200'
              : 'bg-red-50 text-red-700 border-red-200'
          }`}
        >
          {banner.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
          )}
          {banner.text}
        </div>
      )}

      {branches.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-12 text-center">
          <Building2 className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-sm font-bold text-gray-900">No branches yet</p>
        </div>
      ) : (
        <>
          {/* Branch + month */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label htmlFor="branch" className="text-sm font-medium text-gray-700">Branch</label>
              <div className="relative mt-1.5">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#3a3e98]" />
                <select id="branch" value={branchId} onChange={(e) => setBranchId(e.target.value)} className={inputClass}>
                  {branches.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.name}{b.isActive ? '' : ' (inactive)'}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="month" className="text-sm font-medium text-gray-700">Month</label>
              <div className="relative mt-1.5">
                <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#3a3e98]" />
                <input
                  id="month"
                  type="month"
                  value={month}
                  max={currentMonth()}
                  onChange={(e) => e.target.value && setMonth(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* Summary */}
          {summary && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
                <div className="flex items-center text-gray-500 text-xs font-bold uppercase tracking-wider">
                  <Users className="w-4 h-4 mr-2" /> Partners
                </div>
                <p className="text-2xl font-bold text-gray-900 mt-2">{summary.totalPartners}</p>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
                <div className="flex items-center text-gray-500 text-xs font-bold uppercase tracking-wider">
                  <CheckCircle2 className="w-4 h-4 mr-2" /> Paid
                </div>
                <p className="text-2xl font-bold text-gray-900 mt-2">
                  {summary.paidCount}
                  <span className="text-base font-medium text-gray-400"> / {summary.totalPartners}</span>
                </p>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
                <div className="flex items-center text-gray-500 text-xs font-bold uppercase tracking-wider">
                  <Wallet className="w-4 h-4 mr-2" /> Expected
                </div>
                <p className="text-2xl font-bold text-gray-900 mt-2">{formatNaira(summary.expected)}</p>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
                <div className="flex items-center text-gray-500 text-xs font-bold uppercase tracking-wider">
                  <HandCoins className="w-4 h-4 mr-2" /> Received
                </div>
                <p className="text-2xl font-bold text-green-700 mt-2">{formatNaira(summary.received)}</p>
              </div>
            </div>
          )}

          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
            <div className="flex bg-white border border-gray-200 rounded-lg p-1 w-fit">
              {(['all', 'unpaid', 'paid'] as Filter[]).map((option) => (
                <button
                  key={option}
                  onClick={() => setFilter(option)}
                  className={`px-4 py-1.5 rounded-md text-sm font-bold capitalize transition-colors ${
                    filter === option ? 'bg-[#3a3e98] text-white' : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
            <div className="relative md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <label htmlFor="partner-search" className="sr-only">Search partners</label>
              <input
                id="partner-search"
                type="text"
                placeholder="Search by name or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {/* Partners table */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            {isLoading ? (
              <div className="flex justify-center items-center py-16">
                <Loader2 className="w-8 h-8 text-[#3a3e98] animate-spin" />
              </div>
            ) : visible.length === 0 ? (
              <div className="p-12 text-center">
                <HandCoins className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                <p className="text-sm font-bold text-gray-900">
                  {partners.length === 0 ? `No partners for ${monthLabel(month)}` : 'No matching partners'}
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  {partners.length === 0
                    ? 'Members who join a partnership in this branch will appear here.'
                    : 'Try another filter or search.'}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                    <tr>
                      <th className="px-6 py-3">Member</th>
                      <th className="px-6 py-3">Partnership</th>
                      <th className="px-6 py-3">{monthLabel(month)}</th>
                      <th className="px-6 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {visible.map((p) => (
                      <tr key={p._id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <p className="font-semibold text-gray-900">{p.member?.name ?? 'Deleted member'}</p>
                          <p className="text-gray-500 text-xs mt-0.5">{p.member?.email}</p>
                        </td>
                        <td className="px-6 py-4">
                          <p className="font-semibold text-gray-900">{p.categoryName}</p>
                          <p className="text-gray-500 text-xs mt-0.5">
                            {formatNaira(p.amount)} {p.frequency === 'monthly' ? '/ month' : 'one-time'}
                          </p>
                        </td>
                        <td className="px-6 py-4">
                          {p.payment ? (
                            <div>
                              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-green-50 text-green-700">
                                Paid
                              </span>
                              <p className="text-gray-500 text-xs mt-1">
                                {new Date(p.payment.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                {p.payment.note ? ` · ${p.payment.note}` : ''}
                              </p>
                            </div>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700">
                              Unpaid
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          {p.payment ? (
                            <button
                              onClick={() => { setVoiding(p); setReason(''); }}
                              className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-bold text-gray-600 border border-gray-300 hover:bg-gray-50"
                            >
                              <Undo2 className="w-3.5 h-3.5 mr-1.5" /> Void
                            </button>
                          ) : (
                            <button
                              onClick={() => { setPaying(p); setNote(''); }}
                              className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-[#3a3e98] hover:bg-[#2a2d75]"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" /> Mark as paid
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Mark as paid modal */}
      {paying && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Confirm payment</h2>
                <p className="text-sm text-gray-500">{paying.member?.name}</p>
              </div>
              <button onClick={() => setPaying(null)} aria-label="Close"
                className="p-2 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="bg-gray-50 rounded-lg p-4 text-sm space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-gray-500">Partnership</span>
                  <span className="font-semibold text-gray-900">{paying.categoryName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Amount</span>
                  <span className="font-semibold text-gray-900">{formatNaira(paying.amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">For</span>
                  <span className="font-semibold text-gray-900">{monthLabel(month)}</span>
                </div>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="note" className="text-sm font-medium text-gray-700">Note (optional)</label>
                <input id="note" type="text" placeholder="e.g. Transfer from GTB, 3 Dec"
                  value={note} onChange={(e) => setNote(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-[#3a3e98] focus:border-[#3a3e98] text-gray-900" />
              </div>
              <p className="text-xs text-gray-500">
                Only confirm once you've seen the money in the branch account.
              </p>
            </div>
            <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-3">
              <button onClick={() => setPaying(null)}
                className="px-5 py-2 rounded-lg text-sm font-bold text-gray-700 border border-gray-300 hover:bg-gray-50">
                Cancel
              </button>
              <button onClick={handleMarkPaid} disabled={isSaving}
                className="bg-[#3a3e98] hover:bg-[#2a2d75] text-white px-5 py-2 rounded-lg text-sm font-bold flex items-center shadow-md disabled:opacity-50">
                {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                Confirm payment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Void modal */}
      {voiding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Void payment</h2>
                <p className="text-sm text-gray-500">
                  {voiding.member?.name} · {monthLabel(month)}
                </p>
              </div>
              <button onClick={() => setVoiding(null)} aria-label="Close"
                className="p-2 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-gray-600">
                Use this only if the payment was marked by mistake. The record is kept
                with your reason, and the member will show as unpaid again.
              </p>
              <div className="space-y-1.5">
                <label htmlFor="reason" className="text-sm font-medium text-gray-700">Reason</label>
                <input id="reason" type="text" placeholder="e.g. Marked the wrong member"
                  value={reason} onChange={(e) => setReason(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-[#3a3e98] focus:border-[#3a3e98] text-gray-900" />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-3">
              <button onClick={() => setVoiding(null)}
                className="px-5 py-2 rounded-lg text-sm font-bold text-gray-700 border border-gray-300 hover:bg-gray-50">
                Cancel
              </button>
              <button onClick={handleVoid} disabled={isSaving || !reason.trim()}
                className="bg-red-600 hover:bg-red-700 text-white px-5 py-2 rounded-lg text-sm font-bold flex items-center shadow-md disabled:opacity-50">
                {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Undo2 className="w-4 h-4 mr-2" />}
                Void payment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}