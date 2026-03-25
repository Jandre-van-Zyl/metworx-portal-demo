// frontend/src/pages/planning/AllowancePage.tsx

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { PlanningAPI } from '../../api/planning.api';
import { listUsers } from '../../api/users.api';
import { useToast } from '../../providers/ToastProvider';
import { useAuth } from '../../providers/AuthProvider';
import type { AllowanceTxn, AllowanceCreateInput, AllowanceUpdateInput, PlanningFilters } from '../../types/planning';
import type { User } from '../../types/users';

interface AllowanceFormData {
  userId: string;
  siteId: string;
  monthId: string;
  route: string;
  distance: number;
  tripsPerWeek: number;
  frequency: string;
  amount: number;
  notes?: string;
}

const AllowancePage: React.FC = () => {
  const { user } = useAuth();
  const { push } = useToast();
  const queryClient = useQueryClient();
  
  const [showModal, setShowModal] = useState(false);
  const [editingTxn, setEditingTxn] = useState<AllowanceTxn | null>(null);
  const [filters, setFilters] = useState<PlanningFilters>({ 
    page: 1, 
    limit: 20,
    sort: '-date'
  });

  const [formData, setFormData] = useState<AllowanceFormData>({
    userId: user?.id || '',
    siteId: '',
    monthId: '',
    route: '',
    distance: 0,
    tripsPerWeek: 1,
    frequency: 'weekly',
    amount: 0,
    notes: ''
  });

  // Check permissions - users can only see their own data unless admin/siteManager
  const canViewAll = user?.role === 'admin' || user?.role === 'siteManager';
  const effectiveFilters = canViewAll ? filters : { ...filters, userId: user?.id };

  // Fetch allowance transactions
  const { data: allowanceResponse, isLoading, error } = useQuery({
    queryKey: ['allowance-transactions', effectiveFilters],
    queryFn: () => PlanningAPI.listAllowance(effectiveFilters)
  });

  // Fetch active months for dropdown
  const { data: monthsResponse } = useQuery({
    queryKey: ['active-planning-months'],
    queryFn: () => PlanningAPI.getActivePlanningMonths()
  });

  // Fetch users (if admin/siteManager)
  const { data: usersResponse } = useQuery({
    queryKey: ['users-list'],
    queryFn: () => listUsers({ limit: 100, active: true }),
    enabled: canViewAll
  });

  // Create allowance transaction
  const createMutation = useMutation({
    mutationFn: PlanningAPI.createAllowance,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allowance-transactions'] });
      setShowModal(false);
      resetForm();
      push({ kind: 'success', message: 'Allowance transaction created successfully' });
    },
    onError: (error: any) => {
      push({ kind: 'error', message: error.response?.data?.message || 'Failed to create transaction' });
    }
  });

  // Update allowance transaction
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: AllowanceUpdateInput }) => 
      PlanningAPI.updateAllowance(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allowance-transactions'] });
      setShowModal(false);
      resetForm();
      push({ kind: 'success', message: 'Allowance transaction updated successfully' });
    },
    onError: (error: any) => {
      push({ kind: 'error', message: error.response?.data?.message || 'Failed to update transaction' });
    }
  });

  // Delete allowance transaction
  const deleteMutation = useMutation({
    mutationFn: PlanningAPI.deleteAllowance,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allowance-transactions'] });
      push({ kind: 'success', message: 'Allowance transaction deleted successfully' });
    },
    onError: (error: any) => {
      push({ kind: 'error', message: error.response?.data?.message || 'Failed to delete transaction' });
    }
  });

  const resetForm = () => {
    setFormData({
      userId: user?.id || '',
      siteId: '',
      monthId: '',
      route: '',
      distance: 0,
      tripsPerWeek: 1,
      frequency: 'weekly',
      amount: 0,
      notes: ''
    });
    setEditingTxn(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingTxn) {
      const { userId, siteId, monthId, ...updateData } = formData;
      updateMutation.mutate({ 
        id: editingTxn._id, 
        data: updateData as AllowanceUpdateInput
      });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleEdit = (txn: AllowanceTxn) => {
    setEditingTxn(txn);
    setFormData({
      userId: txn.userId,
      siteId: txn.siteId,
      monthId: txn.monthId,
      route: txn.route,
      distance: txn.distance,
      tripsPerWeek: txn.tripsPerWeek,
      frequency: txn.frequency,
      amount: txn.amount,
      notes: txn.notes || ''
    });
    setShowModal(true);
  };

  const handleDelete = (txnId: string) => {
    if (window.confirm('Are you sure you want to delete this allowance transaction?')) {
      deleteMutation.mutate(txnId);
    }
  };

  const handleFilterChange = (newFilters: Partial<PlanningFilters>) => {
    setFilters(prev => ({ ...prev, ...newFilters, page: 1 }));
  };

  // For allowance transactions, the amount is directly stored, not calculated
  // This is different from fuel transactions which calculate cost per litre

  if (error) {
    return (
      <div className="content">
        <div className="card">
          <h2>Error</h2>
          <p>Failed to load allowance transactions. Please try again.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="content">
      <div className="flex" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1>Allowance Transactions</h1>
        <button 
          className="btn btn--primary"
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
        >
          Add Allowance Transaction
        </button>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="grid-3">
          <div>
            <label>Month</label>
            <select 
              className="input"
              value={filters.monthId || ''}
              onChange={(e) => handleFilterChange({ monthId: e.target.value || undefined })}
            >
              <option value="">All Months</option>
              {monthsResponse?.map(month => (
                <option key={month._id} value={month._id}>
                  {month.name} ({month.code})
                </option>
              ))}
            </select>
          </div>
          
          {canViewAll && (
            <div>
              <label>User</label>
              <select 
                className="input"
                value={filters.userId || ''}
                onChange={(e) => handleFilterChange({ userId: e.target.value || undefined })}
              >
                <option value="">All Users</option>
                {usersResponse?.data.map((user: User) => (
                  <option key={user._id} value={user._id}>
                    {user.name} ({user.email})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label>Search</label>
            <input 
              type="text"
              className="input"
              placeholder="Search transactions..."
              value={filters.q || ''}
              onChange={(e) => handleFilterChange({ q: e.target.value || undefined })}
            />
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="card">
        {isLoading ? (
          <div className="flex-center" style={{ padding: '2rem' }}>
            <div>Loading allowance transactions...</div>
          </div>
        ) : allowanceResponse?.data.length === 0 ? (
          <div className="flex-center" style={{ padding: '2rem' }}>
            <div>
              <h3>No allowance transactions found</h3>
              <p>Add your first allowance transaction to get started.</p>
            </div>
          </div>
        ) : (
          <>
            <table className="table">
              <thead>
                <tr>
                  {canViewAll && <th>User</th>}
                  <th>Site</th>
                  <th>Route</th>
                  <th>Distance</th>
                  <th>Trips/Week</th>
                  <th>Frequency</th>
                  <th>Amount</th>
                  <th>Notes</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {allowanceResponse?.data.map((txn: AllowanceTxn) => (
                  <tr key={txn._id}>
                    {canViewAll && (
                      <td>
                        {txn.user?.name || 'Unknown User'}
                        <br />
                        <small style={{ color: '#666' }}>{txn.user?.email}</small>
                      </td>
                    )}
                    <td>{txn.site?.name || 'Unknown Site'}</td>
                    <td>{txn.route}</td>
                    <td>{txn.distance}km</td>
                    <td>{txn.tripsPerWeek}</td>
                    <td>{txn.frequency}</td>
                    <td>R{txn.amount.toFixed(2)}</td>
                    <td>{txn.notes}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button 
                          className="btn btn--sm"
                          onClick={() => handleEdit(txn)}
                        >
                          Edit
                        </button>
                        <button 
                          className="btn btn--sm btn--danger"
                          onClick={() => handleDelete(txn._id)}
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
            {allowanceResponse?.pagination && allowanceResponse.pagination.pages > 1 && (
              <div className="flex" style={{ justifyContent: 'center', marginTop: '1rem', gap: '0.5rem' }}>
                <button 
                  className="btn btn--sm"
                  disabled={!allowanceResponse.pagination.hasPrev}
                  onClick={() => handleFilterChange({ page: Math.max(1, filters.page! - 1) })}
                >
                  Previous
                </button>
                <span style={{ padding: '0.5rem' }}>
                  Page {allowanceResponse.pagination.page} of {allowanceResponse.pagination.pages}
                </span>
                <button 
                  className="btn btn--sm"
                  disabled={!allowanceResponse.pagination.hasNext}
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
            <h2>{editingTxn ? 'Edit Allowance Transaction' : 'Add Allowance Transaction'}</h2>
            <form onSubmit={handleSubmit}>
              
              {canViewAll && (
                <div>
                  <label>User <span className="req">*</span></label>
                  <select 
                    className="input"
                    value={formData.userId}
                    onChange={(e) => setFormData(prev => ({ ...prev, userId: e.target.value }))}
                    required
                    disabled={!!editingTxn} // Can't change user on edit
                  >
                    <option value="">Select User</option>
                    {usersResponse?.data.map((user: User) => (
                      <option key={user._id} value={user._id}>
                        {user.name} ({user.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label>Month <span className="req">*</span></label>
                <select 
                  className="input"
                  value={formData.monthId}
                  onChange={(e) => setFormData(prev => ({ ...prev, monthId: e.target.value }))}
                  required
                  disabled={!!editingTxn} // Can't change month on edit
                >
                  <option value="">Select Month</option>
                  {monthsResponse?.map(month => (
                    <option key={month._id} value={month._id}>
                      {month.name} ({month.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid-2">
                <div>
                  <label>Site <span className="req">*</span></label>
                  <input 
                    type="text"
                    className="input"
                    value={formData.siteId}
                    onChange={(e) => setFormData(prev => ({ ...prev, siteId: e.target.value }))}
                    placeholder="Site ID"
                    required
                  />
                </div>
                <div>
                  <label>Route <span className="req">*</span></label>
                  <input 
                    type="text"
                    className="input"
                    value={formData.route}
                    onChange={(e) => setFormData(prev => ({ ...prev, route: e.target.value }))}
                    placeholder="e.g., Home to Site A"
                    required
                  />
                </div>
              </div>

              <div className="grid-4">
                <div>
                  <label>Distance (km) <span className="req">*</span></label>
                  <input 
                    type="number"
                    step="0.1"
                    min="0"
                    className="input"
                    value={formData.distance}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      distance: parseFloat(e.target.value) || 0 
                    }))}
                    required
                  />
                </div>
                <div>
                  <label>Trips per Week <span className="req">*</span></label>
                  <input 
                    type="number"
                    min="1"
                    className="input"
                    value={formData.tripsPerWeek}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      tripsPerWeek: parseInt(e.target.value) || 1 
                    }))}
                    required
                  />
                </div>
                <div>
                  <label>Frequency <span className="req">*</span></label>
                  <select 
                    className="input"
                    value={formData.frequency}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      frequency: e.target.value as 'weekly' | 'monthly' | 'daily'
                    }))}
                    required
                  >
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="daily">Daily</option>
                  </select>
                </div>
                <div>
                  <label>Amount (R) <span className="req">*</span></label>
                  <input 
                    type="number"
                    step="0.01"
                    min="0"
                    className="input"
                    value={formData.amount}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      amount: parseFloat(e.target.value) || 0 
                    }))}
                    required
                  />
                </div>
              </div>

              <div>
                <label>Notes</label>
                <textarea 
                  className="input"
                  rows={3}
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Optional notes about this transaction..."
                />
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
                  {editingTxn ? 'Update' : 'Add'} Transaction
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AllowancePage;