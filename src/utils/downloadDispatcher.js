// src/utils/downloadDispatcher.js

/**
 * Triggers a file download optimized for Android Downloads folder and Desktop storage.
 * @param {Blob} blob
 * @param {string} suggestedName
 * @param {boolean} [preferPicker=false]
 */
export async function triggerDeviceDownload(blob, suggestedName, preferPicker = false) {
  const isAndroid = /Android/i.test(navigator.userAgent);

  if (!isAndroid && preferPicker && typeof window.showSaveFilePicker === 'function') {
    try {
      const isZip = suggestedName.endsWith('.zip');
      const handle = await window.showSaveFilePicker({
        suggestedName,
        types: [
          isZip
            ? { description: 'ZIP Archive', accept: { 'application/zip': ['.zip'] } }
            : { description: 'Text Document', accept: { 'text/plain': ['.txt'] } },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return;
    } catch (err) {
      if (err.name === 'AbortError') return;
    }
  }

  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = suggestedName;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';

  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);

  // 10s delay prevents Android DownloadManager from failing before stream handoff completes
  setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 10_000);
}
