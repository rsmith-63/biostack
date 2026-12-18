/**
 * Builds a consistent .txt filename for a PubMed article.
 * @param {Object} article
 * @returns {string}
 */
export function buildArticleFilename(article) {
  const { pmid, title } = article || {};
  const sanitizedTitle = (title || 'article').substring(0, 30).replace(/[^a-z0-9]/gi, '_');
  return `PMID_${pmid || 'unknown'}_${sanitizedTitle}.txt`;
}

/**
 * Formats a PubMed article into standard text content.
 * @param {Object} article
 * @returns {string}
 */
export function formatArticleText(article) {
  const { pmid, title, authors, journal, pubDate, abstract } = article || {};
  const formattedAuthors = Array.isArray(authors) ? authors.join(', ') : (authors || 'N/A');
  return `
TITLE: ${title || 'Untitled'}
AUTHORS: ${formattedAuthors}
JOURNAL: ${journal || 'N/A'}
DATE: ${pubDate || 'N/A'}
PMID: ${pmid || 'N/A'}

ABSTRACT:
${abstract || 'No abstract available.'}
  `.trim();
}
