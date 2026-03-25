// frontend/src/pages/planning/MonthSetupPage.tsx

import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { PlanningAPI } from '../../api/planning.api';
import { useToast } from '../../providers/ToastProvider';
import { useAuth } from '../../providers/AuthProvider';
import type { PlanningMonth, CreateMonthInput, UpdateMonthInput, PlanningFilters } from '../../types/planning';

interface MonthFormData extends Omit<CreateMonthInput, 'fromDate' | 'toDate'> {
  fromDate: string;
  toDate: string;
}

const MonthSetupPage: React.FC = () => {
  const { user } = useAuth();
  const { push } = useToast();
  const queryClient = useQueryClient();
  
  const [showModal, setShowModal] = useState(false);
  const [editingMonth, setEditingMonth] = useState<PlanningMonth | null>(null);
  const [filters, setFilters] = useState<PlanningFilters>({ 
    page: 1, 
    limit: 20,
    sort: '-fromDate'
  });

  const [formData, setFormData] = useState<MonthFormData>({
    code: '',
    name: '',
    fromDate: '',
    toDate: '',
    financialYear: new Date().getFullYear(),
    active: false
  });

  // Check if user can manage months
  const canManage = user?.role === 'admin' || user?.role === 'siteManager';

  // Fetch months
  const { data: monthsResponse, isLoading, error } = useQuery({
    queryKey: ['planning-months', filters],
    queryFn: () => PlanningAPI.listMonths(filters),
    enabled: canManage
  });

  // Create month mutation
  const createMutation = useMutation({
    mutationFn: PlanningAPI.createMonth,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['planning-months'] });
      setShowModal(false);
      resetForm();
      push({ kind: 'success', message: 'Month created successfully' });
    },
    onError: (error: any) => {
      push({ kind: 'error', message: error.response?.data?.message || 'Failed to create month' });
    }
  });

  // Update month mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateMonthInput }) => 
      PlanningAPI.updateMonth(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['planning-months'] });
      setShowModal(false);
      resetForm();
      push({ kind: 'success', message: 'Month updated successfully' });
    },
    onError: (error: any) => {
      push({ kind: 'error', message: error.response?.data?.message || 'Failed to update month' });
    }
  });

  // Delete month mutation
  const deleteMutation = useMutation({
    mutationFn: PlanningAPI.deleteMonth,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['planning-months'] });
      push({ kind: 'success', message: 'Month deleted successfully' });
    },
    onError: (error: any) => {
      push({ kind: 'error', message: error.response?.data?.message || 'Failed to delete month' });
    }
  });

  const resetForm = () => {
    setFormData({
      code: '',
      name: '',
      fromDate: '',
      toDate: '',
      financialYear: new Date().getFullYear(),
      active: false
    });
    setEditingMonth(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const submitData = {
      ...formData,
      fromDate: new Date(formData.fromDate).toISOString(),
      toDate: new Date(formData.toDate).toISOString()
    };

    if (editingMonth) {
      updateMutation.mutate({ 
        id: editingMonth._id, 
        data: submitData 
      });
    } else {
      createMutation.mutate(submitData);
    }
  };

  const handleEdit = (month: PlanningMonth) => {
    setEditingMonth(month);
    setFormData({
      code: month.code,
      name: month.name,
      fromDate: month.fromDate.split('T')[0], // Convert to YYYY-MM-DD format
      toDate: month.toDate.split('T')[0],
      financialYear: month.financialYear,
      active: month.active
    });
    setShowModal(true);
  };

  const handleDelete = (monthId: string) => {
    if (window.confirm('Are you sure you want to delete this month? This action cannot be undone.')) {
      deleteMutation.mutate(monthId);
    }
  };

  const handleFilterChange = (newFilters: Partial<PlanningFilters>) => {
    setFilters(prev => ({ ...prev, ...newFilters, page: 1 }));
  };

  if (!canManage) {
    return (
      <div className="content">
        <div className="card">
          <h2>Access Denied</h2>
          <p>You don't have permission to manage planning months.</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="content">
        <div className="card">
          <h2>Error</h2>
          <p>Failed to load planning months. Please try again.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="content">
      <div className="flex" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1>Month Setup</h1>
        <button 
          className="btn btn--primary"
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
        >
          Create Month
        </button>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="grid-3">
          <div>
            <label>Financial Year</label>
            <select 
              className="input"
              value={filters.finYear || ''}
              onChange={(e) => handleFilterChange({ 
                finYear: e.target.value ? parseInt(e.target.value) : undefined 
              })}
            >
              <option value="">All Years</option>
              {[2024, 2025, 2026, 2027].map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>
          <div>
            <label>Status</label>
            <select 
              className="input"
              value={filters.active === undefined ? '' : filters.active.toString()}
              onChange={(e) => handleFilterChange({ 
                active: e.target.value === '' ? undefined : e.target.value === 'true'
              })}
            >
              <option value="">All</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>
          <div>
            <label>Search</label>
            <input 
              type="text"
              className="input"
              placeholder="Search months..."
              value={filters.q || ''}
              onChange={(e) => handleFilterChange({ q: e.target.value || undefined })}
            />
          </div>
        </div>
      </div>

      {/* Months Table */}
      <div className="card">
        {isLoading ? (
          <div className="flex-center" style={{ padding: '2rem' }}>
            <div>Loading months...</div>
          </div>
        ) : monthsResponse?.data.length === 0 ? (
          <div className="flex-center" style={{ padding: '2rem' }}>
            <div>
              <h3>No months found</h3>
              <p>Create your first planning month to get started.</p>
            </div>
          </div>
        ) : (
          <>
            <table className="table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Name</th>
                  <th>Period</th>
                  <th>Financial Year</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {monthsResponse?.data.map(month => (
                  <tr key={month._id}>
                    <td>{month.code}</td>
                    <td>{month.name}</td>
                    <td>
                      {new Date(month.fromDate).toLocaleDateString()} - {' '}
                      {new Date(month.toDate).toLocaleDateString()}
                    </td>
                    <td>{month.financialYear}</td>
                    <td>
                      <span className={`badge ${month.active ? 'badge--success' : 'badge--muted'}`}>
                        {month.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button 
                          className="btn btn--sm"
                          onClick={() => handleEdit(month)}
                        >
                          Edit
                        </button>
                        <button 
                          className="btn btn--sm btn--danger"
                          onClick={() => handleDelete(month._id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination */}
            {monthsResponse?.pagination && monthsResponse.pagination.pages > 1 && (
              <div className="flex" style={{ justifyContent: 'center', marginTop: '1rem', gap: '0.5rem' }}>
                <button 
                  className="btn btn--sm"
                  disabled={!monthsResponse.pagination.hasPrev}
                  onClick={() => handleFilterChange({ page: Math.max(1, filters.page! - 1) })}
                >
                  Previous
                </button>
                <span style={{ padding: '0.5rem' }}>
                  Page {monthsResponse.pagination.page} of {monthsResponse.pagination.pages}
                </span>
                <button 
                  className="btn btn--sm"
                  disabled={!monthsResponse.pagination.hasNext}
                  onClick={() => handleFilterChange({ page: filters.page! + 1 })}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{editingMonth ? 'Edit Month' : 'Create Month'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="grid-2">
                <div>
                  <label>Code <span className="req">*</span></label>
                  <input 
                    type="text"
                    className="input"
                    value={formData.code}
                    onChange={(e) => setFormData(prev => ({ ...prev, code: e.target.value }))}
                    placeholder="YYYY-MM (e.g., 2025-01)"
                    required
                  />
                </div>
                <div>
                  <label>Financial Year <span className="req">*</span></label>
                  <input 
                    type="number"
                    className="input"
                    value={formData.financialYear}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      financialYear: parseInt(e.target.value) 
                    }))}
                    min="2020"
                    max="2050"
                    required
                  />
                </div>
              </div>

              <div>
                <label>Name <span className="req">*</span></label>
                <input 
                  type="text"
                  className="input"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., January 2025"
                  required
                />
              </div>

              <div className="grid-2">
                <div>
                  <label>From Date <span className="req">*</span></label>
                  <input 
                    type="date"
                    className="input"
                    value={formData.fromDate}
                    onChange={(e) => setFormData(prev => ({ ...prev, fromDate: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label>To Date <span className="req">*</span></label>
                  <input 
                    type="date"
                    className="input"
                    value={formData.toDate}
                    onChange={(e) => setFormData(prev => ({ ...prev, toDate: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div>
                <label>
                  <input 
                    type="checkbox"
                    checked={formData.active}
                    onChange={(e) => setFormData(prev => ({ ...prev, active: e.target.checked }))}
                  />
                  {' '}Active (globally open for transactions)
                </label>
              </div>

              <div className="flex" style={{ justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1.5rem' }}>
                <button 
                  type="button" 
                  className="btn"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn--primary"
                  disabled={createMutation.isPending || updateMutation.isPending}
                >
                  {editingMonth ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MonthSetupPage;