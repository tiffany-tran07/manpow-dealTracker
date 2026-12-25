import { useEffect, useRef, useState } from 'react';
import { buildStageVisits, stages } from '@/lib/logic.js';
import { plural, shortDate, shortDateTime } from '@/lib/format.js';
import { Button } from './ui.js';

const isNote = (entry) => entry.type === 'note' || entry.type === 'contact';
const dayOf = (value) => (value ? shortDate(String(value).slice(0, 10)) : '');

function visitDates(visit) {
  const start = dayOf(visit.startAt);
  const end = dayOf(visit.endAt);
  if (!start) return 'No date';
  return end && end !== start ? `${start} – ${end}` : start;
}

function visibleVisits(visits, mode, stageFilter) {
  return visits
    .map((visit) => ({
      ...visit,
      shown: mode === 'notes' ? visit.entries.filter(isNote) : visit.entries
    }))
    .filter((visit) => (stageFilter === 'all' || visit.stage === stageFilter) && (mode === 'all' || visit.shown.length))
    .reverse();
}

const MAX_PHOTO_BYTES = 15 * 1024 * 1024;
const MAX_PHOTO_SIDE = 1280;

// Reads a camera or file image and shrinks it to a small JPEG data URL so the
// note stays light in the local database.
function photoToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that photo.'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('Could not read that photo.'));
      image.onload = () => {
        const scale = Math.min(1, MAX_PHOTO_SIDE / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// Always-visible note box. Each note stores date, time, author and the
// current stage visit. Text can be typed or spoken, and a photo can be added
// from the camera or from files.
export function NoteComposer({ deal, canNote, run }) {
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState(null);
  const [saving, setSaving] = useState(false);
  const [listening, setListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [speechError, setSpeechError] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const recognitionRef = useRef(null);

  useEffect(() => {
    setSpeechSupported(Boolean(window.SpeechRecognition || window.webkitSpeechRecognition));
    return () => { recognitionRef.current?.stop(); };
  }, []);

  if (!canNote) return null;

  const stopSpeech = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  const toggleSpeech = () => {
    if (listening) {
      stopSpeech();
      return;
    }
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) return;
    setSpeechError('');
    const recognition = new Recognition();
    recognition.lang = navigator.language || 'en-US';
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      let transcript = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        if (event.results[index].isFinal) transcript += event.results[index][0].transcript;
      }
      const spoken = transcript.trim();
      if (!spoken) return;
      setNote((current) => `${current}${current && !/\s$/.test(current) ? ' ' : ''}${spoken}`);
    };
    recognition.onerror = (event) => {
      if (event.error !== 'aborted' && event.error !== 'no-speech') setSpeechError('Voice input stopped. Try again.');
      setListening(false);
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch (error) {
      setSpeechError('Voice input could not start.');
    }
  };

  const choosePhoto = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setPhotoError('');
    if (!file.type.startsWith('image/')) {
      setPhotoError('Choose an image file.');
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoError('That photo is too large.');
      return;
    }
    setPhotoBusy(true);
    try {
      setPhoto(await photoToDataUrl(file));
    } catch (error) {
      setPhotoError(error.message);
    } finally {
      setPhotoBusy(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    const body = note.trim();
    if ((!body && !photo) || saving || photoBusy) return;
    if (listening) stopSpeech();
    setSaving(true);
    const ok = await run('add-note', { note: body, image: photo }, 'Note saved');
    setSaving(false);
    if (ok) {
      setNote('');
      setPhoto(null);
      setSpeechError('');
      setPhotoError('');
    }
  };

  return (
    <form className="note-composer" onSubmit={submit}>
      <label htmlFor="deal-note">New note</label>
      <div className="note-composer-row">
        <textarea id="deal-note" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Write or speak a note…" rows={2} />
        <Button type="submit" disabled={(!note.trim() && !photo) || saving || photoBusy}>{saving ? 'Saving…' : 'Save'}</Button>
      </div>
      <div className="note-tools">
        <button
          type="button"
          className={`note-tool ${listening ? 'active' : ''}`}
          onClick={toggleSpeech}
          disabled={!speechSupported}
          aria-label={listening ? 'Stop listening' : 'Speak note'}
          title={speechSupported ? (listening ? 'Stop listening' : 'Speak note') : 'Voice input is not supported in this browser.'}
        >
          {listening ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0" /><path d="M12 18v3" /><path d="M8 21h8" /></svg>
          )}
        </button>
        <label className="note-tool" title="Take a picture">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" /><circle cx="12" cy="13.5" r="3.2" /></svg>
          <span className="visually-hidden">Take a picture</span>
          <input className="visually-hidden" type="file" accept="image/*" capture="environment" onChange={choosePhoto} disabled={photoBusy} aria-label="Take a picture" />
        </label>
        <label className="note-tool" title="Choose a file">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 16V4" /><path d="m7 9 5-5 5 5" /><path d="M5 16v3h14v-3" /></svg>
          <span className="visually-hidden">Choose a file</span>
          <input className="visually-hidden" type="file" accept="image/*" onChange={choosePhoto} disabled={photoBusy} aria-label="Choose a file" />
        </label>
        {listening && <span className="note-tool-status" role="status">Listening…</span>}
        {photoBusy && <span className="note-tool-status" role="status">Preparing photo…</span>}
        {photo && <button type="button" className="text-link note-tool-remove" onClick={() => setPhoto(null)}>Remove photo</button>}
      </div>
      {speechError && <div className="form-error" role="alert">{speechError}</div>}
      {photoError && <div className="form-error" role="alert">{photoError}</div>}
      {photo && <img className="note-photo-preview" src={photo} alt="Photo to attach to this note" />}
    </form>
  );
}

// Collapsible deal history grouped by stage visit, newest visit first.
export function DealHistory({ deal }) {
  const visits = buildStageVisits(deal);
  const currentIndex = visits[visits.length - 1].index;
  const [historyOpen, setHistoryOpen] = useState(true);
  const [mode, setMode] = useState('all');
  const [stageFilter, setStageFilter] = useState('all');
  const [openVisit, setOpenVisit] = useState(currentIndex);

  // A stage move makes the new visit current and the only open block.
  useEffect(() => {
    setOpenVisit(currentIndex);
    setStageFilter('all');
  }, [currentIndex]);

  const present = new Set(visits.map((visit) => visit.stage));
  const stageOptions = [...stages.filter((stage) => present.has(stage)), ...[...present].filter((stage) => !stages.includes(stage))];
  const shown = visibleVisits(visits, mode, stageFilter);

  const changeMode = (next) => {
    setMode(next);
    setOpenVisit(visibleVisits(visits, next, stageFilter)[0]?.index ?? null);
  };
  const changeStage = (next) => {
    setStageFilter(next);
    setOpenVisit(visibleVisits(visits, mode, next)[0]?.index ?? null);
  };
  const toggleVisit = (index) => setOpenVisit(openVisit === index ? null : index);

  return (
    <section className="drawer-section deal-history" aria-labelledby="history-heading">
      <div className="history-head">
        <h3 id="history-heading">Deal history</h3>
        <button type="button" className="text-link history-toggle" onClick={() => setHistoryOpen((value) => !value)} aria-expanded={historyOpen}>
          {historyOpen ? 'Hide' : 'Show'}
        </button>
      </div>
      {historyOpen && (
        <>
          <div className="history-toolbar">
            <div className="action-tabs" role="tablist" aria-label="History filter">
              <button type="button" role="tab" aria-selected={mode === 'all'} className={mode === 'all' ? 'active' : ''} onClick={() => changeMode('all')}>All</button>
              <button type="button" role="tab" aria-selected={mode === 'notes'} className={mode === 'notes' ? 'active' : ''} onClick={() => changeMode('notes')}>Notes</button>
            </div>
            <label className="history-stage-filter">
              Stage
              <select value={stageFilter} onChange={(event) => changeStage(event.target.value)}>
                <option value="all">All stages</option>
                {stageOptions.map((stage) => <option key={stage} value={stage}>{stage}</option>)}
              </select>
            </label>
          </div>
          <div className="visit-list">
            {shown.map((visit) => {
              const open = openVisit === visit.index;
              return (
                <div className={`visit-block ${open ? 'open' : ''}`} key={visit.index}>
                  <button type="button" className="visit-head" onClick={() => toggleVisit(visit.index)} aria-expanded={open}>
                    <span className="visit-title">
                      <strong>{visit.stage}</strong>
                      {visit.repeat > 1 && <span className="visit-repeat">{visit.repeatLabel}</span>}
                    </span>
                    <span className="visit-meta">
                      <span>{visitDates(visit)}</span>
                      <span>{visit.noteCount} {plural(visit.noteCount, 'note')}</span>
                      {visit.isCurrent && <span>Current</span>}
                    </span>
                    {visit.reason && <span className="visit-reason">Reason: {visit.reason}</span>}
                  </button>
                  {open && (
                    <div className="visit-entries">
                      {visit.shown.length
                        ? visit.shown.map((entry) => (
                          <div className="timeline-item" key={entry.id}>
                            <span className="timeline-dot" />
                            <div className="timeline-copy">
                              {entry.body && <strong>{entry.body}</strong>}
                              {entry.image && (
                                <a className="note-photo-link" href={entry.image} target="_blank" rel="noreferrer">
                                  <img className="note-photo" src={entry.image} alt={`Photo attached by ${entry.author}`} loading="lazy" />
                                </a>
                              )}
                              <span>{entry.author} · {shortDateTime(entry.createdAt)}</span>
                            </div>
                          </div>
                        ))
                        : <div className="subhead">No notes.</div>}
                    </div>
                  )}
                </div>
              );
            })}
            {!shown.length && <div className="subhead">No matches.</div>}
          </div>
        </>
      )}
    </section>
  );
}
