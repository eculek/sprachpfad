import { useMemo, useState } from 'react';
import { answerCsv, archiveRows } from '@/lib/answer-archive.mjs';
import { dayKey, skills } from '@/lib/learning.mjs';

function download(profile, rows) {
  const file = new Blob([answerCsv(profile, rows)], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = `sprachpfad-antworten-${profile.id}-${dayKey()}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}

function Answer({ row }) {
  const fields = [
    ['Lesetext', row.passage],
    ['Diktat', row.audio],
    ['Auswahl oder Satzbausteine', row.options],
    ['Erste Antwort', row.response],
    ['Selbstkorrektur', row.correction],
    ['Zweiter Versuch', row.corrected],
    ['Lösung', row.solution],
    ['Beispiel', row.model !== row.solution && row.model],
    ['Erklärung', row.explanation],
    ['Fehlermuster', row.issues],
    ['Selbstprüfung', row.checks],
    ['Elternrückmeldung', row.review],
  ];
  return (
    <details className="archive-entry">
      <summary>
        <span>
          {row.day.split('-').reverse().join('.')} {row.time} · {row.mode} · Aufgabe {row.number}
        </span>
        <strong>{row.prompt}</strong>
        <span className="archive-preview">
          {row.corrected === 'Richtig' ? 'Selbst verbessert' : row.status} · {row.response}
        </span>
      </summary>
      <small>
        {[row.area, row.topic, row.helped, row.retry, row.source].filter(Boolean).join(' · ')}
      </small>
      <dl>
        {fields
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
      </dl>
    </details>
  );
}

export default function AnswerArchive({ profile, sessions }) {
  const rows = useMemo(() => archiveRows(sessions), [sessions]);
  const [filters, setFilters] = useState({ search: '', skill: '', status: '', date: '' });
  const [limit, setLimit] = useState(20);
  const change = (key) => (event) => {
    setFilters({ ...filters, [key]: event.target.value });
    setLimit(20);
  };
  const search = filters.search.trim().toLocaleLowerCase('de');
  const filtered = rows.filter(
    (row) =>
      (!filters.date || row.day === filters.date) &&
      (!filters.skill || row.skill === filters.skill) &&
      (!filters.status || row.status === filters.status) &&
      (!search ||
        [
          row.prompt,
          row.topic,
          row.response,
          row.correction,
          row.audio,
          row.passage,
          row.options,
          row.solution,
        ]
          .join(' ')
          .toLocaleLowerCase('de')
          .includes(search)),
  );
  const right = filtered.filter((row) => row.status.startsWith('Richtig')).length;
  const wrong = filtered.filter((row) => row.status === 'Falsch').length;
  const repaired = filtered.filter((row) => row.corrected === 'Richtig').length;
  return (
    <details open className="parent-section">
      <summary>
        Fragen und Antworten von {profile.name} ({rows.length})
      </summary>
      <p className="muted">
        Hier siehst du alle abgegebenen Antworten auf diesem Gerät. Tippe auf eine Frage für die
        Lösung und den zweiten Versuch.
      </p>
      {!rows.length ? (
        <p>Die erste abgegebene Antwort erscheint hier sofort.</p>
      ) : (
        <>
          <div className="archive-filters">
            <label>
              Suche
              <input
                type="search"
                placeholder="Frage oder Antwort"
                value={filters.search}
                onChange={change('search')}
              />
            </label>
            <label>
              Datum
              <input type="date" value={filters.date} onChange={change('date')} />
            </label>
            <label>
              Bereich
              <select value={filters.skill} onChange={change('skill')}>
                <option value="">Alle Bereiche</option>
                {skills.map((skill) => (
                  <option key={skill.id} value={skill.id}>
                    {skill.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Ergebnis
              <select value={filters.status} onChange={change('status')}>
                <option value="">Alle Ergebnisse</option>
                {[...new Set(rows.map((row) => row.status))].map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="row-actions">
            <button className="secondary" onClick={() => download(profile, rows)}>
              Alle Antworten als CSV
            </button>
            {Object.values(filters).some(Boolean) && (
              <>
                <button
                  className="text-button"
                  disabled={!filtered.length}
                  onClick={() => download(profile, filtered)}
                >
                  Auswahl als CSV
                </button>
                <button
                  className="text-button"
                  onClick={() => {
                    setFilters({ search: '', skill: '', status: '', date: '' });
                    setLimit(20);
                  }}
                >
                  Filter löschen
                </button>
              </>
            )}
          </div>
          <p role="status">
            <b>
              {filtered.length} {filtered.length === 1 ? 'Antwort' : 'Antworten'}
            </b>{' '}
            · {right} richtig, davon{' '}
            {filtered.filter((row) => row.status === 'Richtig mit Hilfe').length} mit Hilfe ·{' '}
            {wrong} falsch, davon {repaired} selbst verbessert · {filtered.length - right - wrong}{' '}
            aufgelöst oder unbewertet
          </p>
          {filtered.slice(0, limit).map((row) => (
            <Answer key={row.id} row={row} />
          ))}
          {filtered.length > limit && (
            <button className="secondary" onClick={() => setLimit(limit + 20)}>
              Weitere Antworten anzeigen ({filtered.length - limit})
            </button>
          )}
        </>
      )}
    </details>
  );
}
