// frontend/src/pages/planning/UserMonthSetupPage.tsx

import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { PlanningAPI } from '../../api/planning.api';
import { listUsers } from '../../api/users.api';
import { useToast } from '../../providers/ToastProvider';
import { useAuth } from '../../providers/AuthProvider';
import type { UserMonthOpen, PlanningMonth, PlanningFilters } from '../../types/planning';
import type { User } from '../../types/users';

interface UserAccessForm {
  monthId: string;
  userId: string;
  accessType: 'open' | 'close';
}

const UserMonthSetupPage: React.FC = () => {
  const { user } = useAuth();
  const { push } = useToast();
  const queryClient = useQueryClient();
  
  const [showModal, setShowModal] = useState(false);
  const [bulkMode, setBulkMode] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState<string>('');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [filters, setFilters] = useState<PlanningFilters>({ 
    page: 1, 
    limit: 20,
    sort: '-createdAt'
  });

  const [formData, setFormData] = useState<UserAccessForm>({
    monthId: '',
    userId: '',
    accessType: 'open'
  });

  // Check permissions
  const canManage = user?.role === 'admin' || user?.role === 'siteManager';

  // Fetch user month access records
  const { data: accessResponse, isLoading: accessLoading } = useQuery({
    queryKey: ['user-month-access', filters],
    queryFn: () => PlanningAPI.listUserMonths(filters),
    enabled: canManage
  });

  // Fetch months for dropdowns
  const { data: monthsResponse } = useQuery({
    queryKey: ['planning-months-list'],
    queryFn: () => PlanningAPI.listMonths({ limit: 100, sort: '-fromDate' }),
    enabled: canManage
  });

  // Fetch users for dropdowns
  const { data: usersResponse } = useQuery({
    queryKey: ['users-list'],
    queryFn: () => listUsers({ limit: 100, active: true }),
    enabled: canManage
  });

  // Create access mutation
  const createAccessMutation = useMutation({
    mutationFn: (data: { monthId: string; userId: string }) => 
      PlanningAPI.openMonthsForUser({ userId: data.userId, monthIds: [data.monthId] }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-month-access'] });
      setShowModal(false);
      resetForm();
      push({ kind: 'success', message: 'User access granted successfully' });
    },
    onError: (error: any) => {
      push({ kind: 'error', message: error.response?.data?.message || 'Failed to grant access' });
    }
  });

  // Close access mutation
  const closeAccessMutation = useMutation({
    mutationFn: (data: { monthId: string; userId: string }) => 
      PlanningAPI.closeMonthsForUser({ userId: data.userId, monthIds: [data.monthId] }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-month-access'] });
      setShowModal(false);
      resetForm();
      push({ kind: 'success', message: 'User access closed successfully' });
    },
    onError: (error: any) => {
      push({ kind: 'error', message: error.response?.data?.message || 'Failed to close access' });
    }
  });

  // Bulk operations mutation
  const bulkOperationMutation = useMutation({
    mutationFn: async (data: { monthId: string; userIds: string[]; operation: 'open' | 'close' }) => {
      // For bulk operations, we need to process each user individually
      const results = await Promise.all(
        data.userIds.map(userId => 
          data.operation === 'open'
            ? PlanningAPI.openMonthsForUser({ userId, monthIds: [data.monthId] })
            : PlanningAPI.closeMonthsForUser({ userId, monthIds: [data.monthId] })
        )
      );
      
      // Aggregate results
      const totalOpened = results.reduce((sum, result) => {
        return sum + ('opened' in result ? result.opened : 0);
      }, 0);
      
      return { 
        ok: true, 
        opened: totalOpened
      };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['user-month-access'] });
      setShowModal(false);
      setBulkMode(false);
      setSelectedUsers([]);
      setSelectedMonth('');
      const action = variables.operation === 'open' ? 'opened' : 'closed';
      push({ 
        kind: 'success', 
        message: `Month ${action} for ${variables.userIds.length} user(s)` 
      });
    },
    onError: (error: any) => {
      push({ kind: 'error', message: error.response?.data?.message || 'Bulk operation failed' });
    }
  });

  const resetForm = () => {
    setFormData({
      monthId: '',
      userId: '',
      accessType: 'open'
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (bulkMode) {
      if (!selectedMonth || selectedUsers.length === 0) {
        push({ kind: 'error', message: 'Please select a month and at least one user' });
        return;
      }
      
      bulkOperationMutation.mutate({
        monthId: selectedMonth,
        userIds: selectedUsers,
        operation: formData.accessType
      });
    } else {
      if (formData.accessType === 'open') {
        createAccessMutation.mutate({
          monthId: formData.monthId,
          userId: formData.userId
        });
      } else {
        closeAccessMutation.mutate({
          monthId: formData.monthId,
          userId: formData.userId
        });
      }
    }
  };

  const handleUserToggle = (userId: string) => {
    setSelectedUsers(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleFilterChange = (newFilters: Partial<PlanningFilters>) => {
    setFilters(prev => ({ ...prev, ...newFilters, page: 1 }));
  };

  if (!canManage) {
    return (
      <div className="content">
        <div className="card">
          <h2>Access Denied</h2>
          <p>You don't have permission to manage user month access.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="content">
      <div className="flex" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1>User Month Setup</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn"
            onClick={() => {
              setBulkMode(true);
              resetForm();
              setShowModal(true);
            }}
          >
            Bulk Operations
          </button>
          <button 
            className="btn btn--primary"
            onClick={() => {
              setBulkMode(false);
              resetForm();
              setShowModal(true);
            }}
          >
            Manage Access
          </button>
        </div>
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
              {monthsResponse?.data.map(month => (
                <option key={month._id} value={month._id}>
                  {month.name} ({month.code})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label>User</label>
            <select 
              className="input"
              value={filters.userId || ''}
              onChange={(e) => handleFilterChange({ userId: e.target.value || undefined })}
            >
              <option value="">All Users</option>
              {usersResponse?.data.map(user => (
                <option key={user._id} value={user._id}>
                  {user.name} ({user.email})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label>Search</label>
            <input 
              type="text"
              className="input"
              placeholder="Search..."
              value={filters.q || ''}
              onChange={(e) => handleFilterChange({ q: e.target.value || undefined })}
            />
          </div>
        </div>
      </div>

      {/* Access Records Table */}
      <div className="card">
        {accessLoading ? (
          <div className="flex-center" style={{ padding: '2rem' }}>
            <div>Loading access records...</div>
          </div>
        ) : accessResponse?.data.length === 0 ? (
          <div className="flex-center" style={{ padding: '2rem' }}>
            <div>
              <h3>No access records found</h3>
              <p>Grant users access to planning months to get started.</p>
            </div>
          </div>
        ) : (
          <>
            <table className="table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Month</th>
                  <th>Period</th>
                  <th>Opened Date</th>
                  <th>Opened By</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {accessResponse?.data.map(access => (
                  <tr key={`${access.userId}-${access.monthId}`}>
                    <td>
                      {access.user?.name || 'Unknown User'}
                      <br />
                      <small style={{ color: '#666' }}>{access.user?.email}</small>
                    </td>
                    <td>{access.month?.name || 'Unknown Month'}</td>
                    <td>
                      {access.month ? (
                        <>
                          {new Date(access.month.fromDate).toLocaleDateString()} - {' '}
                          {new Date(access.month.toDate).toLocaleDateString()}
                        </>
                      ) : (
                        'Unknown Period'
                      )}
                    </td>
                    <td>{access.createdAt ? new Date(access.createdAt).toLocaleDateString() : 'Unknown'}</td>
                    <td>System</td>
                    <td>
                      <button 
                        className="btn btn--sm btn--danger"
                        onClick={() => closeAccessMutation.mutate({
                          monthId: access.monthId,
                          userId: access.userId
                        })}
                        disabled={closeAccessMutation.isPending}
                      >
                        Close Access
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination */}
            {accessResponse?.pagination && accessResponse.pagination.pages > 1 && (
              <div className="flex" style={{ justifyContent: 'center', marginTop: '1rem', gap: '0.5rem' }}>
                <button 
                  className="btn btn--sm"
                  disabled={!accessResponse.pagination.hasPrev}
                  onClick={() => handleFilterChange({ page: Math.max(1, filters.page! - 1) })}
                >
                  Previous
                </button>
                <span style={{ padding: '0.5rem' }}>
                  Page {accessResponse.pagination.page} of {accessResponse.pagination.pages}
                </span>
                <button 
                  className="btn btn--sm"
                  disabled={!accessResponse.pagination.hasNext}
                  onClick={() => handleFilterChange({ page: filters.page! + 1 })}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Access Management Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{bulkMode ? 'Bulk User Access Management' : 'Manage User Access'}</h2>
            <form onSubmit={handleSubmit}>
              <div>
                <label>Action <span className="req">*</span></label>
                <select 
                  className="input"
                  value={formData.accessType}
                  onChange={(e) => setFormData(prev => ({ 
                    ...prev, 
                    accessType: e.target.value as 'open' | 'close' 
                  }))}
                >
                  <option value="open">Open Access</option>
                  <option value="close">Close Access</option>
                </select>
              </div>

              <div>
                <label>Month <span className="req">*</span></label>
                <select 
                  className="input"
                  value={bulkMode ? selectedMonth : formData.monthId}
                  onChange={(e) => {
                    if (bulkMode) {
                      setSelectedMonth(e.target.value);
                    } else {
                      setFormData(prev => ({ ...prev, monthId: e.target.value }));
                    }
                  }}
                  required
                >
                  <option value="">Select Month</option>
                  {monthsResponse?.data.map(month => (
                    <option key={month._id} value={month._id}>
                      {month.name} ({month.code})
                    </option>
                  ))}
                </select>
              </div>

              {bulkMode ? (
                <div>
                  <label>Select Users <span className="req">*</span></label>
                  <div style={{ 
                    border: '1px solid #ddd', 
                    borderRadius: '4px', 
                    maxHeight: '200px', 
                    overflow: 'auto',
                    padding: '0.5rem'
                  }}>
                    {usersResponse?.data.map(user => (
                      <label key={user._id} style={{ display: 'block', margin: '0.25rem 0' }}>
                        <input 
                          type="checkbox"
                          checked={selectedUsers.includes(user._id)}
                          onChange={() => handleUserToggle(user._id)}
                        />
                        {' '}{user.name} ({user.email})
                      </label>
                    ))}
                  </div>
                  <small style={{ color: '#666' }}>
                    {selectedUsers.length} user(s) selected
                  </small>
                </div>
              ) : (
                <div>
                  <label>User <span className="req">*</span></label>
                  <select 
                    className="input"
                    value={formData.userId}
                    onChange={(e) => setFormData(prev => ({ ...prev, userId: e.target.value }))}
                    required
                  >
                    <option value="">Select User</option>
                    {usersResponse?.data.map(user => (
                      <option key={user._id} value={user._id}>
                        {user.name} ({user.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}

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
                  disabled={
                    createAccessMutation.isPending || 
                    closeAccessMutation.isPending || 
                    bulkOperationMutation.isPending
                  }
                >
                  {formData.accessType === 'open' ? 'Grant Access' : 'Close Access'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserMonthSetupPage;