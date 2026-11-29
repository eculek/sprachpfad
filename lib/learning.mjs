import { exercises, patterns, queueFormat } from './curriculum.mjs';
import { assessAnswer, isScored } from './answer-check.mjs';
import { writingTransfer } from './writing-transfer.mjs';

export { exercises, patterns };
export { normalize, evaluate, changedParts, errorLabels, isScored } from './answer-check.mjs';

export const skills = [
  {
    id: 'artikel',
    title: 'Artikel & Wörter',
    short: 'Artikel',
    description: 'der, die, das sicher mitlernen',
    rule: 'Lerne ein Nomen mit seinem Artikel und Plural: der Raum – die Räume.',
  },
  {
    id: 'faelle',
    title: 'Die richtigen Fälle',
    short: 'Fälle',
    description: 'den, dem und die passende Ergänzung',
    rule: 'Erst die Grundform, dann den Fall prüfen: der Bus → ich sehe den Bus → mit dem Bus.',
  },
  {
    id: 'praepositionen',
    title: 'Präpositionen',
    short: 'Präpositionen',
    description: 'Ort, Ziel und feste Verbindungen',
    rule: 'Auf dem Tisch beschreibt einen Ort, auf den Tisch ein Ziel. Warten auf ist eine feste Verbverbindung.',
  },
  {
    id: 'endungen',
    title: 'Passende Endungen',
    short: 'Endungen',
    description: 'ein neuer Plan, mit dem neuen Plan',
    rule: 'Achte auf die ganze Wortgruppe: der neue Plan, den neuen Plan, mit dem neuen Plan.',
  },
  {
    id: 'satzbau',
    title: 'Sätze verbinden',
    short: 'Satzbau',
    description: 'weil, dass und Relativsätze',
    rule: 'Im Hauptsatz steht das gebeugte Verb an zweiter Satzgliedposition. Nach weil oder dass steht es hier am Ende.',
  },
  {
    id: 'rechtschreibung',
    title: 'Sicher schreiben',
    short: 'Rechtschreibung',
    description: 'Wörter prüfen, statt nur raten',
    rule: 'Verlängern und Ableiten helfen: Hund – Hunde, Haus – Häuser. Nomen beginnen groß.',
  },
  {
    id: 'lesen',
    title: 'Lesen & verstehen',
    short: 'Lesen',
    description: 'Kernaussagen, Belege und Zusammenhänge',
    rule: 'Lies in kleinen Abschnitten. Suche für deine Antwort eine Textstelle. Unterscheide Beobachtung und Vermutung.',
  },
  {
    id: 'schreiben',
    title: 'Eigene Texte',
    short: 'Eigene Texte',
    description: 'Gedanken formulieren und überarbeiten',
    rule: 'Erst die Aussage, dann die Form: Schreibe deine Idee auf und prüfe anschließend zwei ausgewählte Merkmale.',
  },
];
const itemMap = new Map(exercises.map((q) => [q.id, q]));
export const findItem = (id) => itemMap.get(id);
export function dayKey(date = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Berlin',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}
export function addDays(day, n) {
  const d = new Date(day + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function initialState() {
  return {
    version: 1,
    revision: 0,
    profiles: [
      {
        id: 'kind-6',
        name: 'Kind 1',
        grade: 6,
        level: 1,
        lessons: 0,
        stats: {},
        items: {},
        days: {},
      },
      {
        id: 'kind-7',
        name: 'Kind 2',
        grade: 7,
        level: 2,
        lessons: 0,
        stats: {},
        items: {},
        days: {},
      },
    ],
    sessions: [],
  };
}
export function skillStatus(profile, id) {
  const s = profile.stats[id];
  if (id === 'schreiben') return { label: 'Mit Rückmeldung', score: null };
  if (!s?.recent?.length) return { label: 'Noch entdecken', score: null };
  const r = s.recent.slice(-10),
    ok = r.filter((x) => x.ok).length;
  const distinct = new Set(r.map((x) => x.item)).size,
    days = new Set(r.map((x) => x.day)).size;
  return {
    label:
      r.length >= 5 && ok / r.length >= 0.8 && distinct >= 3 && days >= 2
        ? 'Wird sicherer'
        : ok / r.length >= 0.6
          ? 'Im Aufbau'
          : 'Gezielt üben',
    score: Math.round((ok / r.length) * 100),
  };
}
const grammar = [
  'genus',
  'dat-adjektiv',
  'akk-adjektiv',
  'dat-plural',
  'n-deklination',
  'dat-artikel',
  'akk-artikel',
  'nom-adjektiv',
  'wechsel-ort',
  'wechsel-ziel',
  'verb-praeposition',
  'verb-am-ende',
  'verb-zweite-stelle',
  'relativsatz',
];
const intervals = [1, 2, 4, 7, 14];

const contrast = {
  genus: 'dat-artikel',
  'dat-adjektiv': 'akk-adjektiv',
  'akk-adjektiv': 'dat-adjektiv',
  'dat-artikel': 'akk-artikel',
  'akk-artikel': 'dat-artikel',
  'dat-plural': 'n-deklination',
  'wechsel-ort': 'wechsel-ziel',
  'wechsel-ziel': 'wechsel-ort',
  'verb-am-ende': 'verb-zweite-stelle',
};

function productive(question) {
  return ['input', 'dictation', 'order'].includes(queueFormat(question));
}

export function questionFor(entry) {
  const question = findItem(entry.id);
  if (!question || !entry.format) return question;
  if (question.type === 'writing' && entry.taskPattern) {
    return { ...question, ...writingTransfer(entry.taskPattern) };
  }
  return { ...question, type: entry.format, prompt: question.variedPrompt ?? question.prompt };
}

export function priorityPatterns(profile, day = dayKey()) {
  const available = grammar.filter((id) =>
    exercises.some((q) => q.pattern === id && q.level <= profile.level && productive(q)),
  );
  const due = available.filter((id) => profile.patterns?.[id]?.due <= day);
  const score = (id) => {
    const record = profile.patterns?.[id];
    const recent = (record?.recent ?? [])
      .filter((a) => a.format !== 'choice' && !a.guided && !a.transfer)
      .slice(-6);
    const trouble = recent.filter((a) => !a.correct || a.hinted).length;
    const overdue = Math.max(0, (Date.parse(day) - Date.parse(record?.due)) / 86400000) || 0;
    return (record?.needsPractice ? 4 : 0) + trouble + Math.min(overdue, 10);
  };
  return due.sort((a, b) => score(b) - score(a));
}

export function focusFor(profile, day = dayKey(), suggested) {
  const due = priorityPatterns(profile, day);
  if (
    due.includes(suggested) &&
    (due[0] === suggested ||
      profile.patterns[due[0]]?.needsPractice === profile.patterns[suggested]?.needsPractice)
  )
    return suggested;
  if (due.length) return due[0];
  const intro = ['genus', 'dat-adjektiv', 'akk-adjektiv', 'wechsel-ort', 'dat-plural'];
  const fallback = intro.find((id) => !profile.patterns?.[id]);
  return (
    fallback ||
    grammar.filter((id) =>
      exercises.some((q) => q.pattern === id && q.level <= profile.level && productive(q)),
    )[profile.lessons % grammar.length] ||
    'dat-adjektiv'
  );
}

function hash(s) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  return h >>> 0;
}
export function shuffledOptions(q, seed = '') {
  return q.options
    .map((v, i) => ({ v, n: hash(seed + q.id + i) }))
    .sort((a, b) => a.n - b.n)
    .map((x) => x.v);
}
export function shuffledTokens(q, seed = '') {
  return q.tokens.map((t, i) => ({ t, i, n: hash(seed + q.id + i) })).sort((a, b) => a.n - b.n);
}
function choose(pool, profile, count, seed, used, day, preferDue = false) {
  function rank(question) {
    const item = profile.items[question.id];
    if (!item) return preferDue ? 1 : 0;
    if (preferDue && item.lastWrong && item.lastDay < day) return 0;
    if (item.lastDay < addDays(day, -3)) return 2;
    if (item.lastDay < day) return 3;
    return 4;
  }
  return pool
    .filter((q) => !used.has(q.id))
    .sort(
      (a, b) =>
        rank(a) - rank(b) ||
        (profile.items[a.id]?.attempts ?? 0) - (profile.items[b.id]?.attempts ?? 0) ||
        hash(seed + a.id) - hash(seed + b.id),
    )
    .slice(0, count);
}

export function buildQueue(profile, mode, skill, day, seed, suggested) {
  const available = exercises.filter((q) => q.level <= profile.level);
  const used = new Set(),
    queue = [];
  const put = (questions, count, phase, preferDue = false) => {
    for (const question of choose(questions, profile, count, seed, used, day, preferDue)) {
      queue.push({ id: question.id, format: queueFormat(question), retry: false, phase });
      used.add(question.id);
    }
  };
  if (mode === 'skill') {
    put(
      available.filter((q) => q.skill === skill),
      skill === 'schreiben' ? 1 : 6,
      'practice',
      true,
    );
    return queue;
  }
  const focus = focusFor(profile, day, suggested);
  const focusPool = available.filter((q) => q.pattern === focus && productive(q));
  const prior = profile.patterns?.[focus]?.lastItem;
  put(
    focusPool.filter((q) => q.id !== prior),
    1,
    'probe',
  );
  put(focusPool, 1, 'focus', focus === 'verb-praeposition');
  put(focusPool, Math.max(0, 6 - queue.length), 'focus');
  const mixed = available.filter(
    (q) => grammar.includes(q.pattern) && q.pattern !== focus && productive(q),
  );
  const articleTrouble =
    (profile.patterns?.[focus]?.recent ?? []).slice(-8).filter((a) => a.issues?.includes('artikel'))
      .length >= 2;
  const diagnosticContrast =
    articleTrouble && focus.endsWith('-adjektiv')
      ? { 'dat-adjektiv': 'dat-artikel', 'akk-adjektiv': 'akk-artikel', 'nom-adjektiv': 'genus' }[
          focus
        ]
      : null;
  const contrastId =
    diagnosticContrast ||
    contrast[focus] ||
    priorityPatterns(profile, day).find((id) => id !== focus);
  put(
    mixed.filter((q) => q.pattern === contrastId),
    1,
    'contrast',
    true,
  );
  const previousRead = available.filter((q) => q.skill === 'lesen');
  const stories = [...new Set(previousRead.map((q) => q.story))];
  const story = stories.toSorted(
    (a, b) =>
      (profile.stories?.[a] ?? 0) - (profile.stories?.[b] ?? 0) ||
      ((a - (profile.lessons % stories.length) + stories.length) % stories.length) -
        ((b - (profile.lessons % stories.length) + stories.length) % stories.length),
  )[0];
  if (profile.lessons % 3 === 1)
    put(
      available.filter((q) => q.pattern === 'fall-finden'),
      1,
      'strategy',
    );
  put(mixed, Math.max(0, 9 - queue.length), 'contrast', true);
  put(
    previousRead.filter((q) => q.story === story),
    2,
    'reading',
  );
  const spelling = available.filter((q) => q.skill === 'rechtschreibung');
  put(
    profile.lessons % 2 === 0
      ? spelling.filter((q) => q.type === 'dictation')
      : spelling.filter((q) => q.type === 'input'),
    1,
    'spelling',
  );
  put(
    available.filter((q) => q.type === 'writing' && q.story === story),
    1,
    'writing',
  );
  if (profile.lessons % 2 === 0 && queue.at(-1)?.phase === 'writing')
    queue.at(-1).taskPattern = focus;
  return queue;
}

export function currentSession(state, profileId, mode) {
  return (
    [...state.sessions]
      .reverse()
      .find((s) => s.profileId === profileId && !s.completedAt && (!mode || s.mode === mode)) ||
    null
  );
}

function recordPattern(profile, question, result, day, item) {
  const history = (profile.patterns ??= {});
  const record = (history[question.pattern] ??= { stage: 0, recent: [], due: day });
  const recognition = question.type === 'choice';
  const independent = result.correct && !result.hinted;
  const countsForSchedule =
    !recognition || ['sinn', 'fall-finden', 'kasus-verstehen'].includes(question.pattern);
  const delayed = record.needsPractice && record.due <= day;
  const advances =
    result.scored &&
    independent &&
    countsForSchedule &&
    !item.retry &&
    record.lastIndependentDay !== day &&
    record.lastFailureDay !== day &&
    record.due <= day &&
    (!delayed || question.id !== record.lastItem || question.pattern === 'verb-praeposition');

  if (
    result.scored &&
    !independent &&
    !(result.guided && result.correct) &&
    (!recognition || !result.correct || countsForSchedule)
  ) {
    record.stage = 0;
    record.due = addDays(day, 1);
    record.needsPractice = true;
    record.lastFailureDay = day;
    record.lastItem = question.id;
  } else if (advances) {
    record.due = addDays(day, intervals[Math.min(record.stage, intervals.length - 1)]);
    record.stage = Math.min(record.stage + 1, intervals.length - 1);
    record.needsPractice = false;
    record.lastItem = question.id;
    record.lastIndependentDay = day;
  }
  if (!item.retry || item.transfer) {
    record.recent.push({
      day,
      item: question.id,
      correct: result.correct,
      hinted: result.hinted,
      guided: result.guided,
      recovered: !!(advances && delayed),
      format: question.type,
      issues: result.issueCodes,
      transfer: !!item.transfer,
    });
    record.recent = record.recent.slice(-40);
  }
}

export function applyAction(input, action, now = new Date()) {
  const state = structuredClone(input),
    day = dayKey(now);
  const profile = state.profiles.find((p) => p.id === action.profileId);
  if (!profile) throw new Error('Dieses Profil wurde nicht gefunden.');
  if (action.type === 'profile') {
    if (
      typeof action.name !== 'string' ||
      !action.name.trim() ||
      action.name.trim().length > 30 ||
      ![1, 2].includes(action.level)
    )
      throw new Error('Bitte gib einen Namen mit höchstens 30 Zeichen und eine Lernstufe an.');
    profile.name = action.name.trim();
    profile.level = action.level;
    if (action.grade !== undefined) {
      if (!Number.isInteger(action.grade) || action.grade < 1 || action.grade > 13)
        throw new Error('Gib eine Klasse von 1 bis 13 an.');
      profile.grade = action.grade;
    }
    return state;
  }
  if (action.type === 'start') {
    if (
      !['daily', 'skill'].includes(action.mode) ||
      (action.mode === 'skill' && !skills.some((s) => s.id === action.skill))
    )
      throw new Error('Bitte wähle einen Lernbereich.');
    if (
      action.mode === 'daily' &&
      state.sessions.some(
        (s) =>
          s.profileId === profile.id &&
          s.mode === 'daily' &&
          s.completedAt &&
          dayKey(new Date(s.completedAt)) === day,
      )
    )
      throw new Error('Deine Tageslektion ist geschafft. Du kannst jetzt gezielt üben.');
    if (currentSession(state, profile.id, action.mode)) return state;
    const id = crypto.randomUUID();
    const queue = buildQueue(profile, action.mode, action.skill, day, id, action.suggested);
    state.sessions.push({
      id,
      profileId: profile.id,
      mode: action.mode,
      skill: action.mode === 'daily' ? null : action.skill,
      day,
      focus: action.mode === 'daily' ? focusFor(profile, day, action.suggested) : null,
      queue,
      index: 0,
      results: [],
      draft: '',
      startedAt: now.toISOString(),
      completedAt: null,
      seconds: 0,
    });
    if (state.sessions.length > 100) {
      const removable = state.sessions.findIndex((s) => s.completedAt);
      if (removable >= 0) state.sessions.splice(removable, 1);
    }
    return state;
  }
  const session = state.sessions.find(
    (s) => s.id === action.sessionId && s.profileId === profile.id,
  );
  if (!session) throw new Error('Die Lektion wurde nicht gefunden. Bitte lade neu.');
  if (action.type === 'review') {
    const r = session.results.find(
      (r) => r.index === action.index && itemMap.get(r.itemId)?.type === 'writing',
    );
    if (!r || !['reviewed', 'practice'].includes(action.review))
      throw new Error('Diese Rückmeldung ist ungültig.');
    r.review = action.review;
    return state;
  }
  if (session.completedAt) throw new Error('Diese Lektion ist bereits abgeschlossen.');
  if (action.index !== session.index)
    throw new Error('Die Lektion wurde auf einem anderen Gerät weitergeführt. Bitte lade neu.');
  const item = session.queue[session.index],
    q = questionFor(item);
  if (action.type === 'draft') {
    if (
      q.type !== 'writing' ||
      typeof action.response !== 'string' ||
      action.response.length > 4000
    )
      throw new Error('Der Entwurf ist ungültig.');
    session.draft = action.response;
    return state;
  }
  const existing = session.results.find((r) => r.index === session.index);
  if (action.type === 'advance') {
    if (!existing) throw new Error('Prüfe zuerst deine Antwort.');
    session.index++;
    session.draft = '';
    if (session.index >= session.queue.length) complete();
    return state;
  }
  if (action.type !== 'answer') throw new Error('Diese Aktion ist nicht verfügbar.');
  if (existing) return state;
  if (
    typeof action.response !== 'string' ||
    !action.response.trim() ||
    action.response.length > 4000
  )
    throw new Error('Bitte gib zuerst eine Antwort ein.');
  if (q.type === 'writing' && action.response.trim().length < 15)
    throw new Error('Schreibe bitte mindestens einen vollständigen Satz.');
  if (q.type === 'choice' && !action.giveUp && !q.options.includes(action.response))
    throw new Error('Bitte wähle eine der Antworten.');
  const diagnosis = assessAnswer(q, action.response, action.giveUp);
  if (action.aiAttempt === true) session.aiRequests = Math.min((session.aiRequests ?? 0) + 1, 2);
  const ai = action.ai;
  const aiIssue = [
    'artikel',
    'adjektiv',
    'nomen',
    'praeposition',
    'kasus',
    'satzbau',
    'grossschreibung',
    'wortende',
    'wort_fehlt',
    'schreibung',
  ];
  const usableAi =
    q.type === 'input' &&
    !action.giveUp &&
    !diagnosis.correct &&
    !diagnosis.possibleTypo &&
    ai &&
    typeof ai === 'object' &&
    Array.isArray(ai.issues) &&
    ai.issues.length <= 3 &&
    ai.issues.every((code) => aiIssue.includes(code));
  // AI supplies advisory labels. A model answer alone never upgrades mastery.
  const result = {
    index: session.index,
    itemId: q.id,
    response: action.response,
    ...diagnosis,
    hinted: !!action.hinted || (session.index === 1 && item.phase === 'focus'),
    guided: session.index === 1 && item.phase === 'focus',
    retry: item.retry,
    transfer: !!item.transfer,
    day,
    format: q.type,
    review: q.type === 'writing' ? 'pending' : null,
  };
  if (
    usableAi &&
    ai.issues.length &&
    (result.issueCodes.includes('unsicher') ||
      ai.issues.some((code) => result.issueCodes.includes(code)))
  ) {
    result.issueCodes = [
      ...new Set([...result.issueCodes.filter((code) => code !== 'unsicher'), ...ai.issues]),
    ].slice(0, 3);
    result.aiReviewed = true;
  }
  if (
    usableAi &&
    ai.verdict === 'variant' &&
    result.issueCodes.every((code) =>
      ['unsicher', 'praeposition', 'satzbau', 'kasus'].includes(code),
    )
  ) {
    result.scored = false;
    result.correct = null;
    result.issueCodes = [];
    result.possibleVariant = true;
  }
  if (q.type === 'writing') result.checks = q.checks.map((_, i) => action.checks?.[i] === true);
  session.results.push(result);
  session.seconds += Math.max(0, Math.min(300, Number(action.seconds) || 0));
  const ps = profile.stats[q.skill] ?? { tries: 0, independent: 0, assisted: 0, recent: [] };
  profile.stats[q.skill] = ps;
  if (!item.retry && (isScored(result) || q.type === 'writing')) {
    ps.tries++;
    if (result.correct && !result.hinted && q.type !== 'choice') ps.independent++;
    if (result.correct && result.hinted) ps.assisted++;
    if (isScored(result)) {
      ps.recent.push({ item: q.id, day, ok: result.correct && !result.hinted });
      ps.recent = ps.recent.slice(-20);
    }
  }
  if (q.type !== 'writing') {
    const seen = profile.items[q.id] ?? { attempts: 0 };
    profile.items[q.id] = {
      attempts: seen.attempts + 1,
      lastDay: day,
      lastWrong: result.correct === false,
    };
    recordPattern(profile, q, result, day, item);
  }
  if (result.correct === false && !item.retry && session.queue.filter((x) => x.retry).length < 2) {
    const used = new Set(session.queue.map((entry) => entry.id));
    const pool = exercises.filter(
      (question) =>
        question.pattern === q.pattern &&
        question.level <= profile.level &&
        queueFormat(question) === q.type &&
        question.story === q.story,
    );
    const [alternative] = choose(pool, profile, 1, session.id, used, day);
    if (alternative)
      session.queue.push({
        id: alternative.id,
        format: queueFormat(alternative),
        retry: true,
        transfer: true,
        phase: 'transfer',
      });
  }
  return state;
  function complete() {
    session.completedAt = now.toISOString();
    if (session.mode === 'daily') {
      profile.lessons++;
      const story = session.queue
        .map((entry) => findItem(entry.id))
        .find((q) => q?.skill === 'lesen')?.story;
      if (story !== undefined) {
        profile.stories ??= {};
        profile.stories[story] = (profile.stories[story] ?? 0) + 1;
      }
    }
    const d = profile.days[day] ?? { lessons: 0, seconds: 0 };
    d.lessons++;
    d.seconds += session.seconds;
    profile.days[day] = d;
  }
}
