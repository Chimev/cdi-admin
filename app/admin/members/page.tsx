'use client';

import React, { useEffect, useState } from 'react';
import {
  Search, Loader2, Users, Building2, ArrowRightLeft, X, Save,
  CheckCircle2, AlertCircle, ChevronLeft, ChevronRight,
} from 'lucide-react';
import Link from 'next/link';

type Member = {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  branchId: { _id: string; name: string } | null;
  createdAt: string;
};

type Branch = {
  _id: string;
  name: string;
  isActive: boolean;
};

export default function MembersPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Change-branch modal
  const [editing, setEditing] = useState<Member | null>(null);
  const [newBranchId, setNewBranchId] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Inline feedback banner
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showBanner = (type: 'success' | 'error', text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 4000);
  };

  // Branches for the filter and the modal (loaded once)
  useEffect(() => {
    const loadBranches = async () => {
      try {
        const res = await fetch('/api/admin/branches');
        const data = await res.json();
        if (res.ok) setBranches(data.branches);
      } catch (error) {
        console.error('Fetch branches error:', error);
      }
    };
    loadBranches();
  }, []);

  // Wait until the admin stops typing before searching
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Load members whenever the search, filter or page changes
  useEffect(() => {
    const loadMembers = async () => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams({ page: String(page) });
        if (search) params.set('search', search);
        if (branchFilter) params.set('branch', branchFilter);

        const res = await fetch(`/api/admin/members?${params.toString()}`);
        const data = await res.json();

        if (!res.ok) {
          showBanner('error', data.message || 'Failed to load members.');
          return;
        }

        setMembers(data.members);
        setTotalPages(data.pagination.totalPages);
        setTotal(data.pagination.total);
      } catch (error) {
        console.error('Fetch members error:', error);
        showBanner('error', 'Network error loading members.');
      } finally {
        setIsLoading(false);
      }
    };
    loadMembers();
  }, [search, branchFilter, page]);

  const openChangeBranch = (member: Member) => {
    setEditing(member);
    setNewBranchId(member.branchId?._id || '');
  };

  const closeModal = () => {
    setEditing(null);
    setNewBranchId('');
  };

  const handleSaveBranch = async () => {
    if (!editing || !newBranchId) return;

    if (newBranchId === editing.branchId?._id) {
      closeModal();
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch(`/api/admin/members/${editing._id}/branch`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ branchId: newBranchId }),
      });
      const data = await res.json();

      if (!res.ok) {
        showBanner('error', data.message || 'Failed to change branch.');
        return;
      }

      setMembers((prev) => prev.map((m) => (m._id === editing._id ? data.member : m)));
      showBanner('success', data.message);
      closeModal();
    } catch (error) {
      console.error('Change branch error:', error);
      showBanner('error', 'Network error changing branch.');
    } finally {
      setIsSaving(false);
    }
  };

  const activeBranches = branches.filter((b) => b.isActive);

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Members</h1>
        <p className="text-sm text-gray-500">
          Everyone registered on the CDI app, and the branch they belong to.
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

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <label htmlFor="member-search" className="sr-only">Search members</label>
          <input
            id="member-search"
            type="text"
            placeholder="Search by name or email..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-[#3a3e98] focus:border-[#3a3e98] text-gray-900"
          />
        </div>
        <div className="relative md:w-64">
          <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <label htmlFor="branch-filter" className="sr-only">Filter by branch</label>
          <select
            id="branch-filter"
            value={branchFilter}
            onChange={(e) => {
              setBranchFilter(e.target.value);
              setPage(1);
            }}
            className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-[#3a3e98] focus:border-[#3a3e98] text-gray-900 bg-white"
          >
            <option value="">All branches</option>
            {branches.map((b) => (
              <option key={b._id} value={b._id}>
                {b.name}{b.isActive ? '' : ' (inactive)'}
              </option>
            ))}
            <option value="none">No branch yet</option>
          </select>
        </div>
      </div>

      {/* Members table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <p className="text-sm font-bold text-gray-900">
            {total} member{total === 1 ? '' : 's'}
          </p>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center py-16">
            <Loader2 className="w-8 h-8 text-[#3a3e98] animate-spin" />
          </div>
        ) : members.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="text-sm font-bold text-gray-900">No members found</p>
            <p className="text-sm text-gray-500 mt-1">Try a different search or branch.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3">Member</th>
                  <th className="px-6 py-3">Branch</th>
                  <th className="px-6 py-3">Joined</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {members.map((member) => (
                  <tr key={member._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <Link
                        href={`/admin/members/${member._id}`}
                        className="font-semibold text-gray-900 hover:text-[#3a3e98] hover:underline"
                      >
                        {member.firstName} {member.lastName}
                      </Link>
                      <p className="text-gray-500 text-xs mt-0.5">{member.email}</p>
                    </td>
                    <td className="px-6 py-4">
                      {member.branchId ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-50 text-[#3a3e98]">
                          {member.branchId.name}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700">
                          Not chosen
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-gray-600">{formatDate(member.createdAt)}</td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => openChangeBranch(member)}
                        className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-bold text-[#3a3e98] border border-indigo-200 hover:bg-indigo-50"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5 mr-1.5" /> Change branch
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
            <p className="text-sm text-gray-500">
              Page {page} of {totalPages}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                aria-label="Previous page"
                className="p-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                aria-label="Next page"
                className="p-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Change branch modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Change branch</h2>
                <p className="text-sm text-gray-500">
                  {editing.firstName} {editing.lastName}
                </p>
              </div>
              <button
                onClick={closeModal}
                aria-label="Close"
                className="p-2 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="text-sm">
                <span className="text-gray-500">Current branch: </span>
                <span className="font-semibold text-gray-900">
                  {editing.branchId?.name ?? 'Not chosen'}
                </span>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="new-branch" className="text-sm font-medium text-gray-700">
                  Move to
                </label>
                <select
                  id="new-branch"
                  value={newBranchId}
                  onChange={(e) => setNewBranchId(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-[#3a3e98] focus:border-[#3a3e98] text-gray-900 bg-white"
                >
                  <option value="" disabled>Choose a branch</option>
                  {activeBranches.map((b) => (
                    <option key={b._id} value={b._id}>{b.name}</option>
                  ))}
                </select>
              </div>

              <p className="text-xs text-gray-500">
                Only change a member's branch when they've asked to move.
              </p>
            </div>

            <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-3">
              <button
                onClick={closeModal}
                className="px-5 py-2 rounded-lg text-sm font-bold text-gray-700 border border-gray-300 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveBranch}
                disabled={!newBranchId || isSaving}
                className="bg-[#3a3e98] hover:bg-[#2a2d75] text-white px-5 py-2 rounded-lg text-sm font-bold flex items-center transition-all shadow-md disabled:opacity-50"
              >
                {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}