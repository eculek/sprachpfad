import { useState } from 'react';
import AnswerArchive from './answer-archive';
import {
  aiSettingsKey,
  aiTokenKey,
  readAiSettings,
  requestAi,
  safeEndpoint,
} from '@/lib/ai-client.mjs';
import {
  errorLabels,
  findItem,
  isScored,
  patterns as learningPatterns,
  questionFor,
} from '@/lib/learning.mjs';
import { coolingPatterns } from '@/lib/focus-history.mjs';
import { writingStructure } from '@/lib/writing-transfer.mjs';

const dateLabel = new Intl.DateTimeFormat('de-DE', {
  dateStyle: 'medium',
  timeZone: 'Europe/Berlin',
});
const displayDay = (day) => dateLabel.format(new Date(day + 'T12:00:00Z'));

function probeBlock(probes) {
  const hits = probes.filter((probe) => probe.correct).length;
  const interval =
    probes.length === 1
      ? displayDay(probes[0].day)
      : [displayDay(probes[0].day), displayDay(probes.at(-1).day)].join(' bis ');
  return { hits, interval };
}

function ProbeHistory({ profile }) {
  const rows = Object.entries(profile.patterns ?? {})
    .filter(([id, record]) => learningPatterns[id] && record.probes?.length)
    .sort(([, a], [, b]) => b.probes.at(-1).day.localeCompare(a.probes.at(-1).day));
  const cooling = new Set(coolingPatterns(profile));
  return (
    <details className="parent-section" open>
      <summary>Verlauf der kurzen Lernchecks</summary>
      <p>Pro Schwerpunkt zählt an jedem Übungstag höchstens ein erster Versuch ohne Hilfe.</p>
      {!rows.length && (
        <p>Nach den ersten abgeschlossenen Tageslektionen siehst du hier die Lernchecks.</p>
      )}
      {rows.map(([id, record]) => {
        const recent = record.probes.slice(-10);
        const earlier = record.probes.slice(-20, -10);
        const current = probeBlock(recent);
        const previous = earlier.length ? probeBlock(earlier) : null;
        const event = profile.interventions?.[id];
        const difference =
          earlier.length === 10 && recent.length === 10
            ? (current.hits - previous.hits) * 10
            : null;
        return (
          <div className="probe-row" key={id}>
            <strong>{learningPatterns[id].title}</strong>
            <small>
              {id === 'kasus-verstehen'
                ? 'Verstehen · Auswahlantworten'
                : 'Selbst formulierte Antworten'}
            </small>
            <div className="probe-results">
              <span>
                Zuletzt{' '}
                <b>
                  {current.hits} von {recent.length}
                </b>
                <small>{current.interval}</small>
              </span>
              {previous && (
                <span>
                  Davor{' '}
                  <b>
                    {previous.hits} von {earlier.length}
                  </b>
                  <small>{previous.interval}</small>
                </span>
              )}
            </div>
            {difference !== null && (
              <small>
                {difference === 0
                  ? 'Gleiche Trefferquote'
                  : `Veränderung um ${difference > 0 ? '+' : ''}${difference} Prozentpunkte`}
              </small>
            )}
            {event && (
              <p className="parent-intervention">
                Vom {displayDay(event.fromDay)} bis {displayDay(event.lastProbeDay)} waren{' '}
                {event.correct} von 5 Lernchecks richtig.{' '}
                {cooling.has(id)
                  ? 'In den nächsten Tageslektionen kommen andere Schwerpunkte dran. Dieses Muster bleibt in einer Vergleichsaufgabe dabei.'
                  : 'Die App übt dieses Muster bei der Rückkehr mit einer anderen Aufgabenform.'}
              </p>
            )}
          </div>
        );
      })}
    </details>
  );
}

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
      counted.filter((attempt) => !attempt.possibleVariant && attempt.issueCodes?.includes(code))
        .length,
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
    .slice(0, 20)
    .map(({ session, result }) => {
      const target = session.queue[result.index]?.taskPattern;
      return { session, result, target, structure: writingStructure(target, result.response) };
    });
  const variantCount = counted.filter((attempt) => attempt.possibleVariant).length;
  const writingChecks = texts.filter(({ structure }) => structure !== null);

  async function chooseFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    setPending(null);
    if (!file) return;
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
      <AnswerArchive profile={profile} sessions={sessions} />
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
        {variantCount > 0 && (
          <p className="muted">{variantCount} mögliche Sprachvarianten ohne Bewertung.</p>
        )}
      </details>
      <ProbeHistory profile={profile} />
      <details className="parent-section">
        <summary>Eigene Texte gemeinsam ansehen</summary>
        {writingChecks.length > 0 && (
          <p>
            In {writingChecks.filter(({ structure }) => structure).length} von{' '}
            {writingChecks.length} jüngeren Texten mit Zielstruktur hat die App ein passendes
            Formmerkmal erkannt. Das ist ein Anhaltspunkt für die gemeinsame Durchsicht.
          </p>
        )}
        {texts.map(({ session, result, target, structure }) => {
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
              {structure !== null && (
                <p className="muted">
                  {learningPatterns[target].title} ·{' '}
                  {structure
                    ? 'Formmerkmal erkannt'
                    : 'Kein eindeutiges Formmerkmal gefunden. Prüft die Form gemeinsam.'}
                </p>
              )}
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
