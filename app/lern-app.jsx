'use client';
import { useState, useEffect, useRef } from 'react';
import {
  BookOpen,
  Target,
  ChartNoAxesCombined,
  Clock3,
  Sprout,
  Settings2,
  HelpCircle,
} from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Skeleton } from '@/components/ui/skeleton';
import {
  skills,
  exercises,
  initialState,
  currentSession,
  dayKey,
  patterns,
  focusFor,
  questionFor,
} from '@/lib/learning.mjs';
import { readState, commitAction, restoreBackup } from '@/lib/local-store.mjs';
import LearningProgress from './learning-progress';
import ParentPanel from './parent-panel';
import LessonRunner from './lesson-runner';
import { answerForAi, planForAi, readAiSettings, requestAi } from '@/lib/ai-client.mjs';
import { assessAnswer } from '@/lib/answer-check.mjs';
const label = (id) => skills.find((s) => s.id === id)?.title;
export default function LernApp() {
  const [state, setState] = useState(null),
    [profileId, setProfileId] = useState(() => {
      try {
        return localStorage.getItem('sprachpfad-profile') || 'kind-6';
      } catch {
        return 'kind-6';
      }
    }),
    [tab, setTab] = useState('today'),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [inLesson, setInLesson] = useState(false),
    [sessionId, setSessionId] = useState(null),
    [response, setResponse] = useState(''),
    [tokens, setTokens] = useState([]),
    [hint, setHint] = useState(false),
    [checks, setChecks] = useState({}),
    [settings, setSettings] = useState(false),
    [info, setInfo] = useState(false),
    [name, setName] = useState(''),
    [level, setLevel] = useState(1),
    [grade, setGrade] = useState(6),
    [parent, setParent] = useState(false),
    [readable, setReadable] = useState(() => {
      try {
        return localStorage.getItem('sprachpfad-readable') === 'yes';
      } catch {
        return false;
      }
    }),
    [elapsed, setElapsed] = useState(0),
    [savedNote, setSavedNote] = useState('');
  const busyRef = useRef(false),
    seconds = useRef(0),
    focusRef = useRef(null);
  const data = state || initialState(),
    profile = data.profiles.find((p) => p.id === profileId) || data.profiles[0],
    open = currentSession(data, profile.id, 'daily'),
    extra = currentSession(data, profile.id, 'skill'),
    session = data.sessions.find((s) => s.id === sessionId),
    entry = session?.queue[session.index],
    q = entry ? questionFor(entry) : null,
    result = session?.results.find((r) => r.index === session.index),
    today = dayKey(),
    done = data.sessions.some(
      (s) =>
        s.profileId === profile.id &&
        s.mode === 'daily' &&
        s.completedAt &&
        dayKey(new Date(s.completedAt)) === today,
    ),
    focus = focusFor(profile, today),
    profileSessions = data.sessions.filter((s) => s.profileId === profile.id);
  async function load() {
    setLoading(true);
    setError('');
    try {
      setState(readState());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  useEffect(() => {
    function visible() {
      if (document.visibilityState === 'visible' && !inLesson && !busyRef.current) load();
    }
    document.addEventListener('visibilitychange', visible);
    return () => document.removeEventListener('visibilitychange', visible);
  }, [inLesson]);
  useEffect(() => {
    if (!inLesson || !session || session.completedAt) return;
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') {
        seconds.current++;
        setElapsed((s) => s + 1);
      }
    }, 1000);
    return () => clearInterval(t);
  }, [inLesson, session?.id, session?.completedAt]);
  useEffect(() => {
    setResponse(session?.draft || '');
    setTokens([]);
    setHint(false);
    setChecks({});
    seconds.current = 0;
    setSavedNote('');
    if (inLesson) focusRef.current?.focus();
  }, [session?.id, session?.index, inLesson]);
  useEffect(
    () => () => {
      if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
    },
    [],
  );
  function aiSettings() {
    const settings = readAiSettings();
    return settings?.profiles?.includes(profile.id) ? { ...settings, enabled: true } : null;
  }
  async function perform(action, extra) {
    if (busyRef.current || !state) return null;
    busyRef.current = true;
    setBusy(true);
    setError('');
    try {
      const payload = extra ? { ...action, ...(await extra()) } : action;
      const next = await commitAction(state.revision, { profileId: profile.id, ...payload });
      setState(next);
      return next;
    } catch (e) {
      setError(e.message || 'Speichern fehlgeschlagen. Deine Eingabe bleibt erhalten.');
      return null;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  async function start(mode, skill) {
    const settings = aiSettings();
    const plan = settings && mode === 'daily' ? planForAi(profile, today) : null;
    const next = await perform(
      { type: 'start', mode, skill },
      plan
        ? async () => {
            const advice = await requestAi(settings, 'plan', plan);
            return { suggested: advice?.focus };
          }
        : null,
    );
    if (!next) return;
    const saved = currentSession(next, profile.id, mode);
    if (!saved) return;
    setSessionId(saved.id);
    setElapsed(saved.seconds);
    setInLesson(true);
    setTab(mode === 'daily' ? 'today' : 'practice');
  }
  function resume(saved) {
    setSessionId(saved.id);
    setElapsed(saved.seconds);
    setInLesson(true);
    setError('');
  }
  async function answer(giveUp = false) {
    const value = q.type === 'order' ? tokens.map((i) => q.tokens[i]).join(' ') : response;
    if (!giveUp && !value.trim()) return;
    const settings = aiSettings();
    const data =
      settings &&
      !giveUp &&
      !entry.retry &&
      (session.aiRequests ?? 0) < 2 &&
      !assessAnswer(q, value).possibleTypo
        ? answerForAi(q, value)
        : null;
    await perform(
      {
        type: 'answer',
        sessionId: session.id,
        index: session.index,
        response: giveUp ? 'Noch unsicher' : value,
        hinted: hint,
        giveUp,
        seconds: seconds.current,
        checks,
      },
      data
        ? async () => {
            const review = await requestAi(settings, 'score', data);
            return { ai: review, aiAttempt: true };
          }
        : null,
    );
  }
  async function next() {
    const v = await perform({
      type: 'advance',
      sessionId: session.id,
      index: session.index,
      response: result.response,
    });
    if (v) {
      seconds.current = 0;
    }
  }
  async function pause() {
    if (q?.type === 'writing' && !result) {
      const v = await perform({
        type: 'draft',
        sessionId: session.id,
        index: session.index,
        response,
      });
      if (!v) return;
    }
    setInLesson(false);
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
  }
  function speak() {
    if (!('speechSynthesis' in window)) {
      setSavedNote(
        'Vorlesen ist in diesem Browser nicht verfügbar. Lies gemeinsam mit einer erwachsenen Person.',
      );
      return;
    }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(q.audio || q.context?.text || q.prompt);
    u.lang = 'de-DE';
    u.rate = 0.9;
    speechSynthesis.speak(u);
  }
  const issue = error ? (
    <div className="notice error" role="alert">
      <strong>{error}</strong>
      <div className="row-actions">
        <button className="secondary" onClick={load} disabled={busy}>
          Lernstand neu laden
        </button>
      </div>
    </div>
  ) : null;
  const switchProfile = (id) => {
    setProfileId(id);
    setParent(false);
    try {
      localStorage.setItem('sprachpfad-profile', id);
    } catch {}
    setInLesson(false);
    setSessionId(null);
    setError('');
  };
  const changeTab = (v) => {
    setTab(v);
    setInLesson(false);
  };
  function exportProgress() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sprachpfad-lernstand-${today}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <div className={`app-shell ${readable ? 'larger-text' : ''}`}>
      <header className="topbar">
        <a className="brand" href="./">
          <span className="brand-icon">
            <Sprout size={23} />
          </span>
          Sprachpfad
        </a>
        <div className="header-actions">
          {!inLesson && state && (
            <button
              className="text-button parent-access"
              onClick={() => setParent((value) => !value)}
            >
              {parent ? 'Zurück' : 'Für Eltern'}
            </button>
          )}
          <button
            className="icon-button"
            aria-label="Über den Lernplan"
            onClick={() => setInfo(true)}
          >
            <HelpCircle size={21} />
          </button>
        </div>
      </header>
      <main className="workspace">
        {!inLesson && (
          <div className="profile-row">
            {data.profiles.map((p, i) => (
              <button
                key={p.id}
                className={`profile ${profile.id === p.id ? 'active' : ''}`}
                onClick={() => switchProfile(p.id)}
                aria-pressed={profile.id === p.id}
              >
                <span className={`avatar ${i ? 'blue' : 'mint'}`}>
                  {p.name.charAt(0).toUpperCase()}
                </span>
                <span>
                  {p.name}
                  <small>
                    Klasse {p.grade} · Stufe {p.level === 1 ? 'A' : 'B'}
                  </small>
                </span>
              </button>
            ))}
            <button
              className="icon-button profile-settings"
              aria-label="Aktuelles Profil bearbeiten"
              disabled={!state}
              onClick={() => {
                setName(profile.name);
                setLevel(profile.level);
                setGrade(profile.grade);
                setSettings(true);
              }}
            >
              <Settings2 size={20} />
            </button>
          </div>
        )}
        {issue}
        {loading && !state ? (
          <div className="loading-card">
            <Skeleton className="h-10 w-2/3 mb-5" />
            <Skeleton className="h-48 w-full" />
            <p>Lernstand wird geladen …</p>
          </div>
        ) : !state ? (
          <div className="side-card">
            <h1>Der Gerätespeicher ist nicht verfügbar.</h1>
            <p>
              Erlaube dieser Seite das Speichern im Browser und lade neu. Vorhandene Daten werden
              bei einem Lesefehler nicht überschrieben.
            </p>
          </div>
        ) : parent ? (
          <ParentPanel
            key={profile.id}
            profile={profile}
            sessions={profileSessions}
            onReview={(sessionId, index, review) =>
              perform({ type: 'review', sessionId, index, review })
            }
            onExport={exportProgress}
            readable={readable}
            onReadability={(value) => {
              setReadable(value);
              localStorage.setItem('sprachpfad-readable', value ? 'yes' : 'no');
            }}
            onRestore={async (raw) => {
              const restored = await restoreBackup(raw, state.revision);
              setState(restored);
              setSessionId(null);
              setInLesson(false);
            }}
          />
        ) : inLesson && session ? (
          <LessonRunner
            {...{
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
              finish: (target) => {
                setInLesson(false);
                if (target) setTab(target);
              },
            }}
          />
        ) : (
          <Tabs value={tab} onValueChange={changeTab}>
            <TabsList className="app-tabs" aria-label="Lernbereiche">
              <TabsTrigger value="today">
                <BookOpen />
                Heute
              </TabsTrigger>
              <TabsTrigger value="practice">
                <Target />
                Gezielt üben
              </TabsTrigger>
              <TabsTrigger value="progress">
                <ChartNoAxesCombined />
                Fortschritt
              </TabsTrigger>
            </TabsList>
            <TabsContent value="today">
              <div className="intro">
                <h1>Hallo, {profile.name}.</h1>
              </div>
              <div className="dashboard-grid">
                <section className="daily-card">
                  <span className="pill">
                    <Clock3 size={16} /> Etwa 15 Minuten
                  </span>
                  <h2>{done ? 'Für heute geschafft!' : 'Deine Tageslektion'}</h2>
                  <p>
                    {done
                      ? 'Morgen geht es mit der nächsten Lektion weiter.'
                      : open
                        ? `Mach bei Aufgabe ${open.index + 1} weiter.`
                        : 'Ergänze Sätze, lies einen kurzen Text und wende das Gelernte an.'}
                  </p>
                  <button
                    className="primary"
                    disabled={busy}
                    onClick={() =>
                      done ? setTab('progress') : open ? resume(open) : start('daily')
                    }
                  >
                    {done
                      ? 'Mein Ergebnis ansehen'
                      : open
                        ? 'Lektion fortsetzen'
                        : 'Lektion starten'}
                  </button>
                </section>
                <section className="side-card today-progress">
                  <ChartNoAxesCombined size={24} />
                  <h2>Mein Fortschritt</h2>
                  <p>
                    {profile.lessons
                      ? `${profile.lessons} Tageslektionen geschafft.`
                      : 'Hier findest du nach deiner ersten Lektion deine Ergebnisse.'}
                  </p>
                  {focus && profile.lessons >= 3 && !open && !done && (
                    <p>Demnächst dran: {patterns[focus].title}.</p>
                  )}
                  <button className="secondary" onClick={() => setTab('progress')}>
                    Fortschritt öffnen
                  </button>
                </section>
              </div>
            </TabsContent>
            <TabsContent value="practice">
              <div className="intro">
                <h1>Gezielt üben</h1>
                <p className="muted">Wenn du mehr üben möchtest, wähle hier ein Thema.</p>
              </div>
              {extra && (
                <div className="notice">
                  Du hast noch eine Runde zu {label(extra.skill)}.{' '}
                  <button className="text-button" onClick={() => resume(extra)}>
                    Runde fortsetzen
                  </button>
                </div>
              )}
              <div className="skill-grid">
                {skills.map((s) => (
                  <section className="skill-card" key={s.id}>
                    <h3>{s.title}</h3>
                    <p>{s.description}</p>
                    <button
                      className="secondary"
                      disabled={busy || !!extra}
                      onClick={() => start('skill', s.id)}
                    >
                      {s.id === 'schreiben' ? 'Einen Text schreiben' : 'Runde starten'}
                    </button>
                  </section>
                ))}
              </div>
            </TabsContent>
            <TabsContent value="progress">
              <LearningProgress profile={profile} sessions={profileSessions} today={today} />
            </TabsContent>
          </Tabs>
        )}
      </main>
      <Dialog open={settings} onOpenChange={setSettings}>
        <DialogContent className="settings-dialog">
          <DialogTitle>Profil anpassen</DialogTitle>
          <DialogDescription>
            Der Name darf ein Spitzname sein. Die Stufe richtet sich nach dem Lernstand.
          </DialogDescription>
          <label htmlFor="profile-name">Name</label>
          <input
            id="profile-name"
            value={name}
            maxLength={30}
            onChange={(e) => setName(e.target.value)}
          />
          <label htmlFor="profile-grade">Klasse</label>
          <input
            id="profile-grade"
            type="number"
            min={1}
            max={13}
            value={grade}
            onChange={(event) => setGrade(event.target.value)}
          />
          <fieldset>
            <legend>Lernstufe</legend>
            <RadioGroup
              className="level-options"
              value={String(level)}
              onValueChange={(v) => setLevel(Number(v))}
            >
              <label>
                <RadioGroupItem value="1" />
                <span>
                  <strong>A · Schritt für Schritt</strong>
                  <small>Mehr einfache Muster, kürzere Aufgaben</small>
                </span>
              </label>
              <label>
                <RadioGroupItem value="2" />
                <span>
                  <strong>B · Mehr Herausforderung</strong>
                  <small>Zusätzlich komplexe Sätze und Schlüsse</small>
                </span>
              </label>
            </RadioGroup>
          </fieldset>
          <button
            className="primary"
            disabled={busy || !name.trim()}
            onClick={async () => {
              if (await perform({ type: 'profile', name, level, grade: Number(grade) }))
                setSettings(false);
            }}
          >
            Änderungen speichern
          </button>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={info} onOpenChange={setInfo}>
        <DialogContent className="info-dialog">
          <DialogTitle>So arbeitet Sprachpfad</DialogTitle>
          <DialogDescription>Kurze, gezielte Deutschpraxis für Klasse 6 und 7.</DialogDescription>
          <p>
            Etwa 15 Minuten am Tag sind der Rahmen, keine Zeitprüfung. Du kannst jederzeit
            pausieren. Die Tageslektion wird nach Berliner Datum einmal täglich abgeschlossen.
          </p>
          <p>
            {exercises.length} Aufgaben in acht Bereichen. Grammatikformen schreibst du in der
            Tageslektion selbst. Der Lernplan greift fällige Wiederholungen in der nächsten
            passenden Lektion auf.
          </p>
          <p>
            Schwierige Muster werden mit Abstand erneut eingeplant. Bei Formen wie „mit den Kindern“
            bekommst du meist einen neuen Beispielsatz. Feste Wendungen wie „warten auf“ können im
            selben Satz erneut erscheinen.
          </p>
          <p>
            Die Methoden orientieren sich am erstellten Lernheft: gezielte Erklärung, Abruf mit
            Abstand, Lesen mit Belegen und eigene Anwendung. Diese App ist kein normierter
            Sprachtest.
          </p>
          <p>
            Der Lernstand bleibt in diesem Browser. Eine optionale KI-Verbindung für kurze Antworten
            kann im Elternbereich eingerichtet werden. Es gibt keine automatische Synchronisierung.
            Beim Löschen der Browserdaten oder im Privatmodus können Lernstände verloren gehen. Im
            Elternbereich kannst du eine Sicherung exportieren oder wiederherstellen. Zum Laden der
            App ist Internet erforderlich.
          </p>
          <p>
            Am Handy kannst du die Seite über das Browsermenü zum Startbildschirm hinzufügen, sofern
            dein Browser das anbietet.
          </p>
          <a href="https://ies.ed.gov/ncee/wwc/practiceguide/29" target="_blank" rel="noreferrer">
            Forschungsbasierte Leseförderung für Klassen 4–9
          </a>
          <a
            href="https://onlinelibrary.wiley.com/doi/abs/10.1111/lang.12479"
            target="_blank"
            rel="noreferrer"
          >
            Forschung zum Üben mit zeitlichem Abstand
          </a>
        </DialogContent>
      </Dialog>
    </div>
  );
}
