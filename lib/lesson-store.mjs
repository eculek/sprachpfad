import { readState } from './local-store.mjs';
import { parseBackup } from './backup.mjs';
import { applyAction, migrateStudyHistory, questionSnapshot } from './learning.mjs';

export function prepareHistory(state) {
  migrateStudyHistory(state);
  for (const session of state.sessions) {
    for (const result of session.results) {
      if (!result.question) {
        result.question = questionSnapshot(session, result.index);
        result.reconstructed = true;
      }
    }
  }
  return state;
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('sprachpfad-lessons', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('progress');
      request.result.createObjectStore('lessons');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(Error('Das lokale Antwortarchiv konnte nicht geöffnet werden.'));
  });
}

// Keep progress and the changed lesson in one transaction. Numerical keys
// retain the original lesson order, including paused lessons.
async function transaction(current, change, replace = false) {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(['progress', 'lessons'], 'readwrite');
      const progress = tx.objectStore('progress');
      const lessons = tx.objectStore('lessons');
      let next;
      let failure;
      tx.oncomplete = () => resolve(next);
      tx.onabort = () =>
        reject(failure ?? Error('Speichern fehlgeschlagen. Prüfe den freien Gerätespeicher.'));
      const request = progress.get('state');
      request.onsuccess = () => {
        try {
          const saved = request.result;
          if (!current && saved) {
            const all = lessons.getAll();
            all.onsuccess = () => {
              next = { ...saved, sessions: all.result };
            };
            return;
          }
          if (current && saved?.revision !== current.revision)
            throw Error('Der Lernstand hat sich geändert. Bitte lade die Seite neu.');
          next = current ? change() : prepareHistory(readState());
          if (current) next.revision = current.revision + 1;
          const { sessions, ...metadata } = next;
          if (replace) lessons.clear();
          sessions.forEach((session, index) => {
            if (replace || current?.sessions[index] !== session) lessons.put(session, index);
          });
          progress.put(metadata, 'state');
        } catch (error) {
          failure = error;
          tx.abort();
        }
      };
    });
  } finally {
    db.close();
  }
}

export const loadProgress = () => transaction(null);
export const saveAction = (current, action) =>
  transaction(current, () => applyAction(current, action));
export const importProgress = (current, raw) => {
  const backup = prepareHistory(parseBackup(raw));
  return transaction(current, () => backup, true);
};
