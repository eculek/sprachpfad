import { errorLabels, skills } from './learning.mjs';

const skillNames = Object.fromEntries(skills.map((skill) => [skill.id, skill.title]));
const clock = new Intl.DateTimeFormat('de-DE', {
  timeZone: 'Europe/Berlin',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

function outcome(result) {
  if (result.gaveUp || (result.gaveUp === undefined && result.response === 'Noch unsicher'))
    return 'Aufgelöst';
  if (result.correct === true) return result.hinted ? 'Richtig mit Hilfe' : 'Richtig';
  if (result.correct === false) return 'Falsch';
  if (result.possibleVariant) return 'Mögliche Variante';
  if (result.possibleTypo) return 'Möglicher Tippfehler';
  return 'Unbewertet';
}

export function archiveRows(sessions) {
  return sessions
    .flatMap((session) =>
      session.results.map((result) => {
        const q = result.question;
        const repair = result.repair;
        return {
          id: session.id + ':' + result.index,
          lesson: session.id,
          number: result.index + 1,
          mode: session.mode === 'daily' ? 'Tageslektion' : 'Gezielt üben',
          day: result.day,
          time: result.answeredAt ? clock.format(new Date(result.answeredAt)) : '',
          skill: q.skill,
          area: skillNames[q.skill],
          topic: q.topic,
          prompt: [q.prompt, q.cue, q.example && 'Zu verbessern: ' + q.example]
            .filter(Boolean)
            .join('\n'),
          audio: q.audio,
          passage: q.passage,
          options: q.options,
          response: result.response,
          status: outcome(result),
          helped: result.guided ? 'Mit Regel' : result.hinted ? 'Mit Hilfe' : 'Ohne Hilfe',
          retry: result.retry ? 'Wiederholung' : 'Erstaufgabe',
          solution: q.solution,
          model: q.model,
          explanation: q.explanation,
          issues: (result.issueCodes ?? []).map((code) => errorLabels[code] ?? code).join(', '),
          correction: repair?.response ?? '',
          corrected:
            repair?.status === 'attempted'
              ? repair.correct
                ? 'Richtig'
                : 'Falsch'
              : repair?.status === 'skipped'
                ? 'Lösung angesehen'
                : repair?.status === 'pending'
                  ? 'Offen'
                  : '',
          checks: q.checks
            ? q.checks
                .split('\n')
                .map((check, i) => (result.checks?.[i] ? '✓ ' : '☐ ') + check)
                .join('\n')
            : '',
          review:
            { pending: 'Offen', reviewed: 'Gemeinsam geprüft', practice: 'Weiter üben' }[
              result.review
            ] ?? '',
          source: result.reconstructed ? 'Frage rekonstruiert' : 'Originalfrage',
        };
      }),
    )
    .reverse()
    .sort((a, b) => b.day.localeCompare(a.day) || b.time.localeCompare(a.time));
}

const columns = {
  day: 'Datum',
  time: 'Uhrzeit (Berlin)',
  mode: 'Übung',
  lesson: 'Lektions-ID',
  number: 'Aufgabe',
  area: 'Bereich',
  topic: 'Thema',
  retry: 'Durchgang',
  prompt: 'Frage',
  passage: 'Lesetext',
  audio: 'Diktat',
  options: 'Auswahl oder Satzbausteine',
  response: 'Erste Antwort',
  status: 'Ergebnis',
  helped: 'Unterstützung',
  issues: 'Fehlermuster',
  correction: 'Selbstkorrektur',
  corrected: 'Ergebnis der Selbstkorrektur',
  solution: 'Lösung',
  model: 'Beispiel',
  explanation: 'Erklärung',
  checks: 'Selbstprüfung',
  review: 'Elternrückmeldung',
  source: 'Fragequelle',
};

function csvCell(value) {
  const text = String(value ?? '');
  // Keep learner input literal when a spreadsheet opens the file.
  const literal = /^\s*[=+@-]/u.test(text) ? "'" + text : text;
  return '"' + literal.replaceAll('"', '""') + '"';
}

export function answerCsv(profile, rows) {
  const line = (values) => values.map(csvCell).join(';');
  return (
    '\uFEFF' +
    [
      line(['Kind', ...Object.values(columns)]),
      ...rows.map((row) => line([profile.name, ...Object.keys(columns).map((key) => row[key])])),
    ].join('\r\n')
  );
}
