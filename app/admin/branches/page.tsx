'use client';

import React, { useEffect, useState } from 'react';
import {
  Plus, Pencil, X, Save, Loader2, MapPin, Landmark, Hash,
  UserCheck, Phone, Building2, CheckCircle2, AlertCircle, Power,
} from 'lucide-react';

type Branch = {
  _id: string;
  name: string;
  location: string;
  partnershipAccount: { bankName: string; accountName: string; accountNumber: string };
  whatsapp: string;
  isActive: boolean;
};

const emptyForm = {
  name: '',
  location: '',
  bankName: '',
  accountName: '',
  accountNumber: '',
  whatsapp: '',
};

export default function BranchesPage() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Form (used for both add and edit)
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  // Inline feedback banner
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showBanner = (type: 'success' | 'error', text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 4000);
  };

  const fetchBranches = async () => {
    try {
      const res = await fetch('/api/admin/branches');
      const data = await res.json();
      if (res.ok) setBranches(data.branches);
      else showBanner('error', data.message || 'Failed to load branches.');
    } catch (error) {
      console.error('Fetch branches error:', error);
      showBanner('error', 'Network error loading branches.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBranches();
  }, []);

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (branch: Branch) => {
    setEditingId(branch._id);
    setForm({
      name: branch.name,
      location: branch.location,
      bankName: branch.partnershipAccount?.bankName || '',
      accountName: branch.partnershipAccount?.accountName || '',
      accountNumber: branch.partnershipAccount?.accountNumber || '',
      whatsapp: branch.whatsapp,
    });
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const updateField = (key: keyof typeof emptyForm, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const buildBody = (isActive: boolean) => ({
    name: form.name,
    location: form.location,
    partnershipAccount: {
      bankName: form.bankName,
      accountName: form.accountName,
      accountNumber: form.accountNumber,
    },
    whatsapp: form.whatsapp,
    isActive,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const current = branches.find((b) => b._id === editingId);
      const res = await fetch(
        editingId ? `/api/admin/branches/${editingId}` : '/api/admin/branches',
        {
          method: editingId ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(buildBody(current ? current.isActive : true)),
        }
      );
      const data = await res.json();

      if (!res.ok) {
        showBanner('error', data.message || 'Failed to save branch.');
        return;
      }

      showBanner('success', data.message);
      closeForm();
      fetchBranches();
    } catch (error) {
      console.error('Save branch error:', error);
      showBanner('error', 'Network error saving branch.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleActive = async (branch: Branch) => {
    setTogglingId(branch._id);
    try {
      const res = await fetch(`/api/admin/branches/${branch._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...branch, isActive: !branch.isActive }),
      });
      const data = await res.json();

      if (!res.ok) {
        showBanner('error', data.message || 'Failed to update branch.');
        return;
      }

      setBranches((prev) =>
        prev.map((b) => (b._id === branch._id ? data.branch : b))
      );
      showBanner('success', `${branch.name} is now ${branch.isActive ? 'inactive' : 'active'}.`);
    } catch (error) {
      console.error('Toggle branch error:', error);
      showBanner('error', 'Network error updating branch.');
    } finally {
      setTogglingId(null);
    }
  };

  const inputClass =
    'w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-[#3a3e98] focus:border-[#3a3e98] text-gray-900 bg-white';

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 text-[#3a3e98] animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Branches</h1>
          <p className="text-sm text-gray-500">
            Manage church branches and where each branch receives partnership payments.
          </p>
        </div>
        {!showForm && (
          <button
            onClick={openAdd}
            className="bg-[#3a3e98] hover:bg-[#2a2d75] text-white px-5 py-2 rounded-lg text-sm font-bold flex items-center justify-center transition-all shadow-md"
          >
            <Plus className="w-4 h-4 mr-2" /> Add Branch
          </button>
        )}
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

      {/* Add / Edit form */}
      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                {editingId ? 'Edit Branch' : 'New Branch'}
              </h2>
              <p className="text-sm text-gray-500">
                Partnership payments for this branch go to the account below.
              </p>
            </div>
            <button
              onClick={closeForm}
              aria-label="Close form"
              className="p-2 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-[#3a3e98] uppercase tracking-wider">
                Branch Details
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="name" className="text-sm font-medium text-gray-700">Branch Name</label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#3a3e98]" />
                    <input id="name" type="text" required placeholder="e.g. CDI Abakaliki"
                      value={form.name} onChange={(e) => updateField('name', e.target.value)}
                      className={inputClass} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="location" className="text-sm font-medium text-gray-700">Location</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#3a3e98]" />
                    <input id="location" type="text" placeholder="e.g. Abakaliki, Ebonyi"
                      value={form.location} onChange={(e) => updateField('location', e.target.value)}
                      className={inputClass} />
                  </div>
                </div>
              </div>
            </div>

            <div className="w-full h-px bg-gray-100"></div>

            <div className="bg-gray-50 p-5 rounded-xl border border-gray-200 space-y-4">
              <div>
                <h4 className="text-sm font-bold text-gray-900">Partnership Account</h4>
                <p className="text-xs text-gray-500 mt-1">
                  Members of this branch will see these details when paying their partnership.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="bankName" className="text-xs font-bold text-gray-700">Bank Name</label>
                  <div className="relative">
                    <Landmark className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#3a3e98]" />
                    <input id="bankName" type="text" value={form.bankName}
                      onChange={(e) => updateField('bankName', e.target.value)} className={inputClass} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="accountName" className="text-xs font-bold text-gray-700">Account Name</label>
                  <div className="relative">
                    <UserCheck className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#3a3e98]" />
                    <input id="accountName" type="text" value={form.accountName}
                      onChange={(e) => updateField('accountName', e.target.value)} className={inputClass} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="accountNumber" className="text-xs font-bold text-gray-700">Account Number</label>
                  <div className="relative">
                    <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#3a3e98]" />
                    <input id="accountNumber" type="text" inputMode="numeric" maxLength={10}
                      placeholder="10 digits" value={form.accountNumber}
                      onChange={(e) => updateField('accountNumber', e.target.value.replace(/\D/g, ''))}
                      className={inputClass} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="whatsapp" className="text-xs font-bold text-gray-700">Branch WhatsApp</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#3a3e98]" />
                    <input id="whatsapp" type="text" placeholder="234..." value={form.whatsapp}
                      onChange={(e) => updateField('whatsapp', e.target.value.replace(/\D/g, ''))}
                      className={inputClass} />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button type="button" onClick={closeForm}
                className="px-5 py-2 rounded-lg text-sm font-bold text-gray-700 border border-gray-300 hover:bg-gray-50">
                Cancel
              </button>
              <button type="submit" disabled={isSubmitting}
                className="bg-[#3a3e98] hover:bg-[#2a2d75] text-white px-6 py-2 rounded-lg text-sm font-bold flex items-center transition-all shadow-md disabled:opacity-50">
                {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                {editingId ? 'Save Changes' : 'Create Branch'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Branch list */}
      {branches.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-12 text-center">
          <Building2 className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-sm font-bold text-gray-900">No branches yet</p>
          <p className="text-sm text-gray-500 mt-1">Add your first branch to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {branches.map((branch) => (
            <div key={branch._id}
              className={`bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-4 ${branch.isActive ? '' : 'opacity-60'}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-gray-900">{branch.name}</h3>
                  {branch.location && (
                    <p className="text-sm text-gray-500 flex items-center mt-1">
                      <MapPin className="w-3.5 h-3.5 mr-1" /> {branch.location}
                    </p>
                  )}
                </div>
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                  branch.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'
                }`}>
                  {branch.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>

              <div className="bg-gray-50 rounded-lg p-3 text-sm space-y-1">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Partnership Account</p>
                {branch.partnershipAccount?.accountNumber ? (
                  <>
                    <p className="text-gray-900 font-semibold">{branch.partnershipAccount.accountNumber}</p>
                    <p className="text-gray-600">
                      {branch.partnershipAccount.accountName} · {branch.partnershipAccount.bankName}
                    </p>
                  </>
                ) : (
                  <p className="text-amber-600 font-medium">Not set yet</p>
                )}
              </div>

              <div className="flex gap-2">
                <button onClick={() => openEdit(branch)}
                  className="flex-1 flex items-center justify-center px-3 py-2 rounded-lg text-sm font-bold text-[#3a3e98] border border-indigo-200 hover:bg-indigo-50">
                  <Pencil className="w-4 h-4 mr-2" /> Edit
                </button>
                <button onClick={() => toggleActive(branch)} disabled={togglingId === branch._id}
                  className="flex-1 flex items-center justify-center px-3 py-2 rounded-lg text-sm font-bold text-gray-700 border border-gray-300 hover:bg-gray-50 disabled:opacity-50">
                  {togglingId === branch._id ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Power className="w-4 h-4 mr-2" />
                  )}
                  {branch.isActive ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}