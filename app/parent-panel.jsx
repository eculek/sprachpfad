import { useState } from 'react';
import {
  aiSettingsKey,
  aiTokenKey,
  readAiSettings,
  requestAi,
  safeEndpoint,
} from '@/lib/ai-client.mjs';
import { errorLabels, findItem, isScored, questionFor } from '@/lib/learning.mjs';

export default function ParentPanel({
  profile,
  sessions,
  onReview,
  onRestore,
  onExport,
  onReadability,
  readable,
}) {
  const configured = readAiSettings();
  const [url, setUrl] = useState(configured?.url ?? '');
  const [token, setToken] = useState('');
  const [enabled, setEnabled] = useState(!!configured?.profiles?.includes(profile.id));
  const [pending, setPending] = useState(null);
  const [notice, setNotice] = useState('');
  const [testing, setTesting] = useState(false);
  const resultList = sessions.flatMap((session) => session.results);
  const counted = resultList.filter((attempt) => !attempt.retry && attempt.format !== 'choice');
  const patterns = Object.entries(errorLabels)
    .map(([code, label]) => [
      label,
      counted.filter((attempt) => attempt.issueCodes?.includes(code)).length,
    ])
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1]);
  const texts = sessions
    .flatMap((session) =>
      session.results
        .filter((result) => !isScored(result) && findItem(result.itemId)?.type === 'writing')
        .map((result) => ({ session, result })),
    )
    .reverse()
    .slice(0, 20);

  async function chooseFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    setPending(null);
    if (!file) return;
    if (file.size > 3000000) {
      setNotice('Die Sicherungsdatei ist zu groß.');
      return;
    }
    try {
      setPending(await file.text());
      setNotice('');
    } catch {
      setNotice('Die Datei konnte nicht gelesen werden.');
    }
  }

  async function restore() {
    try {
      await onRestore(pending);
      setPending(null);
      setNotice('Sicherung geladen.');
    } catch (error) {
      setNotice(error.message);
    }
  }

  function saveAi() {
    if (!url.trim()) {
      localStorage.removeItem(aiSettingsKey);
      sessionStorage.removeItem(aiTokenKey);
      setEnabled(false);
      return null;
    }
    const endpoint = safeEndpoint(url.trim());
    const old = readAiSettings();
    if (old?.url !== endpoint || (!token.trim() && !sessionStorage.getItem(aiTokenKey))) {
      if (token.trim().length < 24)
        throw Error('Gib den Zugangscode mit mindestens 24 Zeichen ein.');
      sessionStorage.removeItem(aiTokenKey);
    }
    if (token.trim()) {
      if (token.trim().length < 24) throw Error('Der Zugangscode ist zu kurz.');
      sessionStorage.setItem(aiTokenKey, token.trim());
    }
    const profiles = new Set(old?.url === endpoint ? old.profiles : []);
    if (enabled) profiles.add(profile.id);
    else profiles.delete(profile.id);
    const next = { url: endpoint, profiles: [...profiles] };
    localStorage.setItem(aiSettingsKey, JSON.stringify(next));
    setToken('');
    return next;
  }

  async function testAi() {
    setTesting(true);
    try {
      const settings = saveAi();
      const result = await requestAi(settings, 'demo');
      setNotice(
        result?.demo
          ? 'KI-Verbindung geprüft. Es wurde eine erfundene Antwort verwendet.'
          : 'Kein Testresultat. Prüfe Adresse, Zugangscode und Serverkonfiguration.',
      );
    } catch (error) {
      setNotice(error.message);
    } finally {
      setTesting(false);
    }
  }

  return (
    <section className="side-card parent-panel">
      <h2>Für Eltern</h2>
      <details open className="parent-section">
        <summary>Fehlermuster bei {profile.name}</summary>
        {patterns.length ? (
          <ul>
            {patterns.map(([label, count]) => (
              <li key={label}>
                {label} · {count}×
              </li>
            ))}
          </ul>
        ) : (
          <p>
            Nach den ersten bewerteten Schreibantworten erscheinen hier die beobachteten Fehler.
          </p>
        )}
        <p className="muted">
          Auswertung der gespeicherten ersten Versuche. Die Einordnung dient der Übungsplanung.
        </p>
      </details>
      <details className="parent-section">
        <summary>Eigene Texte gemeinsam ansehen</summary>
        {texts.map(({ session, result }) => {
          const question = questionFor(session.queue[result.index]);
          return (
            <details key={session.id + ':' + result.index} className="text-record">
              <summary>
                {session.day} ·{' '}
                {result.review === 'reviewed'
                  ? 'Gemeinsam geprüft'
                  : result.review === 'practice'
                    ? 'Weiter üben'
                    : 'Text ansehen'}
              </summary>
              <p>{question.prompt}</p>
              <blockquote>{result.response}</blockquote>
              <ul>
                {question.checks.map((check, i) => (
                  <li key={check}>
                    {check}
                    {result.checks?.[i] ? ' ✓' : ''}
                  </li>
                ))}
              </ul>
              <button
                className="secondary"
                onClick={() => onReview(session.id, result.index, 'reviewed')}
              >
                Gemeinsam geprüft
              </button>
              <button
                className="text-button"
                onClick={() => onReview(session.id, result.index, 'practice')}
              >
                Weiter üben
              </button>
            </details>
          );
        })}
        {!texts.length && <p>Hier erscheinen später die gespeicherten Texte.</p>}
      </details>
      <details className="parent-section">
        <summary>Darstellung und Datensicherung</summary>
        <label>
          <input
            type="checkbox"
            checked={readable}
            onChange={(event) => onReadability(event.target.checked)}
          />{' '}
          Größere Schrift und mehr Zeilenabstand
        </label>
        <div className="row-actions">
          <button className="secondary" onClick={onExport}>
            Lernstand exportieren
          </button>
          <label className="backup-input">
            Sicherung auswählen
            <input type="file" accept=".json,application/json" onChange={chooseFile} />
          </label>
        </div>
        {pending && (
          <div className="notice">
            <p>
              Die Sicherung ersetzt die beiden aktuellen Lernstände auf diesem Gerät. Exportiere
              vorher eine Kopie, wenn du sie behalten willst.
            </p>
            <button className="secondary" onClick={restore}>
              Sicherung wiederherstellen
            </button>
            <button className="text-button" onClick={() => setPending(null)}>
              Abbrechen
            </button>
          </div>
        )}
      </details>
      <details className="parent-section">
        <summary>Optionale KI-Auswertung</summary>
        <p>
          Für kurze Grammatikantworten und die Wahl des nächsten Schwerpunkts. Die reguläre
          Tageslektion funktioniert auch ohne Verbindung.
        </p>
        <label htmlFor="ai-url">Adresse des eigenen Servers</label>
        <input
          id="ai-url"
          type="url"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder="https://…"
        />
        <label htmlFor="ai-token">Zugangscode für Sprachpfad</label>
        <input
          id="ai-token"
          type="password"
          value={token}
          onChange={(event) => setToken(event.target.value)}
          autoComplete="off"
        />
        <p className="muted">
          Der Zugangscode gilt in diesem Tab. Der OpenAI-Schlüssel gehört auf den Server.
        </p>
        <label>
          <input
            type="checkbox"
            checked={enabled}
            onChange={(event) => setEnabled(event.target.checked)}
          />{' '}
          KI für {profile.name} aktivieren
        </label>
        <p className="muted">
          Aktiviere echte Lerndaten erst nach Prüfung der Anbieterbedingungen. Die Schnittstelle
          startet im Demomodus.
        </p>
        <div className="row-actions">
          <button
            className="secondary"
            disabled={testing}
            onClick={() => {
              try {
                saveAi();
                setNotice('Einstellungen gespeichert.');
              } catch (error) {
                setNotice(error.message);
              }
            }}
          >
            Einstellungen speichern
          </button>
          <button className="text-button" disabled={testing || !url.trim()} onClick={testAi}>
            Mit einem Beispiel testen
          </button>
        </div>
      </details>
      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
    </section>
  );
}
