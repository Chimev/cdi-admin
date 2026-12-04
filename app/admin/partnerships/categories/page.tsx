'use client';

import React, { useEffect, useState } from 'react';
import {
  Plus, Pencil, X, Save, Loader2, Building2, Tag, Wallet,
  CheckCircle2, AlertCircle, Power, Crown,
} from 'lucide-react';

type Branch = {
  _id: string;
  name: string;
  isActive: boolean;
};

type Category = {
  _id: string;
  branchId: { _id: string; name: string };
  name: string;
  description: string;
  monthlyAmount: number | null;
  oneTimeAmount: number | null;
  isActive: boolean;
};

const emptyForm = {
  name: '',
  description: '',
  monthlyAmount: '',
  oneTimeAmount: '',
};

const formatNaira = (amount: number) => `₦${amount.toLocaleString('en-US')}`;

export default function PartnershipCategoriesPage() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchId, setBranchId] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [branchesLoading, setBranchesLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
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

  // Load the selected branch's categories
  const fetchCategories = async (id: string) => {
    setCategoriesLoading(true);
    try {
      const res = await fetch(`/api/admin/partnership-categories?branch=${id}`);
      const data = await res.json();
      if (res.ok) setCategories(data.categories);
      else showBanner('error', data.message || 'Failed to load categories.');
    } catch (error) {
      console.error('Fetch categories error:', error);
      showBanner('error', 'Network error loading categories.');
    } finally {
      setCategoriesLoading(false);
    }
  };

  useEffect(() => {
    if (!branchId) return;
    closeForm();
    fetchCategories(branchId);
  }, [branchId]);

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (category: Category) => {
    setEditingId(category._id);
    setForm({
      name: category.name,
      description: category.description,
      monthlyAmount: category.monthlyAmount ? String(category.monthlyAmount) : '',
      oneTimeAmount: category.oneTimeAmount ? String(category.oneTimeAmount) : '',
    });
    setShowForm(true);
  };

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  const updateField = (key: keyof typeof emptyForm, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const current = categories.find((c) => c._id === editingId);
      const body = {
        branchId,
        name: form.name,
        description: form.description,
        monthlyAmount: form.monthlyAmount,
        oneTimeAmount: form.oneTimeAmount,
        isActive: current ? current.isActive : true,
      };

      const res = await fetch(
        editingId
          ? `/api/admin/partnership-categories/${editingId}`
          : '/api/admin/partnership-categories',
        {
          method: editingId ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      );
      const data = await res.json();

      if (!res.ok) {
        showBanner('error', data.message || 'Failed to save category.');
        return;
      }

      showBanner('success', data.message);
      closeForm();
      fetchCategories(branchId);
    } catch (error) {
      console.error('Save category error:', error);
      showBanner('error', 'Network error saving category.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleActive = async (category: Category) => {
    setTogglingId(category._id);
    try {
      const res = await fetch(`/api/admin/partnership-categories/${category._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: category.name,
          description: category.description,
          monthlyAmount: category.monthlyAmount ?? '',
          oneTimeAmount: category.oneTimeAmount ?? '',
          isActive: !category.isActive,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        showBanner('error', data.message || 'Failed to update category.');
        return;
      }

      setCategories((prev) => prev.map((c) => (c._id === category._id ? data.category : c)));
      showBanner('success', `${category.name} is now ${category.isActive ? 'inactive' : 'active'}.`);
    } catch (error) {
      console.error('Toggle category error:', error);
      showBanner('error', 'Network error updating category.');
    } finally {
      setTogglingId(null);
    }
  };

  const selectedBranch = branches.find((b) => b._id === branchId);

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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Partnership Categories</h1>
          <p className="text-sm text-gray-500">
            Each branch has its own partnership categories and prices.
          </p>
        </div>
        {branchId && !showForm && (
          <button
            onClick={openAdd}
            className="bg-[#3a3e98] hover:bg-[#2a2d75] text-white px-5 py-2 rounded-lg text-sm font-bold flex items-center justify-center transition-all shadow-md"
          >
            <Plus className="w-4 h-4 mr-2" /> Add Category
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

      {branches.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-12 text-center">
          <Building2 className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-sm font-bold text-gray-900">No branches yet</p>
          <p className="text-sm text-gray-500 mt-1">
            Create a branch first, then add its partnership categories.
          </p>
        </div>
      ) : (
        <>
          {/* Branch picker */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
            <label htmlFor="branch" className="text-sm font-medium text-gray-700">Branch</label>
            <div className="relative mt-1.5 md:w-80">
              <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#3a3e98]" />
              <select
                id="branch"
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className={inputClass}
              >
                {branches.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name}{b.isActive ? '' : ' (inactive)'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Add / Edit form */}
          {showForm && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">
                    {editingId ? 'Edit Category' : 'New Category'}
                  </h2>
                  <p className="text-sm text-gray-500">For {selectedBranch?.name}</p>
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
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="name" className="text-sm font-medium text-gray-700">Category Name</label>
                    <div className="relative">
                      <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#3a3e98]" />
                      <input id="name" type="text" required placeholder="e.g. King"
                        value={form.name} onChange={(e) => updateField('name', e.target.value)}
                        className={inputClass} />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="description" className="text-sm font-medium text-gray-700">Description (optional)</label>
                    <input id="description" type="text" placeholder="Short note members will see"
                      value={form.description} onChange={(e) => updateField('description', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-[#3a3e98] focus:border-[#3a3e98] text-gray-900 bg-white" />
                  </div>
                </div>

                <div className="bg-gray-50 p-5 rounded-xl border border-gray-200 space-y-4">
                  <div>
                    <h4 className="text-sm font-bold text-gray-900">Amounts (₦)</h4>
                    <p className="text-xs text-gray-500 mt-1">
                      Fill in one or both. Leave a field empty if that option isn't offered.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="monthlyAmount" className="text-xs font-bold text-gray-700">Monthly Amount</label>
                      <div className="relative">
                        <Wallet className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#3a3e98]" />
                        <input id="monthlyAmount" type="text" inputMode="numeric" placeholder="e.g. 10000"
                          value={form.monthlyAmount}
                          onChange={(e) => updateField('monthlyAmount', e.target.value.replace(/\D/g, ''))}
                          className={inputClass} />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="oneTimeAmount" className="text-xs font-bold text-gray-700">One-time Amount</label>
                      <div className="relative">
                        <Wallet className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#3a3e98]" />
                        <input id="oneTimeAmount" type="text" inputMode="numeric" placeholder="e.g. 100000"
                          value={form.oneTimeAmount}
                          onChange={(e) => updateField('oneTimeAmount', e.target.value.replace(/\D/g, ''))}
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
                    {editingId ? 'Save Changes' : 'Create Category'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Category list */}
          {categoriesLoading ? (
            <div className="flex justify-center items-center py-16">
              <Loader2 className="w-8 h-8 text-[#3a3e98] animate-spin" />
            </div>
          ) : categories.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-12 text-center">
              <Crown className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-sm font-bold text-gray-900">No categories for {selectedBranch?.name} yet</p>
              <p className="text-sm text-gray-500 mt-1">Add categories like King or Priest with their prices.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map((category) => (
                <div key={category._id}
                  className={`bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-4 ${category.isActive ? '' : 'opacity-60'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-gray-900">{category.name}</h3>
                      {category.description && (
                        <p className="text-sm text-gray-500 mt-1">{category.description}</p>
                      )}
                    </div>
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full flex-shrink-0 ${
                      category.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'
                    }`}>
                      {category.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <div className="bg-gray-50 rounded-lg p-3 text-sm space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Monthly</span>
                      <span className="font-semibold text-gray-900">
                        {category.monthlyAmount ? formatNaira(category.monthlyAmount) : 'Not offered'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">One-time</span>
                      <span className="font-semibold text-gray-900">
                        {category.oneTimeAmount ? formatNaira(category.oneTimeAmount) : 'Not offered'}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button onClick={() => openEdit(category)}
                      className="flex-1 flex items-center justify-center px-3 py-2 rounded-lg text-sm font-bold text-[#3a3e98] border border-indigo-200 hover:bg-indigo-50">
                      <Pencil className="w-4 h-4 mr-2" /> Edit
                    </button>
                    <button onClick={() => toggleActive(category)} disabled={togglingId === category._id}
                      className="flex-1 flex items-center justify-center px-3 py-2 rounded-lg text-sm font-bold text-gray-700 border border-gray-300 hover:bg-gray-50 disabled:opacity-50">
                      {togglingId === category._id ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Power className="w-4 h-4 mr-2" />
                      )}
                      {category.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}