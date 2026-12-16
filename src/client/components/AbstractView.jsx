import React, { useRef, useState, useEffect, useTransition } from 'react';
import { useNativeSpeech } from '../hooks/useNativeSpeech';
import { getActiveLanguage } from '../utils/languageDetection';
import VoiceSettings from '../components/VoiceSettings';
import { buildArticleFilename, formatArticleText } from '../../utils/filenameBuilder';
import { triggerDeviceDownload } from '../../utils/downloadDispatcher';
import '../styles/DownloadControls.css';

let globalActiveVoiceId = null;

const AbstractView = ({ article, onSave, saving }) => {
  const [isPending, startTransition] = useTransition();
  const abstractText = article?.abstract || 'No abstract available.';
  const title = article?.title || 'Untitled';
  const pubmedId = article?.pmid;
  const contentRef = useRef(null);

  // Initial state check from the backend article payload
  const [hasStructure, setHasStructure] = useState(!!article?.is3DViewerEligible);
  const [structureData, setStructureData] = useState(null);
  
  // Track whether the asynchronous rehydration is actively working
  const [isRehydrating, setIsRehydrating] = useState(true);

    useEffect(() => {
  let isMounted = true;

  // Reset states cleanly when pubmedId changes
  setStructureData(null);

  // If the article isn't eligible, short-circuit immediately
  if (!article?.is3DViewerEligible || !pubmedId) {
    setHasStructure(false);
    setIsRehydrating(false);
    return;
  }

  // If it is eligible, start rehydrating and fetch data
  setIsRehydrating(true);
  setHasStructure(true);

  fetch(`/api/structure/${pubmedId}`)
    .then(res => {
      if (!res.ok) throw new Error('Network error');
      return res.json();
    })
    .then(result => {
      if (!isMounted) return;
      
      const isValidData = result.data && (result.data.url || (Array.isArray(result.data) && result.data.length > 0));
      
      if (isValidData) {
        setStructureData(result.data);
        setHasStructure(true);
      } else {
        setHasStructure(false);
      }
    })
    .catch((err) => {
      console.error("Structure fetch failed:", err);
      if (isMounted) {
        setHasStructure(false);
      }
    })
    .finally(() => {
      if (isMounted) {
        setIsRehydrating(false);
      }
    });

  return () => {
    isMounted = false;
  };
  // improved dependencies to eliminate looping render cycles
}, [pubmedId, article?.is3DViewerEligible]); 


  const targetLanguage = getActiveLanguage();
  const [localIsSpeaking, setLocalIsSpeaking] = useState(false);
  const { speak, stop, isSpeaking } = useNativeSpeech(targetLanguage);

  useEffect(() => {
    if (!isSpeaking && globalActiveVoiceId === pubmedId) {
      globalActiveVoiceId = null;
      window.dispatchEvent(new Event('abstract-speech-sync'));
    }
    const handleSync = () => setLocalIsSpeaking(globalActiveVoiceId === pubmedId);
    window.addEventListener('abstract-speech-sync', handleSync);
    return () => window.removeEventListener('abstract-speech-sync', handleSync);
  }, [isSpeaking, pubmedId]);

  const handleSpeak = () => {
    const textToRead = contentRef.current ? contentRef.current.innerText : abstractText;
    globalActiveVoiceId = pubmedId;
    window.dispatchEvent(new Event('abstract-speech-sync'));
    speak(textToRead);
  };

  const handleStop = () => {
    globalActiveVoiceId = null;
    window.dispatchEvent(new Event('abstract-speech-sync'));
    stop();
  };

  const handleLaunchViewer = () => {
    // If clicking is allowed, structureData is fully locked and populated
    if (!structureData) return;
    
    sessionStorage.setItem(`structure_${pubmedId}`, JSON.stringify(structureData));
    window.open(`/viewer/${pubmedId}`, '_blank');
  };

  const handleDownload = () => {
    startTransition(async () => {
      const filename = buildArticleFilename(article);
      const content = formatArticleText(article);
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      await triggerDeviceDownload(blob, filename, false);
    });
  };

  return (
    <section className="abstract-card">
      <div className="abstract-header notranslate">
        {title && <h2 className="abstract-title" key={`title-${targetLanguage}`}><span>{title}</span></h2>}
        <div className="speech-controls" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button 
            className="btn-download" 
            onClick={handleDownload} 
            disabled={isPending}
          >
            <span className="icon">💾</span> <span>{isPending ? 'Downloading...' : 'Download TXT'}</span>
          </button>

          {!localIsSpeaking ? (
            <button className="speech-btn play" onClick={handleSpeak}>
              <span className="icon">▶</span> <span>Play ({targetLanguage.toUpperCase()})</span>
            </button>
          ) : (
            <button className="speech-btn stop" onClick={handleStop}>
              <span className="icon">■</span> <span>Stop</span>
            </button>
          )}
          
          {hasStructure && (
            <button 
              className={`speech-btn viewer ${isRehydrating ? 'loading' : 'ready'}`}
              onClick={handleLaunchViewer} 
              disabled={isRehydrating}
              style={{
                opacity: isRehydrating ? 0.7 : 1,
                cursor: isRehydrating ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              {isRehydrating ? (
                <>
                  <span className="icon">⏳</span> <span>...loading 3D info</span>
                </>
              ) : (
                <>
                  <span className="icon">🧬</span> <span>3D Viewer</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
      <VoiceSettings initialOpen={false} />
      <div className="abstract-body" key={`body-${targetLanguage}`} ref={contentRef}>
        <p><span>{abstractText}</span></p>
      </div>
    </section>
  );
};

export default AbstractView;
