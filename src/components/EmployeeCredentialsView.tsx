'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  KeyRound,
  Plus,
  Search,
  RefreshCw,
  Edit2,
  Trash2,
  Check,
  AlertCircle,
  Copy,
  CheckCircle2,
  Users,
  MapPin,
  ShieldCheck,
  FileCode,
  X
} from 'lucide-react';
import { employeeService, Employee, DEFAULT_EMPLOYEES } from '@/services/employee/employeeService';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

interface EmployeeCredentialsViewProps {
  customerSessions?: Array<{ employee_code?: string }>;
}

export const EmployeeCredentialsView: React.FC<EmployeeCredentialsViewProps> = ({ customerSessions = [] }) => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [locationFilter, setLocationFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  // Modal states for Add / Edit
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [editingEmpCode, setEditingEmpCode] = useState<string>('');
  const [formData, setFormData] = useState({
    emp_code: '',
    name: '',
    location: 'Marathahalli',
    contact_detail: '',
    is_active: true
  });
  const [modalError, setModalError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState<Employee | null>(null);

  // Success toast
  const [successToast, setSuccessToast] = useState<string>('');
  const [copiedSql, setCopiedSql] = useState<boolean>(false);
  const [showSqlModal, setShowSqlModal] = useState<boolean>(false);

  // Attended customer count map
  const attendedCountMap = useMemo(() => {
    const map = new Map<string, number>();
    customerSessions.forEach((s) => {
      if (s.employee_code) {
        const code = s.employee_code.trim().toLowerCase();
        map.set(code, (map.get(code) || 0) + 1);
      }
    });
    return map;
  }, [customerSessions]);

  // Load employees
  const loadEmployees = async () => {
    setLoading(true);
    try {
      const data = await employeeService.getAllEmployees();
      setEmployees(data);
    } catch {
      setEmployees(employeeService.getEmployeesSync());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEmployees();
  }, []);

  // Distinct locations for filter dropdown
  const locations = useMemo(() => {
    const locSet = new Set<string>();
    employees.forEach((e) => {
      if (e.location) locSet.add(e.location.trim());
    });
    return Array.from(locSet).sort();
  }, [employees]);

  // Filtered employees
  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        emp.emp_code.toLowerCase().includes(q) ||
        emp.name.toLowerCase().includes(q) ||
        emp.location.toLowerCase().includes(q) ||
        (emp.contact_detail && emp.contact_detail.toLowerCase().includes(q));

      if (!matchesSearch) return false;

      if (locationFilter !== 'all' && emp.location !== locationFilter) return false;

      if (statusFilter === 'active' && emp.is_active === false) return false;
      if (statusFilter === 'inactive' && emp.is_active !== false) return false;

      return true;
    });
  }, [employees, searchQuery, locationFilter, statusFilter]);

  const handleOpenAdd = () => {
    setModalMode('add');
    setEditingEmpCode('');
    setFormData({
      emp_code: '',
      name: '',
      location: 'Marathahalli',
      contact_detail: '',
      is_active: true
    });
    setModalError('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (emp: Employee) => {
    setModalMode('edit');
    setEditingEmpCode(emp.emp_code);
    setFormData({
      emp_code: emp.emp_code,
      name: emp.name,
      location: emp.location,
      contact_detail: emp.contact_detail || '',
      is_active: emp.is_active !== false
    });
    setModalError('');
    setIsModalOpen(true);
  };

  const handleSubmitModal = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');
    setIsSubmitting(true);

    try {
      if (modalMode === 'add') {
        await employeeService.addEmployee(formData);
        setSuccessToast(`Employee "${formData.name}" (#${formData.emp_code}) added successfully.`);
      } else {
        await employeeService.updateEmployee(editingEmpCode, {
          emp_code: formData.emp_code.trim(),
          name: formData.name.trim(),
          location: formData.location.trim(),
          contact_detail: formData.contact_detail.trim(),
          is_active: formData.is_active
        });
        if (formData.emp_code.trim() !== editingEmpCode) {
          setSuccessToast(`Employee #${editingEmpCode} updated to #${formData.emp_code.trim()} successfully.`);
        } else {
          setSuccessToast(`Employee #${formData.emp_code.trim()} updated successfully.`);
        }
      }

      setIsModalOpen(false);
      await loadEmployees();
      setTimeout(() => setSuccessToast(''), 3000);
    } catch (err: any) {
      setModalError(err.message || 'Failed to save employee credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await employeeService.deleteEmployee(deleteTarget.emp_code);
      setSuccessToast(`Employee #${deleteTarget.emp_code} removed.`);
      setDeleteTarget(null);
      await loadEmployees();
      setTimeout(() => setSuccessToast(''), 3000);
    } catch (err: any) {
      alert(err.message || 'Failed to delete employee.');
    }
  };

  const handleCopySql = () => {
    const sql = `-- Run in Supabase SQL Editor:
CREATE TABLE IF NOT EXISTS employees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    emp_code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    location VARCHAR(100) NOT NULL DEFAULT 'Marathahalli',
    contact_detail VARCHAR(50),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE customer_sessions ADD COLUMN IF NOT EXISTS employee_code VARCHAR(20);
ALTER TABLE customer_sessions ADD COLUMN IF NOT EXISTS employee_name VARCHAR(150);
ALTER TABLE customer_sessions ADD COLUMN IF NOT EXISTS employee_location VARCHAR(100);

ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view active employees" ON employees FOR SELECT USING (true);
CREATE POLICY "Public can insert employees" ON employees FOR INSERT WITH CHECK (true);
CREATE POLICY "Public can update employees" ON employees FOR UPDATE USING (true);
CREATE POLICY "Public can delete employees" ON employees FOR DELETE USING (true);`;
    navigator.clipboard.writeText(sql);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Toast */}
      {successToast && (
        <div className="fixed top-4 right-4 z-50 bg-emerald-600 text-white px-4 py-2.5 rounded-lg shadow-lg flex items-center gap-2 text-xs font-medium animate-in fade-in">
          <Check className="w-4 h-4" />
          <span>{successToast}</span>
        </div>
      )}

      {/* Header & KPI Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#171717] flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[#502880]" />
            <span>Store Staff & Employee Credentials</span>
          </h2>
          <p className="text-xs text-[#8f8f8f] mt-0.5">
            Manage authorized store staff codes required to unlock Wakefit Studio sessions and track attending representatives.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSqlModal(true)}
            className="px-3 py-1.5 text-xs font-medium text-[#4d4d4d] bg-white border border-[#ebebeb] hover:border-[#171717] rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
            title="View Supabase SQL Migration for Employees"
          >
            <FileCode className="w-3.5 h-3.5 text-purple-600" />
            <span className="hidden sm:inline">Supabase SQL</span>
          </button>

          <button
            type="button"
            onClick={loadEmployees}
            disabled={loading}
            className="px-3 py-1.5 text-xs font-medium text-[#4d4d4d] bg-white border border-[#ebebeb] hover:border-[#171717] rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
            title="Refresh list"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#502880] hover:bg-[#381c5a] rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Employee</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="hairline-card p-4 flex items-center justify-between bg-white">
          <div>
            <span className="text-[11px] font-semibold text-[#8f8f8f] uppercase tracking-wider block">
              Authorized Staff
            </span>
            <span className="text-2xl font-bold font-mono text-[#171717]">
              {employees.length}
            </span>
          </div>
          <div className="w-10 h-10 rounded-full bg-[#f5f2fb] text-[#502880] flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="hairline-card p-4 flex items-center justify-between bg-white">
          <div>
            <span className="text-[11px] font-semibold text-[#8f8f8f] uppercase tracking-wider block">
              Store Locations
            </span>
            <span className="text-2xl font-bold font-mono text-[#502880]">
              {locations.length}
            </span>
          </div>
          <div className="w-10 h-10 rounded-full bg-purple-50 text-purple-700 flex items-center justify-center">
            <MapPin className="w-5 h-5" />
          </div>
        </div>

        <div className="hairline-card p-4 flex items-center justify-between bg-white">
          <div>
            <span className="text-[11px] font-semibold text-[#8f8f8f] uppercase tracking-wider block">
              Active Credentials
            </span>
            <span className="text-2xl font-bold font-mono text-emerald-600">
              {employees.filter((e) => e.is_active !== false).length}
            </span>
          </div>
          <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-[#ebebeb] rounded-xl p-3 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-2xs">
        <div className="relative flex-1 w-full sm:w-auto">
          <Search className="w-3.5 h-3.5 text-[#8f8f8f] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by code, staff name, or location..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#fafafa] border border-[#ebebeb] rounded-lg focus:outline-none focus:border-[#171717] focus:bg-white"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-[#fafafa] border border-[#ebebeb] rounded-lg text-[#171717] outline-none"
          >
            <option value="all">All Locations ({locations.length})</option>
            {locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-2.5 py-1.5 text-xs bg-[#fafafa] border border-[#ebebeb] rounded-lg text-[#171717] outline-none"
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>
      </div>

      {/* Employees Table */}
      <div className="bg-white border border-[#ebebeb] rounded-xl overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#fafafa] border-b border-[#ebebeb] text-[#737373] uppercase tracking-wider font-semibold text-[10px]">
                <th className="py-2.5 px-4">Employee Code</th>
                <th className="py-2.5 px-4">Staff Name</th>
                <th className="py-2.5 px-4">Location</th>
                <th className="py-2.5 px-4">Contact Detail</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-center">Attended Customers</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f2f2f2]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#8f8f8f]">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#502880]" />
                    <span>Loading employee credentials...</span>
                  </td>
                </tr>
              ) : filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#8f8f8f]">
                    <KeyRound className="w-6 h-6 mx-auto mb-2 text-[#8f8f8f]/60" />
                    <p className="font-medium text-[#171717]">No employees match your filter</p>
                    <p className="text-[11px] text-[#8f8f8f] mt-0.5">
                      Try resetting filters or click &quot;Add Employee&quot; to register new staff.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((emp) => {
                  const attendedCount = attendedCountMap.get(emp.emp_code.toLowerCase()) || 0;
                  return (
                    <tr key={emp.emp_code} className="hover:bg-[#fafafa] transition-colors">
                      {/* Code */}
                      <td className="py-3 px-4 font-mono font-bold text-xs text-[#171717]">
                        <span className="inline-flex items-center gap-1 bg-[#f5f2fb] text-[#502880] border border-[#ede7f6] px-2 py-0.5 rounded font-mono font-bold text-xs">
                          <KeyRound className="w-3 h-3" />
                          #{emp.emp_code}
                        </span>
                      </td>

                      {/* Name */}
                      <td className="py-3 px-4">
                        <span className="font-semibold text-[#171717] text-xs block">{emp.name}</span>
                        <span className="text-[10px] text-[#8f8f8f]">Wakefit Store Staff</span>
                      </td>

                      {/* Location */}
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 text-[#4d4d4d] font-medium text-xs">
                          <MapPin className="w-3 h-3 text-[#8f8f8f]" />
                          {emp.location}
                        </span>
                      </td>

                      {/* Contact */}
                      <td className="py-3 px-4 text-[#737373] font-mono text-[11px]">
                        {emp.contact_detail || <span className="text-[#a1a1a1] italic">None</span>}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        {emp.is_active !== false ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                            ACTIVE
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold bg-neutral-100 text-[#737373] border border-[#ebebeb] px-2 py-0.5 rounded-full">
                            INACTIVE
                          </span>
                        )}
                      </td>

                      {/* Attended Customers */}
                      <td className="py-3 px-4 text-center font-mono font-bold text-xs text-[#171717]">
                        {attendedCount > 0 ? (
                          <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-900 border border-amber-200 px-2 py-0.5 rounded-full font-bold">
                            {attendedCount} {attendedCount === 1 ? 'customer' : 'customers'}
                          </span>
                        ) : (
                          <span className="text-[#a1a1a1] font-normal">0</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(emp)}
                            className="p-1.5 text-[#737373] hover:text-[#171717] hover:bg-[#f2f2f2] rounded transition-colors cursor-pointer"
                            title="Edit Employee"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(emp)}
                            className="p-1.5 text-[#737373] hover:text-red-600 hover:bg-red-50 rounded transition-colors cursor-pointer"
                            title="Delete Employee"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Employee Modal */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in"
        >
          <div
            className="w-full max-w-md bg-white border border-[#ebebeb] rounded-2xl shadow-2xl p-6 relative animate-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#ebebeb] mb-4">
              <h3 className="text-base font-bold text-[#171717] flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#502880]" />
                <span>{modalMode === 'add' ? 'Add New Employee' : `Edit Employee #${editingEmpCode}`}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded text-[#8f8f8f] hover:text-[#171717] hover:bg-[#f2f2f2]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitModal} className="space-y-4">
              {/* Emp Code */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-[#171717]">
                    Employee Code <span className="text-red-500">*</span>
                  </label>
                  {modalMode === 'edit' && formData.emp_code.trim() && formData.emp_code.trim() !== editingEmpCode && (
                    <span className="text-[10px] font-mono font-bold text-[#502880] bg-[#f5f2fb] border border-[#ede7f6] px-1.5 py-0.5 rounded">
                      #{editingEmpCode} → #{formData.emp_code.trim()}
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  required
                  value={formData.emp_code}
                  onChange={(e) => setFormData({ ...formData, emp_code: e.target.value })}
                  placeholder="e.g. 2540, 4710, 6120"
                  className="w-full px-3 py-2 text-xs font-mono font-bold bg-[#fafafa] border border-[#ebebeb] rounded-lg focus:outline-none focus:border-[#502880] focus:bg-white"
                />
                <span className="text-[10px] text-[#8f8f8f] mt-0.5 block">
                  {modalMode === 'edit'
                    ? 'Unique employee code. You can edit this code to reassign or update staff credentials.'
                    : 'Numeric or alphanumeric code entered by staff on login.'}
                </span>
              </div>

              {/* Name */}
              <div>
                <label className="block text-xs font-semibold text-[#171717] mb-1">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Chethan Shivappa"
                  className="w-full px-3 py-2 text-xs bg-[#fafafa] border border-[#ebebeb] rounded-lg focus:outline-none focus:border-[#502880] focus:bg-white"
                />
              </div>

              {/* Location */}
              <div>
                <label className="block text-xs font-semibold text-[#171717] mb-1">
                  Store Location <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  placeholder="e.g. Marathahalli, Whitefield, Koramangala"
                  className="w-full px-3 py-2 text-xs bg-[#fafafa] border border-[#ebebeb] rounded-lg focus:outline-none focus:border-[#502880] focus:bg-white"
                />
              </div>

              {/* Contact Detail */}
              <div>
                <label className="block text-xs font-semibold text-[#171717] mb-1">
                  Contact Detail <span className="text-[10px] text-[#8f8f8f] font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={formData.contact_detail}
                  onChange={(e) => setFormData({ ...formData, contact_detail: e.target.value })}
                  placeholder="e.g. 9876543210 or staff@wakefit.co"
                  className="w-full px-3 py-2 text-xs bg-[#fafafa] border border-[#ebebeb] rounded-lg focus:outline-none focus:border-[#502880] focus:bg-white"
                />
              </div>

              {/* Active Toggle */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="emp-active"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="rounded border-[#ebebeb] text-[#502880] focus:ring-[#502880]"
                />
                <label htmlFor="emp-active" className="text-xs text-[#171717] font-medium cursor-pointer">
                  Active (Allowed to authenticate in studio)
                </label>
              </div>

              {modalError && (
                <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                  <span>{modalError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#ebebeb]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3.5 py-1.5 text-xs text-[#4d4d4d] hover:bg-[#f2f2f2] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-[#502880] hover:bg-[#381c5a] rounded-lg cursor-pointer shadow-xs disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>{modalMode === 'add' ? 'Save Employee' : 'Update Changes'}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in"
        >
          <div
            className="w-full max-w-sm bg-white border border-[#ebebeb] rounded-2xl shadow-2xl p-6 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="text-base font-bold text-[#171717] mb-2">Delete Employee Credential?</h4>
            <p className="text-xs text-[#8f8f8f] mb-4 leading-relaxed">
              Are you sure you want to delete <strong className="text-[#171717]">{deleteTarget.name}</strong> (#{deleteTarget.emp_code})? They will no longer be able to log in to the studio.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3 py-1.5 text-xs text-[#4d4d4d] hover:bg-[#f2f2f2] rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer shadow-xs"
              >
                Delete Employee
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Supabase SQL Helper Modal */}
      {showSqlModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in"
        >
          <div
            className="w-full max-w-2xl bg-white border border-[#ebebeb] rounded-2xl shadow-2xl p-6 relative space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#ebebeb]">
              <h3 className="text-sm font-bold text-[#171717] flex items-center gap-2">
                <FileCode className="w-4 h-4 text-[#502880]" />
                <span>Supabase SQL Migration for Employee Credentials</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowSqlModal(false)}
                className="p-1 rounded text-[#8f8f8f] hover:text-[#171717] hover:bg-[#f2f2f2]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#8f8f8f] leading-relaxed">
              If the <code className="font-mono text-purple-700 bg-purple-50 px-1 py-0.5 rounded">employees</code> table is not yet created in Supabase, run this script once in the{' '}
              <a
                href="https://supabase.com/dashboard/project/azdbeijixoihiswcjozq/sql/new"
                target="_blank"
                rel="noreferrer"
                className="text-[#0070f3] underline font-semibold"
              >
                Supabase SQL Editor
              </a>{' '}
              to enable cross-device cloud persistence.
            </p>

            <pre className="p-3 bg-[#fafafa] border border-[#ebebeb] rounded-xl text-[11px] font-mono text-[#171717] overflow-x-auto max-h-60 leading-relaxed">
{`-- 1. Create employees table
CREATE TABLE IF NOT EXISTS employees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    emp_code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    location VARCHAR(100) NOT NULL DEFAULT 'Marathahalli',
    contact_detail VARCHAR(50),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Link employee columns to customer_sessions
ALTER TABLE customer_sessions ADD COLUMN IF NOT EXISTS employee_code VARCHAR(20);
ALTER TABLE customer_sessions ADD COLUMN IF NOT EXISTS employee_name VARCHAR(150);
ALTER TABLE customer_sessions ADD COLUMN IF NOT EXISTS employee_location VARCHAR(100);

-- 3. RLS Policies
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view active employees" ON employees FOR SELECT USING (true);
CREATE POLICY "Public can insert employees" ON employees FOR INSERT WITH CHECK (true);
CREATE POLICY "Public can update employees" ON employees FOR UPDATE USING (true);
CREATE POLICY "Public can delete employees" ON employees FOR DELETE USING (true);`}
            </pre>

            <div className="flex items-center justify-between pt-2">
              <span className="text-[11px] text-[#8f8f8f]">
                Preloaded with the 9 default employees ({DEFAULT_EMPLOYEES.map((e) => e.name).join(', ')}).
              </span>
              <button
                type="button"
                onClick={handleCopySql}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#502880] hover:bg-[#381c5a] rounded-lg cursor-pointer flex items-center gap-1.5 shadow-xs"
              >
                {copiedSql ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy SQL</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
