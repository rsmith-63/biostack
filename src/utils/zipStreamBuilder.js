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

  // Filter out any files from prompts directory or nested zip files
  const validFiles = (files || []).filter(file => {
    const name = (file.filename || '').toLowerCase();
    if (name.includes('prompts') || name.endsWith('.zip') || name.includes('research.zip')) {
      return false;
    }
    return true;
  });

  for (const file of validFiles) {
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
