import { Check, Clock3 } from 'lucide-react';
import { CorrectionForm } from './correction-forms';
import {
  addDays,
  changedParts,
  errorLabels,
  findItem,
  isScored,
  patterns,
  questionFor,
  skills,
} from '@/lib/learning.mjs';

export function mistakesFrom(results) {
  return results.filter(
    (result) => !result.retry && result.correct === false && findItem(result.itemId),
  );
}

export function CorrectionList({ results, limit = 6 }) {
  return (
    <div className="correction-list">
      {results.slice(0, limit).map((result, index) => {
        const question = questionFor({ id: result.itemId, format: result.format });
        const pattern = patterns[question.pattern];
        const guidance = question.pattern === 'verb-praeposition' ? pattern.rule : question.why;
        const parts =
          result.issueCodes?.map((code) => errorLabels[code]) ||
          changedParts(question, result.response);
        return (
          <details className="correction" key={result.day + result.itemId + index}>
            <summary>
              {pattern?.title || skills.find((skill) => skill.id === question.skill)?.title}
              <span>{question.answers[0]}</span>
            </summary>
            <p>
              {question.prompt}
              {question.cue && <small>{question.cue}</small>}
            </p>
            <dl>
              <div>
                <dt>Deine Antwort</dt>
                <dd>{result.response}</dd>
              </div>
              <div>
                <dt>So passt es</dt>
                <dd>
                  <CorrectionForm question={question} result={result} />
                </dd>
              </div>
            </dl>
            {result.repair?.correct && <p>Du hast die Antwort selbst verbessert.</p>}
            {parts.length > 0 && (
              <p>
                <strong>Hier ändert sich etwas</strong> · {parts.join(', ')}
              </p>
            )}
            <p>{guidance}</p>
          </details>
        );
      })}
    </div>
  );
}

export default function LearningProgress({ profile, sessions, today }) {
  const latest = [...sessions]
    .reverse()
    .find((session) => session.mode === 'daily' && session.completedAt);
  const latestAnswers = latest?.results.filter((result) => !result.retry && isScored(result)) ?? [];
  const writtenAnswers = latestAnswers.filter(
    (result) => (result.format ?? findItem(result.itemId)?.type) !== 'choice' && !result.hinted,
  );
  const correct = writtenAnswers.filter((result) => result.correct && !result.hinted).length;
  const assisted = latestAnswers.filter((result) => result.correct && result.hinted).length;
  const readAnswers = latestAnswers.filter((result) => findItem(result.itemId)?.skill === 'lesen');
  const hasFormats = latestAnswers.some((result) => result.format);
  const recentErrors = mistakesFrom(sessions.flatMap((session) => session.results))
    .reverse()
    .sort((a, b) => b.day.localeCompare(a.day));
  const patternsToShow = Object.values(patterns).filter((pattern) =>
    profile.patterns?.[pattern.id]?.recent.some(
      (attempt) =>
        attempt.format !== 'choice' &&
        !attempt.guided &&
        !attempt.transfer &&
        typeof attempt.correct === 'boolean',
    ),
  );
  const recovered = patternsToShow.filter((pattern) => {
    const history = profile.patterns[pattern.id];
    return !history.needsPractice && history.recent.some((attempt) => attempt.recovered);
  });
  const dates = Array.from({ length: 7 }, (_, index) => addDays(today, index - 6));

  return (
    <>
      <div className="intro">
        <h1>Mein Fortschritt</h1>
        <p className="muted">
          {profile.name} · {profile.lessons} abgeschlossene Tageslektionen
        </p>
      </div>
      <div className="progress-overview">
        <section className="side-card progress-score">
          <h2>Letzte Tageslektion</h2>
          {latest && latestAnswers.length ? (
            <>
              <strong>
                {correct} von {writtenAnswers.length}
              </strong>
              <p>
                {hasFormats ? 'Schreib- und Satzaufgaben' : 'Aufgaben'} beim ersten Versuch ohne
                Hilfe richtig
              </p>
              {hasFormats && readAnswers.length > 0 && (
                <p>
                  Text verstanden: {readAnswers.filter((answer) => answer.correct).length} von{' '}
                  {readAnswers.length}
                </p>
              )}
              {assisted > 0 && <p>{assisted} mit Hilfe richtig</p>}
            </>
          ) : (
            <p>Hier siehst du nach deiner ersten Lektion, was schon klappt.</p>
          )}
        </section>
        <section className="side-card">
          <h2>Letzte 7 Tage</h2>
          <div className="week-dots">
            {dates.map((date) => {
              const practiced = Boolean(profile.days[date]);
              return (
                <div key={date} aria-label={date + (practiced ? ' geübt' : ' frei')}>
                  <span className={practiced ? 'learned' : date === today ? 'current' : ''}>
                    {practiced ? <Check size={17} aria-hidden="true" /> : Number(date.slice(-2))}
                  </span>
                  <small>
                    {new Date(date + 'T12:00:00Z').toLocaleDateString('de-DE', {
                      weekday: 'short',
                      timeZone: 'Europe/Berlin',
                    })}
                  </small>
                </div>
              );
            })}
          </div>
        </section>
      </div>
      <section className="side-card progress-focus">
        <h2>Was ich gerade übe</h2>
        <p className="muted">
          Hier zählen deine ersten selbst geschriebenen Antworten zu jedem Muster.
        </p>
        {patternsToShow.length === 0 && (
          <p>Nach den ersten Schreibaufgaben erscheinen hier deine Muster.</p>
        )}
        {[...patternsToShow]
          .sort(
            (a, b) =>
              Number(profile.patterns[b.id].needsPractice) -
              Number(profile.patterns[a.id].needsPractice),
          )
          .map((pattern) => {
            const entry = profile.patterns[pattern.id];
            const unique = [...entry.recent]
              .reverse()
              .filter(
                (a) =>
                  a.format !== 'choice' &&
                  !a.transfer &&
                  !a.guided &&
                  typeof a.correct === 'boolean',
              )
              .filter(
                (attempt, index, all) =>
                  all.findIndex((other) => other.item === attempt.item) === index,
              );
            const attempts = unique.slice(0, 6);
            const independent = attempts.filter(
              (attempt) => attempt.correct && !attempt.hinted,
            ).length;
            const checks = entry.probes?.slice(-5);
            return (
              <div className="pattern-row" key={pattern.id}>
                <div>
                  <strong>{pattern.title}</strong>
                  <small>
                    {independent} von {attempts.length} zuletzt ohne Hilfe richtig
                  </small>
                  {checks?.length >= 2 && (
                    <small>
                      Kurze Lernchecks: {checks.filter((check) => check.correct).length} von{' '}
                      {checks.length} richtig
                    </small>
                  )}
                </div>
                <span className={'status ' + (entry.needsPractice ? 'warm' : '')}>
                  {entry.needsPractice
                    ? 'Kommt wieder'
                    : recovered.includes(pattern)
                      ? 'Später richtig gelöst'
                      : 'Schon geübt'}
                </span>
              </div>
            );
          })}
        {patternsToShow.some((pattern) => profile.patterns[pattern.id].needsPractice) && (
          <p className="progress-note">
            <Clock3 size={16} /> Schwierige Muster werden in einer späteren Tageslektion erneut
            eingeplant.
          </p>
        )}
      </section>
      <section className="side-card progress-focus">
        <h2>Meine Fehler und Korrekturen</h2>
        {recentErrors.length ? (
          <>
            <p>Tippe auf eine Zeile, um deine Antwort und die Korrektur zu vergleichen.</p>
            <CorrectionList results={recentErrors} />
          </>
        ) : (
          <p>Hier kannst du deine letzten Korrekturen nachlesen.</p>
        )}
      </section>
    </>
  );
}
