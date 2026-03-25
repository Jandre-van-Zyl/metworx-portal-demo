import React from 'react';
import { ErrorBoundary } from '../common/ErrorBoundary';

interface PageErrorBoundaryProps {
  children: React.ReactNode;
  pageName?: string;
}

/**
 * Specialized Error Boundary for page-level error handling.
 * Provides page-specific error messages and recovery options.
 */
export const PageErrorBoundary: React.FC<PageErrorBoundaryProps> = ({ 
  children, 
  pageName = 'this page' 
}) => {
  const fallback = (
    <div className="error-boundary">
      <h2>Oops! Something went wrong with {pageName}</h2>
      <p>We encountered an unexpected error while loading this page.</p>
      <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
        <button
          onClick={() => window.history.back()}
          className="retry-button"
        >
          Go Back
        </button>
        <button
          onClick={() => window.location.reload()}
          className="retry-button"
        >
          Reload Page
        </button>
      </div>
    </div>
  );

  return (
    <ErrorBoundary fallback={fallback}>
      {children}
    </ErrorBoundary>
  );
};