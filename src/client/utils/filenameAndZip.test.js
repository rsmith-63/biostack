import { describe, it, expect } from 'vitest';
import { buildArticleFilename, formatArticleText } from '../../utils/filenameBuilder.js';
import { createResearchZipBlob } from '../../utils/zipStreamBuilder.js';

describe('filenameBuilder', () => {
  it('should build filename correctly with standard article data', () => {
    const article = {
      pmid: '12345678',
      title: 'A Study on CRISPR-Cas9 in Human Cells: Innovations and Outcomes',
    };
    const filename = buildArticleFilename(article);
    expect(filename).toBe('PMID_12345678_A_Study_on_CRISPR_Cas9_in_Huma.txt');
    expect(filename.startsWith('PMID_12345678_')).toBe(true);
    expect(filename.endsWith('.txt')).toBe(true);
  });

  it('should handle missing pmid and title gracefully with defaults', () => {
    const filename = buildArticleFilename({});
    expect(filename).toBe('PMID_unknown_article.txt');
  });

  it('should sanitize special characters in title', () => {
    const article = {
      pmid: '999',
      title: 'Test/Title: With? [Special] & Characters!',
    };
    const filename = buildArticleFilename(article);
    expect(filename).toBe('PMID_999_Test_Title__With___Special____.txt');
  });

  it('should format article text properly', () => {
    const article = {
      pmid: '12345',
      title: 'Test Title',
      authors: ['Alice Smith', 'Bob Jones'],
      journal: 'Nature',
      pubDate: '2025 Jan',
      abstract: 'This is the abstract text.',
    };
    const content = formatArticleText(article);
    expect(content).toContain('TITLE: Test Title');
    expect(content).toContain('AUTHORS: Alice Smith, Bob Jones');
    expect(content).toContain('JOURNAL: Nature');
    expect(content).toContain('DATE: 2025 Jan');
    expect(content).toContain('PMID: 12345');
    expect(content).toContain('ABSTRACT:\nThis is the abstract text.');
  });
});

describe('zipStreamBuilder', () => {
  it('should create a valid zip blob with research/ folder prefix for all files', async () => {
    const files = [
      { filename: 'PMID_123_article1.txt', content: 'Sample content 1' },
      { filename: 'research/PMID_456_article2.txt', content: 'Sample content 2' },
      { filename: '/PMID_789_article3.txt', content: 'Sample content 3' },
    ];

    const blob = await createResearchZipBlob(files);
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe('application/zip');
    expect(blob.size).toBeGreaterThan(0);

    // Read the blob buffer and inspect Central Directory entries
    const arrayBuffer = await blob.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    const view = new DataView(arrayBuffer);

    // Scan for Central Directory file headers (signature: 0x02014b50)
    const centralFilePaths = [];
    for (let i = 0; i <= bytes.length - 4; i++) {
      if (view.getUint32(i, true) === 0x02014b50) {
        const nameLen = view.getUint16(i + 28, true);
        const nameBytes = bytes.slice(i + 46, i + 46 + nameLen);
        const decodedName = new TextDecoder().decode(nameBytes);
        centralFilePaths.push(decodedName);
      }
    }

    expect(centralFilePaths).toHaveLength(3);
    for (const path of centralFilePaths) {
      expect(path.startsWith('research/')).toBe(true);
      expect(path.endsWith('.txt')).toBe(true);
    }

    expect(centralFilePaths).toEqual([
      'research/PMID_123_article1.txt',
      'research/PMID_456_article2.txt',
      'research/PMID_789_article3.txt',
    ]);
  });
});
