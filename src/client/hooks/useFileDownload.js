import { useState, useCallback } from 'react';

export const useFileDownload = () => {
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState(null);

  const downloadFile = useCallback(async ({
    data,
    filename,
    mimeType = 'text/plain;charset=utf-8'
  }) => {
    setIsDownloading(true);
    setError(null);
    let blobUrl = null;

    try {
      // 1. Construct Blob using array checking
      const blob = new Blob(Array.isArray(data) ? data : [data], { type: mimeType });
      
      // 2. Generate temporary local object URL
      blobUrl = URL.createObjectURL(blob);

      // 3. Create, configure, attach, and clean up anchor element programmatically
      const anchor = Object.assign(document.createElement('a'), {
        href: blobUrl,
        download: filename,
      });

      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

    } catch (err) {
      const errorMessage = err?.message || 'An unknown error occurred during download.';
      setError(errorMessage);
      console.error('[Download Error]:', err);
    } finally {
      // 4. Guarantee memory cleanup via object URL revocation
      if (blobUrl) {
        URL.revokeObjectURL(blobUrl);
      }
      setIsDownloading(false);
    }
  }, []);

  return { downloadFile, isDownloading, error };
};