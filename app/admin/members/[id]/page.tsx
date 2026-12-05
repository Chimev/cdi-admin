'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft, Loader2, AlertCircle, Building2, CalendarDays, Crown,
  HandCoins, CheckCircle2, Clock, Wallet, Ban,
} from 'lucide-react';

type Payment = {
  _id: string;
  month: string;
  amount: number;
  note: string;
  status: 'confirmed' | 'voided';
  recordedAt: string;
  recordedBy: string | null;
  voidedAt: string | null;
  voidedBy: string | null;
  voidReason: string;
};

type PartnershipHistory = {
  _id: string;
  categoryName: string;
  amount: number;
  frequency: 'monthly' | 'one-time';
  status: 'active' | 'completed' | 'cancelled';
  branchName: string | null;
  startMonth: string;
  joinedAt: string;
  endedAt: string | null;
  months: { month: string; paid: boolean; paymentId: string | null }[];
  paidCount: number;
  totalPaid: number;
  payments: Payment[];
};

type Details = {
  member: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
    joinedAt: string;
    branch: { _id: string; name: string } | null;
  };
  currentPartnership: PartnershipHistory | null;
  partnerships: PartnershipHistory[];
  totals: { totalPaid: number; paymentsCount: number };
};

// Add future tabs (e.g. Ministry, Citizenship) to this list
const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'partnership', label: 'Partnership' },
] as const;

type TabKey = (typeof TABS)[number]['key'];

const formatNaira = (amount: number) => `₦${amount.toLocaleString('en-US')}`;

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

// "2026-12" -> "December 2026"
const monthLabel = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
};

const STATUS_STYLES: Record<string, string> = {
  active: 'bg-green-50 text-green-700',
  completed: 'bg-indigo-50 text-[#3a3e98]',
  cancelled: 'bg-gray-100 text-gray-500',
};

export default function MemberDetailsPage() {
  const { id } = useParams<{ id: string }>();

  const [details, setDetails] = useState<Details | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<TabKey>('overview');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`/api/admin/members/${id}`);
        const data = await res.json();
        if (!res.ok) {
          setError(data.message || 'Failed to load member.');
          return;
        }
        setDetails(data);
      } catch (error) {
        console.error('Fetch member details error:', error);
        setError('Network error loading member.');
      } finally {
        setIsLoading(false);
      }
    };
    if (id) load();
  }, [id]);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 text-[#3a3e98] animate-spin" />
      </div>
    );
  }

  if (error || !details) {
    return (
      <div className="max-w-6xl mx-auto space-y-4">
        <Link href="/admin/members" className="inline-flex items-center text-sm font-bold text-[#3a3e98] hover:underline">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to members
        </Link>
        <div className="flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium border bg-red-50 text-red-700 border-red-200">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          {error || 'Member not found.'}
        </div>
      </div>
    );
  }

  const { member, currentPartnership, partnerships, totals } = details;
  const currentMonthKey = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' }).slice(0, 7);
  const paidThisMonth =
    currentPartnership?.frequency === 'monthly' &&
    currentPartnership.months.some((m) => m.month === currentMonthKey && m.paid);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="space-y-4">
        <Link href="/admin/members" className="inline-flex items-center text-sm font-bold text-[#3a3e98] hover:underline">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to members
        </Link>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex flex-col md:flex-row md:items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-indigo-50 text-[#3a3e98] flex items-center justify-center text-lg font-bold flex-shrink-0">
            {member.firstName.charAt(0)}{member.lastName.charAt(0)}
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900">
              {member.firstName} {member.lastName}
            </h1>
            <p className="text-sm text-gray-500">{member.email}</p>
          </div>
          {member.branch ? (
            <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold bg-indigo-50 text-[#3a3e98] w-fit">
              <Building2 className="w-3.5 h-3.5 mr-1.5" /> {member.branch.name}
            </span>
          ) : (
            <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 w-fit">
              No branch yet
            </span>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 flex gap-6" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`pb-3 text-sm font-bold border-b-2 -mb-px transition-colors ${
              tab === t.key
                ? 'border-[#3a3e98] text-[#3a3e98]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ---------- Overview tab ---------- */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-3">
            <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider">Member</h2>
            <div className="flex items-center text-sm">
              <CalendarDays className="w-4 h-4 mr-2 text-[#3a3e98]" />
              <span className="text-gray-500 mr-1">Joined the app:</span>
              <span className="font-semibold text-gray-900">{formatDate(member.joinedAt)}</span>
            </div>
            <div className="flex items-center text-sm">
              <Building2 className="w-4 h-4 mr-2 text-[#3a3e98]" />
              <span className="text-gray-500 mr-1">Branch:</span>
              <span className="font-semibold text-gray-900">{member.branch?.name ?? 'Not chosen'}</span>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-3">
            <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider">Partnership</h2>
            {currentPartnership ? (
              <>
                <div className="flex items-center text-sm">
                  <Crown className="w-4 h-4 mr-2 text-[#3a3e98]" />
                  <span className="font-semibold text-gray-900">
                    {currentPartnership.categoryName} · {formatNaira(currentPartnership.amount)}
                    {currentPartnership.frequency === 'monthly' ? ' / month' : ' one-time'}
                  </span>
                </div>
                <div className="flex items-center text-sm">
                  <CalendarDays className="w-4 h-4 mr-2 text-[#3a3e98]" />
                  <span className="text-gray-500 mr-1">Partner since:</span>
                  <span className="font-semibold text-gray-900">{monthLabel(currentPartnership.startMonth)}</span>
                </div>
                {currentPartnership.frequency === 'monthly' && (
                  <div className="flex items-center text-sm">
                    {paidThisMonth ? (
                      <><CheckCircle2 className="w-4 h-4 mr-2 text-green-600" /><span className="font-semibold text-green-700">Paid this month</span></>
                    ) : (
                      <><Clock className="w-4 h-4 mr-2 text-amber-600" /><span className="font-semibold text-amber-700">Not yet paid this month</span></>
                    )}
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm text-gray-500">Not a partner right now.</p>
            )}
            <div className="flex items-center text-sm pt-2 border-t border-gray-100">
              <Wallet className="w-4 h-4 mr-2 text-[#3a3e98]" />
              <span className="text-gray-500 mr-1">Total given:</span>
              <span className="font-semibold text-gray-900">
                {formatNaira(totals.totalPaid)} ({totals.paymentsCount} payment{totals.paymentsCount === 1 ? '' : 's'})
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ---------- Partnership tab ---------- */}
      {tab === 'partnership' && (
        <div className="space-y-4">
          {partnerships.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-12 text-center">
              <HandCoins className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-sm font-bold text-gray-900">No partnership history</p>
              <p className="text-sm text-gray-500 mt-1">This member has never joined a partnership.</p>
            </div>
          ) : (
            partnerships.map((p) => {
              const voided = p.payments.filter((pay) => pay.status === 'voided');
              const confirmedOneTime = p.payments.find((pay) => pay.status === 'confirmed');

              return (
                <div key={p._id} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                  {/* Partnership header */}
                  <div className="p-5 border-b border-gray-100 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-gray-900">{p.categoryName}</h3>
                        <span className={`text-xs font-bold px-2.5 py-1 rounded-full capitalize ${STATUS_STYLES[p.status]}`}>
                          {p.status}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 mt-1">
                        {formatNaira(p.amount)} {p.frequency === 'monthly' ? '/ month' : 'one-time'}
                        {p.branchName ? ` · ${p.branchName}` : ''}
                      </p>
                    </div>
                    <div className="text-sm text-gray-500 md:text-right">
                      <p>Joined {formatDate(p.joinedAt)}</p>
                      {p.endedAt && (
                        <p>{p.status === 'completed' ? 'Completed' : 'Cancelled'} {formatDate(p.endedAt)}</p>
                      )}
                      <p className="font-semibold text-gray-900 mt-1">Total paid: {formatNaira(p.totalPaid)}</p>
                    </div>
                  </div>

                  {/* Monthly: month-by-month */}
                  {p.frequency === 'monthly' ? (
                    <div className="divide-y divide-gray-100">
                      {p.months.map((m) => {
                        const pay = p.payments.find((x) => x._id === m.paymentId);
                        return (
                          <div key={m.month} className="px-5 py-3 flex items-center justify-between gap-3 text-sm">
                            <div className="flex items-center">
                              {m.paid ? (
                                <CheckCircle2 className="w-4 h-4 mr-2 text-green-600 flex-shrink-0" />
                              ) : (
                                <Clock className="w-4 h-4 mr-2 text-amber-600 flex-shrink-0" />
                              )}
                              <span className="font-semibold text-gray-900">{monthLabel(m.month)}</span>
                            </div>
                            {m.paid && pay ? (
                              <span className="text-gray-500 text-right">
                                {formatNaira(pay.amount)} · {formatDate(pay.recordedAt)}
                                {pay.recordedBy ? ` · by ${pay.recordedBy}` : ''}
                                {pay.note ? ` · ${pay.note}` : ''}
                              </span>
                            ) : (
                              <span className="text-amber-700 font-semibold">Unpaid</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    /* One-time: paid or waiting */
                    <div className="px-5 py-3 text-sm flex items-center">
                      {confirmedOneTime ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 mr-2 text-green-600" />
                          <span className="text-gray-700">
                            Paid {formatNaira(confirmedOneTime.amount)} on {formatDate(confirmedOneTime.recordedAt)}
                            {confirmedOneTime.recordedBy ? ` · by ${confirmedOneTime.recordedBy}` : ''}
                            {confirmedOneTime.note ? ` · ${confirmedOneTime.note}` : ''}
                          </span>
                        </>
                      ) : (
                        <>
                          <Clock className="w-4 h-4 mr-2 text-amber-600" />
                          <span className="text-amber-700 font-semibold">
                            {p.status === 'cancelled' ? 'Cancelled before payment' : 'Waiting for payment'}
                          </span>
                        </>
                      )}
                    </div>
                  )}

                  {/* Voided payments */}
                  {voided.length > 0 && (
                    <div className="bg-gray-50 border-t border-gray-100 px-5 py-3 space-y-2">
                      <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Voided payments</p>
                      {voided.map((v) => (
                        <div key={v._id} className="flex items-start text-sm">
                          <Ban className="w-4 h-4 mr-2 mt-0.5 text-gray-400 flex-shrink-0" />
                          <div>
                            <span className="line-through text-gray-400">
                              {monthLabel(v.month)} · {formatNaira(v.amount)} · recorded {formatDate(v.recordedAt)}
                              {v.recordedBy ? ` by ${v.recordedBy}` : ''}
                            </span>
                            <p className="text-gray-600">
                              Voided {v.voidedAt ? formatDate(v.voidedAt) : ''}
                              {v.voidedBy ? ` by ${v.voidedBy}` : ''}: {v.voidReason}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}