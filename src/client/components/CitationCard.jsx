import React, { useState, useTransition } from 'react';
import Tooltip from './Tooltip';
import AbstractView from './AbstractView';
import { getActiveLanguage } from '../utils/languageDetection';
import { buildArticleFilename, formatArticleText } from '../../utils/filenameBuilder';
import { triggerDeviceDownload } from '../../utils/downloadDispatcher';
import '../styles/DownloadControls.css';

export default function CitationCard({ article }) {
  const [isDownloading, startDownloadTransition] = useTransition();
  const {
    pmid,
    title,
    authors,
    journal,
    pubDate,
    abstract
  } = article;

  const targetLanguage = getActiveLanguage();
  const pubmedUrl = pmid ? `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` : '#';
  
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState(null);

  // Function to handle the server-side "Save" action
  const handleSave = async () => {
    setSaving(true);
    setSaveMessage(null);
    try {
      const response = await fetch('/api/pubmed/bulk-save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ articles: [article] })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Error saving article');

      setSaveMessage('Saved to Research Folder!');
      setTimeout(() => setSaveMessage(null), 3000);
    } catch (err) {
      console.error('Save error:', err);
      alert('Failed to save: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = () => {
    startDownloadTransition(async () => {
      const filename = buildArticleFilename(article);
      const content = formatArticleText(article);
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      await triggerDeviceDownload(blob, filename, false);
    });
  };

  return (
    <div className="citation-card" key={`card-${pmid || title}-${targetLanguage}`}>
      <h3>
        <Tooltip text="view full article at NIH">
          <a href={pubmedUrl} target="_blank" rel="noopener noreferrer">
            <span key={`title-${targetLanguage}`}>{title || 'Untitled Publication'}</span>
          </a>
        </Tooltip>
      </h3>
      
      <p className="authors">
        <strong className="notranslate">Authors:</strong> <span key={`authors-${targetLanguage}`}>{Array.isArray(authors) ? authors.join(', ') : (authors || 'N/A')}</span>
      </p>
      
      <p className="meta">
        <em key={`journal-${targetLanguage}`}>{journal || 'Unknown Journal'}</em> | <span key={`date-${targetLanguage}`}>{pubDate || 'Unknown Date'}</span> | <strong className="notranslate">PMID:</strong> <span className="notranslate">{pmid || 'N/A'}</span>
      </p>

      <div className="action-row">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <button onClick={handleSave} disabled={saving} className="btn-save notranslate">
            <span>{saving ? '⏳ Saving...' : '💾 Save to Server'}</span>
          </button>
          
          <button 
            onClick={handleDownload} 
            disabled={isDownloading} 
            className="btn-download notranslate"
            style={{ minHeight: '38px', padding: '0.4rem 0.8rem' }}
          >
            <span>{isDownloading ? '⏳ Downloading...' : '📥 Download TXT'}</span>
          </button>

          {saveMessage && <span className="success-text" style={{ fontSize: '0.8rem' }}>{saveMessage}</span>}
        </div>
        
        {abstract && (
          <details className="abstract-details">
            <summary className="abstract-summary notranslate">
              <Tooltip 
                maxWidth="360px"
                text="View the NCBI abstract, save or listen to the abstract in your chosen language, and view the associated 3D protein structure (if available)."
              >
                <span className="abstract-summary-label">View Abstract</span>
              </Tooltip>
              <span className="abstract-summary-icon" aria-hidden="true"></span>
            </summary>
            <div className="abstract-content">
              <div className="abstract-container">
                <AbstractView 
                  article={article} 
                  onSave={handleSave}
                  saving={saving}
                />
              </div>
            </div>
          </details>
        )}
      </div>
    </div>
  );
}
