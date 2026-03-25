// frontend/src/pages/planning/PlanningReportsPage.tsx

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PlanningAPI } from '../../api/planning.api';
import { listUsers } from '../../api/users.api';
import { useToast } from '../../providers/ToastProvider';
import { useAuth } from '../../providers/AuthProvider';
import { useDownload } from '../../hooks/useDownload';
import type { ReportFilters } from '../../types/planning';
import type { User } from '../../types/users';

const PlanningReportsPage: React.FC = () => {
  const { user } = useAuth();
  const { push } = useToast();
  const { download } = useDownload();
  
  const [filters, setFilters] = useState<ReportFilters>({
    finYear: new Date().getFullYear()
  });

  const [generating, setGenerating] = useState<{ csv: boolean; pdf: boolean }>({
    csv: false,
    pdf: false
  });

  // Check permissions
  const canViewAll = user?.role === 'admin' || user?.role === 'siteManager';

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

  const handleFilterChange = (newFilters: Partial<ReportFilters>) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  };

  const handleGenerateCsv = async () => {
    try {
      setGenerating(prev => ({ ...prev, csv: true }));
      
      const effectiveFilters = canViewAll ? filters : { ...filters, userId: user?.id };
      const url = PlanningAPI.buildPlanningCsvUrl(effectiveFilters);
      
      await download(url, `planning-report-${Date.now()}.csv`);
      push({ kind: 'success', message: 'CSV report downloaded successfully' });
    } catch (error) {
      push({ kind: 'error', message: 'Failed to generate CSV report' });
    } finally {
      setGenerating(prev => ({ ...prev, csv: false }));
    }
  };

  const handleGeneratePdf = async () => {
    try {
      setGenerating(prev => ({ ...prev, pdf: true }));
      
      const effectiveFilters = canViewAll ? filters : { ...filters, userId: user?.id };
      const url = PlanningAPI.buildPlanningPdfUrl(effectiveFilters);
      
      await download(url, `planning-report-${Date.now()}.pdf`);
      push({ kind: 'success', message: 'PDF report downloaded successfully' });
    } catch (error) {
      push({ kind: 'error', message: 'Failed to generate PDF report' });
    } finally {
      setGenerating(prev => ({ ...prev, pdf: false }));
    }
  };

  return (
    <div className="content">
      <h1>Planning Reports</h1>
      
      {/* Report Configuration */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3>Report Configuration</h3>
        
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
              {[2023, 2024, 2025, 2026, 2027].map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>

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
        </div>

        <div className="grid-2">
          <div>
            <label>From Date</label>
            <input 
              type="date"
              className="input"
              value={filters.fromDate || ''}
              onChange={(e) => handleFilterChange({ fromDate: e.target.value || undefined })}
            />
          </div>
          <div>
            <label>To Date</label>
            <input 
              type="date"
              className="input"
              value={filters.toDate || ''}
              onChange={(e) => handleFilterChange({ toDate: e.target.value || undefined })}
            />
          </div>
        </div>

        <div>
          <label>Site</label>
          <input 
            type="text"
            className="input"
            value={filters.siteId || ''}
            onChange={(e) => handleFilterChange({ siteId: e.target.value || undefined })}
            placeholder="Site ID (optional)"
          />
        </div>
      </div>

      {/* Report Generation */}
      <div className="card">
        <h3>Generate Reports</h3>
        <p>Generate comprehensive reports of all planning transactions based on your filter criteria.</p>
        
        <div className="grid-2" style={{ marginTop: '1.5rem', gap: '1rem' }}>
          {/* CSV Report */}
          <div className="card" style={{ padding: '1rem', backgroundColor: '#f8f9fa' }}>
            <h4>CSV Report</h4>
            <p style={{ fontSize: '0.9rem', color: '#666', marginBottom: '1rem' }}>
              Export data in CSV format for analysis in Excel or other spreadsheet applications.
              Includes all fuel, allowance, and other transactions.
            </p>
            <div>
              <strong>Includes:</strong>
              <ul style={{ fontSize: '0.85rem', color: '#666', marginTop: '0.5rem' }}>
                <li>Fuel transactions with litres and costs</li>
                <li>Allowance transactions with routes and distances</li>
                <li>Other miscellaneous transactions</li>
                <li>User and site information</li>
                <li>Date ranges and amounts</li>
              </ul>
            </div>
            <button 
              className="btn btn--primary"
              onClick={handleGenerateCsv}
              disabled={generating.csv}
              style={{ marginTop: '1rem' }}
            >
              {generating.csv ? 'Generating...' : 'Download CSV'}
            </button>
          </div>

          {/* PDF Report */}
          <div className="card" style={{ padding: '1rem', backgroundColor: '#f8f9fa' }}>
            <h4>PDF Report</h4>
            <p style={{ fontSize: '0.9rem', color: '#666', marginBottom: '1rem' }}>
              Generate a formatted PDF report suitable for printing and sharing.
              Includes summary statistics and detailed transaction listings.
            </p>
            <div>
              <strong>Includes:</strong>
              <ul style={{ fontSize: '0.85rem', color: '#666', marginTop: '0.5rem' }}>
                <li>Executive summary with totals</li>
                <li>Breakdown by transaction type</li>
                <li>Monthly summaries and trends</li>
                <li>User-wise spending analysis</li>
                <li>Site-wise cost breakdowns</li>
              </ul>
            </div>
            <button 
              className="btn btn--primary"
              onClick={handleGeneratePdf}
              disabled={generating.pdf}
              style={{ marginTop: '1rem' }}
            >
              {generating.pdf ? 'Generating...' : 'Download PDF'}
            </button>
          </div>
        </div>
      </div>

      {/* Report History & Tips */}
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h3>Report Tips</h3>
        <div className="grid-2">
          <div>
            <h4>Performance Tips</h4>
            <ul style={{ fontSize: '0.9rem', color: '#666' }}>
              <li>Use date ranges for faster report generation</li>
              <li>Filter by specific months for focused analysis</li>
              <li>Select specific users to reduce data size</li>
              <li>CSV reports are faster for large datasets</li>
            </ul>
          </div>
          <div>
            <h4>Analysis Suggestions</h4>
            <ul style={{ fontSize: '0.9rem', color: '#666' }}>
              <li>Compare monthly fuel costs across sites</li>
              <li>Track allowance trends by user</li>
              <li>Identify high-cost categories in other transactions</li>
              <li>Monitor spending patterns by financial year</li>
            </ul>
          </div>
        </div>
      </div>

      {!canViewAll && (
        <div className="card" style={{ marginTop: '1.5rem', backgroundColor: '#fff3cd', borderColor: '#ffeaa7' }}>
          <div style={{ color: '#856404' }}>
            <h4>Limited Access</h4>
            <p>You can only generate reports for your own transactions. Administrators and site managers can generate reports for all users.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlanningReportsPage;