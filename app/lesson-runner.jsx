import { useState } from 'react';
import {
  Check,
  CheckCheck,
  Clock3,
  Lightbulb,
  Pause,
  PenLine,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  errorLabels,
  findItem,
  firstFocus,
  isScored,
  patterns,
  shuffledOptions,
  shuffledTokens,
  skills,
} from '@/lib/learning.mjs';
import { CorrectionList, mistakesFrom } from './learning-progress';
import { CorrectionForm, MeaningCue, repairPrompt } from './correction-forms';

const label = (id) => skills.find((skill) => skill.id === id)?.title;

function RepairForm({ question, result, busy, submit }) {
  const [value, setValue] = useState(result.response);
  return (
    <form
      className="feedback again"
      onSubmit={(event) => {
        event.preventDefault();
        if (value.trim() && !busy) submit(value, false);
      }}
    >
      <h3>Verbessere deine Antwort</h3>
      <p>{repairPrompt(question, result)}</p>
      <label htmlFor="repair-answer">Deine überarbeitete Antwort</label>
      <input
        id="repair-answer"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        disabled={busy}
      />
      <div className="answer-actions">
        <button className="primary" disabled={busy || !value.trim()}>
          Verbesserung prüfen
        </button>
        <button
          type="button"
          className="text-button"
          disabled={busy}
          onClick={() => submit('', true)}
        >
          Lösung anzeigen
        </button>
      </div>
    </form>
  );
}

export default function LessonRunner({
  session,
  entry,
  q,
  result,
  profile,
  busy,
  elapsed,
  response,
  tokens,
  hint,
  checks,
  savedNote,
  focusRef,
  setResponse,
  setTokens,
  setHint,
  setChecks,
  setSavedNote,
  answer,
  next,
  pause,
  speak,
  perform,
  finish,
}) {
  const [revealedQuestion, setRevealedQuestion] = useState(null);
  const questionKey = `${session.id}:${session.index}`;
  const wordGroupVisible = revealedQuestion === questionKey;
  const repairing = result?.repair?.status === 'pending';
  const guided = firstFocus(session.queue, session.index);

  return (
    <>
      <div className="lesson-top">
        <button className="text-button" onClick={pause} disabled={busy}>
          <Pause size={17} />
          Pause
        </button>
        <span>
          {profile.name} · {session.mode === 'daily' ? 'Tageslektion' : label(session.skill)}
        </span>
        <span className="timer">
          <Clock3 size={16} />
          {Math.floor(elapsed / 60)} Min.
        </span>
      </div>
      {session.completedAt ? (
        <section className="completion side-card">
          <span className="success-icon">
            <CheckCheck size={38} />
          </span>
          <h1>Lektion geschafft.</h1>
          <p>Dein Lernstand ist gespeichert. Was noch schwierig war, üben wir später wieder.</p>
          <div className="completion-stats">
            <div>
              <strong>
                {
                  session.results.filter(
                    (r) => !r.retry && r.format !== 'choice' && r.correct === true && !r.hinted,
                  ).length
                }
              </strong>
              <span>selbst geschrieben und richtig</span>
            </div>
            <div>
              <strong>
                {session.results.filter((r) => !r.retry && r.correct === false).length}
              </strong>
              <span>weiter üben</span>
            </div>
            {session.results.some((r) => !r.retry && r.correct && r.hinted) && (
              <div>
                <strong>
                  {session.results.filter((r) => !r.retry && r.correct && r.hinted).length}
                </strong>
                <span>mit Hilfe richtig</span>
              </div>
            )}
            <div>
              <strong>
                {
                  session.results.filter(
                    (r) => !isScored(r) && findItem(r.itemId)?.type === 'writing',
                  ).length
                }
              </strong>
              <span>eigene Texte</span>
            </div>
          </div>
          {mistakesFrom(session.results).length > 0 && (
            <section className="lesson-corrections">
              <h2>Schau dir deine Korrekturen an</h2>
              <CorrectionList results={mistakesFrom(session.results)} limit={3} />
            </section>
          )}
          <div className="row-actions">
            <button className="primary" onClick={() => finish('progress')}>
              Meinen Fortschritt ansehen
            </button>
            <button className="secondary" onClick={() => finish()}>
              Für heute fertig
            </button>
          </div>
        </section>
      ) : (
        q && (
          <>
            <div className="lesson-progress">
              <span>
                Aufgabe {session.index + 1} von {session.queue.length}
                {entry.transfer ? ' · Neues Beispiel' : entry.retry ? ' · Noch einmal' : ''}
              </span>
              <Progress
                aria-label="Fortschritt der Lektion"
                value={(session.index / session.queue.length) * 100}
              />
            </div>
            {elapsed >= 900 && (
              <div className="notice">
                Du hast etwa 15 Minuten geübt. Du darfst jetzt pausieren und hier später
                weitermachen.
              </div>
            )}
            <div className={`exercise-layout ${q.context ? 'with-text' : ''}`}>
              {q.context && (
                <aside className="reading-card">
                  <div className="section-heading">
                    <span className="eyebrow">LESETEXT</span>
                    <button className="text-button" onClick={speak}>
                      <Volume2 size={18} />
                      Vorlesen
                    </button>
                  </div>
                  <h2>{q.context.title}</h2>
                  <p>{q.context.text}</p>
                  <small>
                    Lies oder höre den Text. Suche dann die Stelle, die zu deiner Antwort passt.
                  </small>
                </aside>
              )}
              <section className="exercise-card">
                <div className="question-meta">
                  <span className="tag">
                    {entry.review ? 'Wiederholung · ' : ''}
                    {result && q.pattern ? patterns[q.pattern].title : label(q.skill)}
                  </span>
                  <span>
                    {q.type === 'writing'
                      ? 'Eigener Text'
                      : q.type === 'order'
                        ? 'Satzbausteine'
                        : q.type === 'dictation'
                          ? 'Hören und schreiben'
                          : q.type === 'input'
                            ? 'Selbst schreiben'
                            : 'Antwort auswählen'}
                  </span>
                </div>
                <h2 ref={focusRef} tabIndex={-1}>
                  {q.prompt}
                </h2>
                {q.cue && (
                  <p className="question-cue">
                    {q.target ? (
                      <>
                        {q.cue.split(q.target)[0]}
                        <mark>{q.target}</mark>
                        {q.cue.split(q.target)[1]}
                      </>
                    ) : q.meaningMarks && ((result && !repairing) || guided || hint) ? (
                      <strong>
                        <MeaningCue question={q} />
                      </strong>
                    ) : (
                      <strong>{q.cue}</strong>
                    )}
                  </p>
                )}
                {guided && <p className="hint">{patterns[q.pattern].rule}</p>}
                {q.revisionExample && (
                  <p className="question-cue">
                    Zu verbessern: <strong>{q.revisionExample}</strong>
                  </p>
                )}
                {!result && (
                  <>
                    {q.type === 'choice' && (
                      <RadioGroup
                        className="choices"
                        aria-label="Deine Antwort"
                        value={response}
                        onValueChange={setResponse}
                      >
                        {shuffledOptions(q, session.id).map((option, index) => (
                          <label
                            key={option}
                            className={`choice ${response === option ? 'selected' : ''}`}
                          >
                            <RadioGroupItem value={option} />
                            <span className="choice-letter" aria-hidden="true">
                              {String.fromCharCode(65 + index)}
                            </span>
                            <span>{option}</span>
                          </label>
                        ))}
                      </RadioGroup>
                    )}
                    {q.type === 'dictation' && (
                      <>
                        <div className="row-actions">
                          <button className="secondary" onClick={speak}>
                            <Volume2 size={18} />
                            Wortgruppe hören
                          </button>
                          <button
                            type="button"
                            className="text-button"
                            aria-controls="dictation-word-group"
                            aria-expanded={wordGroupVisible}
                            onClick={() => {
                              setRevealedQuestion(wordGroupVisible ? null : questionKey);
                              if (!wordGroupVisible) setHint(true);
                            }}
                          >
                            {wordGroupVisible ? 'Wortgruppe ausblenden' : 'Wortgruppe anzeigen'}
                          </button>
                        </div>
                        <div id="dictation-word-group" role="status">
                          {wordGroupVisible && (
                            <div className="dictation-word-group">
                              <span>Wortgruppe</span>
                              <strong>{q.audio}</strong>
                            </div>
                          )}
                        </div>
                      </>
                    )}
                    {['input', 'dictation'].includes(q.type) && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          answer();
                        }}
                      >
                        <label className="input-label" htmlFor="answer">
                          {q.articleNoun
                            ? 'Schreib den bestimmten Artikel – das Nomen ist freiwillig'
                            : q.cue
                              ? q.pattern === 'verb-zweite-stelle'
                                ? 'Schreib den ganzen Satz'
                                : 'Schreib die passende Form für die Lücke'
                              : 'Deine Antwort'}
                        </label>
                        <input
                          autoComplete="off"
                          autoCapitalize="off"
                          spellCheck={false}
                          id="answer"
                          value={response}
                          onChange={(e) => setResponse(e.target.value)}
                          placeholder="Hier schreiben …"
                          disabled={busy}
                        />
                      </form>
                    )}
                    {q.type === 'order' && (
                      <>
                        <div className="sentence-tray" aria-label="Dein Satz">
                          {tokens.length ? (
                            tokens.map((i, j) => (
                              <button
                                key={j}
                                className="word-token picked"
                                onClick={() => setTokens((t) => t.filter((_, k) => k !== j))}
                              >
                                {q.tokens[i]}
                              </button>
                            ))
                          ) : (
                            <span>Tippe die Bausteine in der richtigen Reihenfolge an.</span>
                          )}
                        </div>
                        <div className="token-bank">
                          {shuffledTokens(q, session.id).map(({ t, i }) => (
                            <button
                              key={i}
                              className="word-token"
                              disabled={tokens.includes(i)}
                              onClick={() => setTokens((v) => [...v, i])}
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                        <button className="text-button" onClick={() => setTokens([])}>
                          <RotateCcw size={16} />
                          Neu ordnen
                        </button>
                      </>
                    )}
                    {q.type === 'writing' && (
                      <>
                        <label className="input-label" htmlFor="own-text">
                          Deine Gedanken
                        </label>
                        <textarea
                          id="own-text"
                          rows={6}
                          maxLength={4000}
                          value={response}
                          onChange={(e) => setResponse(e.target.value)}
                          placeholder="Ein Satz nach dem anderen …"
                        />
                        <div className="checklist">
                          {q.checks.map((c, i) => (
                            <label key={i}>
                              <Checkbox
                                checked={!!checks[i]}
                                onCheckedChange={(v) =>
                                  setChecks((s) => ({ ...s, [i]: v === true }))
                                }
                              />
                              <span>{c}</span>
                            </label>
                          ))}
                        </div>
                        <p className="muted small-text">
                          Dein Text wird gespeichert, aber nicht automatisch benotet. Im
                          Elternbereich könnt ihr ihn gemeinsam ansehen.
                        </p>
                      </>
                    )}
                    <div className="hint-area">
                      {hint ? (
                        <div className="hint">
                          <Lightbulb size={20} />
                          <div>
                            <strong>Eine kleine Hilfe</strong>
                            <p>{q.hint}</p>
                            {q.type === 'writing' && (
                              <details>
                                <summary>Beispiel ansehen</summary>
                                <p>{q.model}</p>
                              </details>
                            )}
                          </div>
                        </div>
                      ) : (
                        <button className="text-button" onClick={() => setHint(true)}>
                          <Lightbulb size={18} />
                          Kleine Hilfe
                        </button>
                      )}
                    </div>
                    <div className="answer-actions">
                      <button
                        className="primary"
                        disabled={
                          busy ||
                          (q.type === 'order'
                            ? tokens.length !== q.tokens.length
                            : !response.trim())
                        }
                        onClick={() => answer()}
                      >
                        {busy
                          ? 'Wird gespeichert …'
                          : q.type === 'writing'
                            ? 'Text speichern'
                            : 'Antwort prüfen'}
                      </button>
                      {q.type !== 'writing' && (
                        <button
                          className="text-button"
                          disabled={busy}
                          onClick={() => answer(true)}
                        >
                          Noch unsicher – auflösen
                        </button>
                      )}
                    </div>
                    {q.type === 'writing' && (
                      <button
                        className="text-button draft-button"
                        disabled={busy}
                        onClick={async () => {
                          const v = await perform({
                            type: 'draft',
                            sessionId: session.id,
                            index: session.index,
                            response,
                          });
                          if (v) setSavedNote('Entwurf gespeichert.');
                        }}
                      >
                        Entwurf speichern
                      </button>
                    )}
                  </>
                )}
                {repairing && (
                  <RepairForm
                    key={questionKey}
                    question={q}
                    result={result}
                    busy={busy}
                    submit={(value, skip) =>
                      perform({
                        type: 'repair',
                        sessionId: session.id,
                        index: session.index,
                        response: value,
                        skip,
                      })
                    }
                  />
                )}
                {result && !repairing && (
                  <div
                    className={`feedback ${result.correct === false ? 'again' : 'success'}`}
                    role="status"
                  >
                    <div className="feedback-title">
                      {q.type === 'writing' ? (
                        <PenLine size={23} />
                      ) : result.correct ? (
                        <Check size={24} />
                      ) : (
                        <Lightbulb size={24} />
                      )}
                      <h3>
                        {q.type === 'writing'
                          ? 'Dein Text ist gespeichert.'
                          : result.possibleTypo
                            ? 'Schau auf die Schreibung'
                            : result.possibleVariant
                              ? 'Eine mögliche Variante'
                              : result.repair?.correct
                                ? 'Selbst verbessert!'
                                : result.correct
                                  ? result.hinted
                                    ? 'Mit Hilfe geschafft.'
                                    : 'Das passt!'
                                  : 'Das üben wir weiter.'}
                      </h3>
                    </div>
                    {q.type === 'writing' ? (
                      <blockquote>{result.response}</blockquote>
                    ) : (
                      <>
                        <p className="muted">Deine Antwort: {result.response}</p>
                        {result.repair?.status === 'attempted' && (
                          <p className="muted">Deine Verbesserung: {result.repair.response}</p>
                        )}
                        {!result.correct && !result.possibleVariant && (
                          <>
                            <p>
                              <strong>
                                So passt es: <CorrectionForm question={q} result={result} />
                              </strong>
                            </p>
                            {q.type !== 'choice' && q.model && q.model !== q.answers[0] && (
                              <p>{q.model}</p>
                            )}
                          </>
                        )}
                      </>
                    )}
                    {result.possibleVariant ? (
                      <p>
                        Die KI hält deine Form für eine mögliche Variante. Sie geht nicht in die
                        Trefferquote ein.
                      </p>
                    ) : (
                      <p>{q.why}</p>
                    )}
                    {result.correct && q.pattern === 'genus' && q.model && (
                      <p>
                        <strong>{q.model}</strong>
                      </p>
                    )}
                    {result.issueCodes?.length > 0 && (
                      <p>
                        <strong>Schau auf:</strong>{' '}
                        {result.issueCodes.map((code) => errorLabels[code]).join(', ')}
                        {result.aiReviewed ? ' · mit KI geprüft' : ''}
                      </p>
                    )}
                    {result.correct === false && (
                      <p className="small-text">
                        Lies die passende Form einmal und achte darauf, was sich geändert hat.
                      </p>
                    )}
                    <button className="primary" disabled={busy} onClick={next}>
                      {busy
                        ? 'Wird gespeichert …'
                        : session.index + 1 === session.queue.length
                          ? 'Lektion abschließen'
                          : 'Weiter'}
                    </button>
                  </div>
                )}
                {savedNote && (
                  <p role="status" className="save-note">
                    {savedNote}
                  </p>
                )}
              </section>
            </div>
          </>
        )
      )}
    </>
  );
}
