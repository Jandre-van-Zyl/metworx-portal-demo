// frontend/src/pages/planning/FuelPage.tsx

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { PlanningAPI } from '../../api/planning.api';
import { listUsers } from '../../api/users.api';
import { useToast } from '../../providers/ToastProvider';
import { useAuth } from '../../providers/AuthProvider';
import type { FuelTxn, FuelCreateInput, FuelUpdateInput, PlanningFilters } from '../../types/planning';
import type { User } from '../../types/users';

interface FuelFormData extends Omit<FuelCreateInput, 'date'> {
  date: string; // HTML input date format
}

const FuelPage: React.FC = () => {
  const { user } = useAuth();
  const { push } = useToast();
  const queryClient = useQueryClient();
  
  const [showModal, setShowModal] = useState(false);
  const [editingTxn, setEditingTxn] = useState<FuelTxn | null>(null);
  const [filters, setFilters] = useState<PlanningFilters>({ 
    page: 1, 
    limit: 20,
    sort: '-date'
  });

  const [formData, setFormData] = useState<FuelFormData>({
    userId: user?.id || '',
    siteId: '',
    monthId: '',
    categoryId: '',
    litres: 0,
    amount: 0,
    date: new Date().toISOString().split('T')[0],
    notes: ''
  });

  // Check permissions - users can only see their own data unless admin/siteManager
  const canViewAll = user?.role === 'admin' || user?.role === 'siteManager';
  const effectiveFilters = canViewAll ? filters : { ...filters, userId: user?.id };

  // Fetch fuel transactions
  const { data: fuelResponse, isLoading, error } = useQuery({
    queryKey: ['fuel-transactions', effectiveFilters],
    queryFn: () => PlanningAPI.listFuel(effectiveFilters)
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

  // Create fuel transaction
  const createMutation = useMutation({
    mutationFn: PlanningAPI.createFuel,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fuel-transactions'] });
      setShowModal(false);
      resetForm();
      push({ kind: 'success', message: 'Fuel transaction created successfully' });
    },
    onError: (error: any) => {
      push({ kind: 'error', message: error.response?.data?.message || 'Failed to create transaction' });
    }
  });

  // Update fuel transaction
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: FuelUpdateInput }) => 
      PlanningAPI.updateFuel(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fuel-transactions'] });
      setShowModal(false);
      resetForm();
      push({ kind: 'success', message: 'Fuel transaction updated successfully' });
    },
    onError: (error: any) => {
      push({ kind: 'error', message: error.response?.data?.message || 'Failed to update transaction' });
    }
  });

  // Delete fuel transaction
  const deleteMutation = useMutation({
    mutationFn: PlanningAPI.deleteFuel,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fuel-transactions'] });
      push({ kind: 'success', message: 'Fuel transaction deleted successfully' });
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
      categoryId: '',
      litres: 0,
      amount: 0,
      date: new Date().toISOString().split('T')[0],
      notes: ''
    });
    setEditingTxn(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const submitData = {
      ...formData,
      date: new Date(formData.date).toISOString()
    };

    if (editingTxn) {
      const { userId, siteId, monthId, categoryId, ...updateData } = submitData;
      updateMutation.mutate({ 
        id: editingTxn._id, 
        data: updateData as FuelUpdateInput
      });
    } else {
      createMutation.mutate(submitData);
    }
  };

  const handleEdit = (txn: FuelTxn) => {
    setEditingTxn(txn);
    setFormData({
      userId: txn.userId,
      siteId: txn.siteId,
      monthId: txn.monthId,
      categoryId: txn.categoryId,
      litres: txn.litres,
      amount: txn.amount,
      date: txn.date.split('T')[0],
      notes: txn.notes || ''
    });
    setShowModal(true);
  };

  const handleDelete = (txnId: string) => {
    if (window.confirm('Are you sure you want to delete this fuel transaction?')) {
      deleteMutation.mutate(txnId);
    }
  };

  const handleFilterChange = (newFilters: Partial<PlanningFilters>) => {
    setFilters(prev => ({ ...prev, ...newFilters, page: 1 }));
  };

  const costPerLitre = formData.litres > 0 ? (formData.amount / formData.litres).toFixed(2) : '0.00';

  if (error) {
    return (
      <div className="content">
        <div className="card">
          <h2>Error</h2>
          <p>Failed to load fuel transactions. Please try again.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="content">
      <div className="flex" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1>Fuel Transactions</h1>
        <button 
          className="btn btn--primary"
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
        >
          Add Fuel Transaction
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
            <div>Loading fuel transactions...</div>
          </div>
        ) : fuelResponse?.data.length === 0 ? (
          <div className="flex-center" style={{ padding: '2rem' }}>
            <div>
              <h3>No fuel transactions found</h3>
              <p>Add your first fuel transaction to get started.</p>
            </div>
          </div>
        ) : (
          <>
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  {canViewAll && <th>User</th>}
                  <th>Site</th>
                  <th>Category</th>
                  <th>Litres</th>
                  <th>Amount</th>
                  <th>Cost/L</th>
                  <th>Notes</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {fuelResponse?.data.map((txn: FuelTxn) => (
                  <tr key={txn._id}>
                    <td>{new Date(txn.date).toLocaleDateString()}</td>
                    {canViewAll && (
                      <td>
                        {txn.user?.name || 'Unknown User'}
                        <br />
                        <small style={{ color: '#666' }}>{txn.user?.email}</small>
                      </td>
                    )}
                    <td>{txn.site?.name || 'Unknown Site'}</td>
                    <td>{txn.category?.name || 'Unknown Category'}</td>
                    <td>{txn.litres.toFixed(2)}L</td>
                    <td>R{txn.amount.toFixed(2)}</td>
                    <td>R{(txn.amount / txn.litres).toFixed(2)}</td>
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
            {fuelResponse?.pagination && fuelResponse.pagination.pages > 1 && (
              <div className="flex" style={{ justifyContent: 'center', marginTop: '1rem', gap: '0.5rem' }}>
                <button 
                  className="btn btn--sm"
                  disabled={!fuelResponse.pagination.hasPrev}
                  onClick={() => handleFilterChange({ page: Math.max(1, filters.page! - 1) })}
                >
                  Previous
                </button>
                <span style={{ padding: '0.5rem' }}>
                  Page {fuelResponse.pagination.page} of {fuelResponse.pagination.pages}
                </span>
                <button 
                  className="btn btn--sm"
                  disabled={!fuelResponse.pagination.hasNext}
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
            <h2>{editingTxn ? 'Edit Fuel Transaction' : 'Add Fuel Transaction'}</h2>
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

              <div className="grid-2">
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
                <div>
                  <label>Date <span className="req">*</span></label>
                  <input 
                    type="date"
                    className="input"
                    value={formData.date}
                    onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
                    required
                  />
                </div>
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
                  <label>Category <span className="req">*</span></label>
                  <input 
                    type="text"
                    className="input"
                    value={formData.categoryId}
                    onChange={(e) => setFormData(prev => ({ ...prev, categoryId: e.target.value }))}
                    placeholder="Category ID"
                    required
                  />
                </div>
              </div>

              <div className="grid-3">
                <div>
                  <label>Litres <span className="req">*</span></label>
                  <input 
                    type="number"
                    step="0.01"
                    min="0"
                    className="input"
                    value={formData.litres}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      litres: parseFloat(e.target.value) || 0 
                    }))}
                    required
                  />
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
                <div>
                  <label>Cost per Litre</label>
                  <input 
                    type="text"
                    className="input"
                    value={`R${costPerLitre}`}
                    disabled
                    style={{ backgroundColor: '#f5f5f5' }}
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

export default FuelPage;