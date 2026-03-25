// frontend/src/hooks/useDownload.ts

import { useCallback, useState } from 'react';
import { useToast } from '../providers/ToastProvider';

export function useDownload() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { push } = useToast();

  const download = useCallback(async (url: string, filename?: string) => {
    try {
      setIsLoading(true);
      setError(null);
      
      // For authenticated endpoints, we might need to fetch first
      if (url.includes('/api/')) {
        const response = await fetch(url, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token') || ''}`,
          },
        });
        
        if (!response.ok) {
          throw new Error(`Download failed: ${response.statusText}`);
        }
        
        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        
        // Create a temporary anchor element to trigger download
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download = filename || 'download';
        
        // Append to body, click, and remove
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        // Clean up
        window.URL.revokeObjectURL(downloadUrl);
      } else {
        // Direct download for non-API URLs
        const link = document.createElement('a');
        link.href = url;
        if (filename) link.download = filename;
        link.target = '_blank';
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
      
      push({ kind: 'success', message: 'Download started successfully' });
      return true;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Download failed';
      setError(errorMessage);
      push({ kind: 'error', message: errorMessage });
      console.error('Download failed:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [push]);

  const downloadCsv = useCallback((url: string, filename?: string) => {
    return download(url, filename || `export-${new Date().toISOString().split('T')[0]}.csv`);
  }, [download]);

  const downloadPdf = useCallback((url: string, filename?: string) => {
    return download(url, filename || `export-${new Date().toISOString().split('T')[0]}.pdf`);
  }, [download]);

  return { 
    download, 
    downloadCsv, 
    downloadPdf, 
    isLoading, 
    error, 
    clearError: () => setError(null) 
  };
}