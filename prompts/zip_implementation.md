# Task: Implement Client-Side Text & Bulk ZIP Downloads (`research/`)

You are updating a **React 19.2.4** web application hosted on **Render** with **Node v24.11.0**.
Implement client-side single `.txt` downloads and bulk `.zip` downloads that work seamlessly on **Android mobile devices** (saving directly to `/storage/emulated/0/Download/`) and **desktop/laptop browsers**.

## Strict Technical Constraints
- **Language & Syntax:** ES2025 JavaScript/JSX.
- **Styling:** Pure CSS only (no Tailwind, CSS-in-JS, or external UI frameworks).
- **Compression:** Use the native browser `CompressionStream('deflate-raw')` Web API. **Do NOT install `jszip` or any third-party compression packages.**
- **ZIP Directory Structure:** Every file inside the bulk `.zip` archive MUST be placed inside a root `research/` directory (`research/<filename>.txt`).
- **Filename Consistency:** Every file inside the ZIP and every single-file download MUST use the exact same filename construction logic already established in `index.js`.

---

## Step-by-Step Execution Plan

### Step 1: Inspect `index.js`, `AbstractView.jsx`, and `PubmedSearch.jsx`
1. Locate `index.js` and inspect how it builds `.txt` filenames from PubMed article objects.
2. Extract or reuse that exact filename builder in a shared utility `src/utils/filenameBuilder.js` (and update `index.js` to import it if appropriate so there is a single source of truth).
3. Inspect `AbstractView.jsx` (single save processing) and `PubmedSearch.jsx` (bulk save processing) to preserve existing props, state structures, and article formatting.

---

### Step 2: Create `src/utils/zipStreamBuilder.js`
Create this zero-dependency ES2025 ZIP builder using `CompressionStream('deflate-raw')`, `DataView`, and `Uint8Array`. All entries are prefixed with `research/`.

```javascript
// src/utils/zipStreamBuilder.js

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c;
  }
  return table;
})();

function computeCrc32(uint8Array) {
  let crc = 0xffffffff;
  for (let i = 0; i < uint8Array.length; i++) {
    crc = CRC32_TABLE[(crc ^ uint8Array[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

async function deflateRawStream(data) {
  const cs = new CompressionStream('deflate-raw');
  const writer = cs.writable.getWriter();
  writer.write(data);
  writer.close();

  const response = new Response(cs.readable);
  const buffer = await response.arrayBuffer();
  return new Uint8Array(buffer);
}

function getDosDateTime(date = new Date()) {
  const dosTime =
    ((date.getHours() & 0x1f) << 11) |
    ((date.getMinutes() & 0x3f) << 5) |
    ((Math.floor(date.getSeconds() / 2)) & 0x1f);

  const dosDate =
    (((date.getFullYear() - 1980) & 0x7f) << 9) |
    (((date.getMonth() + 1) & 0x0f) << 5) |
    (date.getDate() & 0x1f);

  return { dosTime, dosDate };
}

/**
 * Bundles `{ filename, content }` entries into a ZIP Blob with root folder `research/`.
 * @param {Array<{ filename: string, content: string }>} files
 * @returns {Promise<Blob>}
 */
export async function createResearchZipBlob(files) {
  const encoder = new TextEncoder();
  const localFileChunks = [];
  const centralDirectoryChunks = [];
  let offset = 0;
  const { dosTime, dosDate } = getDosDateTime();

  for (const file of files) {
    // Strip any accidental leading slashes and enforce `research/` directory
    const cleanName = file.filename.replace(/^\/+/, '');
    const zipPath = cleanName.startsWith('research/') ? cleanName : `research/${cleanName}`;
    const nameBytes = encoder.encode(zipPath);
    const rawBytes = encoder.encode(file.content);

    const crc = computeCrc32(rawBytes);
    const compressedBytes = await deflateRawStream(rawBytes);

    // Local File Header (30 bytes + filename)
    const localHeader = new ArrayBuffer(30 + nameBytes.length);
    const localView = new DataView(localHeader);
    localView.setUint32(0, 0x04034b50, true);
    localView.setUint16(4, 20, true);
    localView.setUint16(6, 0x0800, true); // UTF-8 flag
    localView.setUint16(8, 8, true);      // Method 8: DEFLATE
    localView.setUint16(10, dosTime, true);
    localView.setUint16(12, dosDate, true);
    localView.setUint32(14, crc, true);
    localView.setUint32(18, compressedBytes.length, true);
    localView.setUint32(22, rawBytes.length, true);
    localView.setUint16(26, nameBytes.length, true);
    localView.setUint16(28, 0, true);

    const localHeaderBytes = new Uint8Array(localHeader);
    localHeaderBytes.set(nameBytes, 30);
    localFileChunks.push(localHeaderBytes, compressedBytes);

    // Central Directory Header (46 bytes + filename)
    const centralHeader = new ArrayBuffer(46 + nameBytes.length);
    const centralView = new DataView(centralHeader);
    centralView.setUint32(0, 0x02014b50, true);
    centralView.setUint16(4, 20, true);
    centralView.setUint16(6, 20, true);
    centralView.setUint16(8, 0x0800, true);
    centralView.setUint16(10, 8, true);
    centralView.setUint16(12, dosTime, true);
    centralView.setUint16(14, dosDate, true);
    centralView.setUint32(16, crc, true);
    centralView.setUint32(20, compressedBytes.length, true);
    centralView.setUint32(24, rawBytes.length, true);
    centralView.setUint16(28, nameBytes.length, true);
    centralView.setUint16(30, 0, true);
    centralView.setUint16(32, 0, true);
    centralView.setUint16(34, 0, true);
    centralView.setUint16(36, 0, true);
    centralView.setUint32(38, 0, true);
    centralView.setUint32(42, offset, true);

    const centralHeaderBytes = new Uint8Array(centralHeader);
    centralHeaderBytes.set(nameBytes, 46);
    centralDirectoryChunks.push(centralHeaderBytes);

    offset += localHeaderBytes.length + compressedBytes.length;
  }

  const centralDirSize = centralDirectoryChunks.reduce((acc, chunk) => acc + chunk.length, 0);

  // End of Central Directory Record (22 bytes)
  const eocd = new ArrayBuffer(22);
  const eocdView = new DataView(eocd);
  eocdView.setUint32(0, 0x06054b50, true);
  eocdView.setUint16(4, 0, true);
  eocdView.setUint16(6, 0, true);
  eocdView.setUint16(8, files.length, true);
  eocdView.setUint16(10, files.length, true);
  eocdView.setUint32(12, centralDirSize, true);
  eocdView.setUint32(16, offset, true);
  eocdView.setUint16(20, 0, true);

  return new Blob(
    [...localFileChunks, ...centralDirectoryChunks, new Uint8Array(eocd)],
    { type: 'application/zip' }
  );
}
```

---

### Step 3: Create `src/utils/downloadDispatcher.js`
Create this dispatcher so Android devices route `Blob` downloads directly into the system `Download` storage folder (`/storage/emulated/0/Download/`) with a deferred `revokeObjectURL` timer for Android `DownloadManager`, while desktop browsers use standard downloads or `showSaveFilePicker`.

```javascript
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
```

---

### Step 4: Create Pure CSS `src/styles/DownloadControls.css`
Create responsive, touch-accessible pure CSS (`min-height: 44px` tap targets for Android screens).

```css
/* src/styles/DownloadControls.css */

:root {
  --dl-primary: #0f62fe;
  --dl-primary-hover: #0353e9;
  --dl-bulk: #198038;
  --dl-bulk-hover: #0e6027;
  --dl-disabled: #8d8d8d;
  --dl-surface: #f4f4f4;
  --dl-border: #e0e0e0;
  --dl-text: #161616;
  --dl-radius: 6px;
}

.bulk-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.875rem 1rem;
  background-color: var(--dl-surface);
  border: 1px solid var(--dl-border);
  border-radius: var(--dl-radius);
  margin-bottom: 1rem;
}

.selection-count {
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--dl-text);
}

.btn-download {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 0.625rem 1.125rem;
  font-size: 0.9375rem;
  font-weight: 600;
  color: #ffffff;
  background-color: var(--dl-primary);
  border: none;
  border-radius: var(--dl-radius);
  cursor: pointer;
  transition: background-color 0.15s ease, transform 0.1s ease;
  touch-action: manipulation;
}

.btn-download:hover:not(:disabled) {
  background-color: var(--dl-primary-hover);
}

.btn-download:active:not(:disabled) {
  transform: scale(0.98);
}

.btn-download--bulk {
  background-color: var(--dl-bulk);
}

.btn-download--bulk:hover:not(:disabled) {
  background-color: var(--dl-bulk-hover);
}

.btn-download:disabled {
  background-color: var(--dl-disabled);
  cursor: not-allowed;
  opacity: 0.75;
}

@media (max-width: 600px) {
  .btn-download {
    width: 100%;
  }
}
```

---

### Step 5: Wire `AbstractView.jsx` and `PubmedSearch.jsx`
1. **In `AbstractView.jsx`:**
   - Update the single-save handler to construct the filename using the exact logic from `index.js`.
   - Create a `new Blob([content], { type: 'text/plain;charset=utf-8' })` and invoke `triggerDeviceDownload(blob, filename, false)`.
   - Use React 19 `useTransition` for pending button states and apply `.btn-download` from `DownloadControls.css`.
2. **In `PubmedSearch.jsx`:**
   - Update the bulk-save handler to map each selected article into `{ filename, content }`, using the exact same `index.js` filename builder.
   - Pass the array to `createResearchZipBlob(fileEntries)` (which nests all files inside `research/`).
   - Download the resulting ZIP via `triggerDeviceDownload(zipBlob, 'research.zip', false)`.
   - Use React 19 `useTransition` for compression progress states and apply `.btn-download--bulk` from `DownloadControls.css`.

---

## Verification Checklist
- [ ] Run the build (`npm run build`) to confirm zero syntax or bundling errors on Node v24.11.0.
- [ ] Verify that `index.js`, `AbstractView.jsx`, and `PubmedSearch.jsx` produce identical `.txt` filenames for any given PubMed article.
- [ ] Verify that inspecting the generated `research.zip` lists every entry under the `research/` path (e.g., `research/<filename>.txt`).
- [ ] Confirm no external ZIP libraries were added to `package.json`.