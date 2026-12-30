import test from 'node:test';
import assert from 'node:assert/strict';
import {
  initialState,
  applyAction,
  currentSession,
  exercises,
  evaluate,
  dayKey,
  buildQueue,
  skillStatus,
  findItem,
  changedParts,
  addDays,
  questionFor,
  patterns,
  focusFor,
  migrateStudyHistory,
} from '../lib/learning.mjs';
import { parseBackup } from '../lib/backup.mjs';
import { writingStructure } from '../lib/writing-transfer.mjs';
import { assessAnswer } from '../lib/answer-check.mjs';
const t = new Date('2026-09-30T12:00:00Z');
const p = 'kind-6';

test('All article gaps accept the article alone or with the matching noun', () => {
  const items = exercises.filter((q) =>
    ['genus', 'dat-artikel', 'akk-artikel'].includes(q.pattern),
  );
  assert.equal(items.length, 90);
  for (const item of items) {
    const q = questionFor({ id: item.id, format: 'input' });
    assert.ok(q.articleNoun, q.id);
    const article = q.answers[0].split(' ')[0];
    for (const response of [
      article,
      article.toUpperCase() + '.',
      '  ' + article + '\u200b ',
      article + '\u00a0' + q.articleNoun + '.',
    ]) {
      assert.deepEqual(
        assessAnswer(q, response),
        { scored: true, correct: true, issueCodes: [] },
        q.id,
      );
    }
    const wrong = article === 'der' ? 'die' : 'der';
    assert.equal(evaluate(q, wrong), false);
    assert.equal(evaluate(q, wrong + ' ' + q.articleNoun), false);
    assert.equal(evaluate(q, article + ' anderes Wort'), false);
    assert.equal(evaluate(q, 'der die das'), false);
  }
  const phrase = exercises.find((q) => q.pattern === 'dat-adjektiv' && !q.legacy);
  assert.equal(evaluate(phrase, phrase.answers[0].split(' ')[0]), false);
});

test('Persistent genus errors change the focus, leave contrast items, and change treatment on return', () => {
  let state = initialState();
  const history = [];
  let adaptedAt;
  let returned = false;
  for (let day = 0; day < 60; day++) {
    const now = new Date(t.getTime() + day * 86400000);
    state = applyAction(
      state,
      { type: 'start', profileId: p, mode: 'daily', suggested: 'genus' },
      now,
    );
    const lesson = currentSession(state, p);
    history.push(lesson.focus);
    assert(history.slice(-4).filter((id) => id === lesson.focus).length < 4);
    if (adaptedAt !== undefined && day <= adaptedAt + 2) {
      assert.notEqual(lesson.focus, 'genus');
      assert(
        lesson.queue.some(
          (entry) => entry.phase === 'contrast' && findItem(entry.id).pattern === 'genus',
        ),
      );
    }
    if (adaptedAt !== undefined && day > adaptedAt + 2 && lesson.focus === 'genus' && !returned) {
      assert.equal(findItem(lesson.queue[0].id).pattern, 'genus');
      assert.equal(
        lesson.queue.filter(
          (entry) => entry.phase === 'focus' && findItem(entry.id).pattern === 'genus-verstehen',
        ).length,
        3,
      );
      returned = true;
    }
    while (currentSession(state, p)) {
      const session = currentSession(state, p);
      const q = questionFor(session.queue[session.index]);
      const wrong =
        q.pattern === 'genus' || (q.type !== 'writing' && (session.index + day) % 5 === 0);
      state = next(answer(state, { now, wrong }), now);
    }
    if (adaptedAt === undefined && state.profiles[0].interventions?.genus) {
      adaptedAt = day;
      assert.equal(state.profiles[0].patterns.genus.probes.length, 5);
      assert.equal(state.profiles[0].interventions.genus.correct, 0);
    }
  }
  const record = state.profiles[0].patterns.genus;
  assert(returned);
  assert(history.filter((id) => id === 'genus').length < 45);
  assert.equal(record.probes.length, history.filter((id) => id === 'genus').length);
  assert.equal(new Set(record.probes.map((probe) => probe.day)).size, record.probes.length);
  assert.deepEqual(parseBackup(JSON.stringify(state)), state);
});

test('A saved first answer remains the only scored attempt after self-correction', () => {
  let state = start();
  const session = currentSession(state, p);
  const q = questionFor(session.queue[0]);
  const action = { profileId: p, sessionId: session.id, index: 0 };
  state = applyAction(
    state,
    { ...action, type: 'answer', response: 'eine völlig andere Antwort' },
    t,
  );
  const original = state.sessions[0].results[0];
  assert.equal(original.phase, 'probe');
  assert.equal(original.correct, false);
  assert.equal(original.repair.status, 'pending');
  assert.throws(() => next(state), /Verbesserung/);
  state = parseBackup(JSON.stringify(state));
  state = applyAction(state, { ...action, type: 'repair', response: q.answers[0] }, t);
  assert.equal(state.sessions[0].results[0].response, original.response);
  assert.equal(state.sessions[0].results[0].correct, false);
  assert.deepEqual(state.sessions[0].results[0].repair, {
    status: 'attempted',
    response: q.answers[0],
    correct: true,
  });
  assert.equal(state.profiles[0].stats.artikel.tries, 1);
  assert.equal(state.profiles[0].patterns.genus.recent[0].phase, 'probe');
  assert.throws(
    () => applyAction(state, { ...action, type: 'repair', skip: true }, t),
    /keine Verbesserung/,
  );
  assert.equal(next(state).sessions[0].index, 1);
});

test('Backfill keeps unique verified focus checks after old sessions are pruned', () => {
  let state = start();
  while (currentSession(state, p)) state = next(answer(state));
  const s = state.sessions[0];
  const record = state.profiles[0].patterns.genus;
  delete state.studyVersion;
  delete s.results[0].phase;
  delete record.probes;
  delete record.recent[0].phase;
  state.sessions.push({ ...structuredClone(s), id: 'duplicate-day' });
  migrateStudyHistory(state);
  assert.deepEqual(record.probes, [{ day: '2026-09-30', correct: true }]);
  assert.equal(s.results[0].phase, 'probe');
  assert.equal(record.recent[0].phase, 'probe');
  state.sessions = [];
  assert.deepEqual(migrateStudyHistory(state).profiles[0].patterns.genus.probes, record.probes);
});

test('Small pools, guided samples and selection answers cannot stand in for production', () => {
  const profile = initialState().profiles[0];
  const today = dayKey(t);
  profile.patterns = Object.fromEntries(
    ['relativsatz', 'n-deklination', 'kasus-verstehen'].map((id) => [
      id,
      { needsPractice: true, due: today, recent: [] },
    ]),
  );
  assert.equal(focusFor(profile, today, 'relativsatz'), 'kasus-verstehen');
  assert.equal(focusFor(profile, today, 'n-deklination'), 'kasus-verstehen');
  const sample = exercises.find((q) => q.id.startsWith('wer-handelt-'));
  profile.stats.faelle = { recent: [{ item: sample.id, format: 'choice', ok: true }] };
  assert.equal(skillStatus(profile, 'faelle').score, null);
  let state = start();
  const s = state.sessions[0];
  s.queue.splice(1, 0, s.queue.splice(6, 1)[0]);
  state = next(answer(state));
  state = next(answer(state));
  state = answer(state);
  assert.equal(state.sessions[0].results[1].guided, false);
  assert.equal(state.sessions[0].results[2].guided, true);
});

test('A model variant preserves the local finding; writing markers remain advisory', () => {
  let state = start();
  const q = exercises.find(
    (item) => item.pattern === 'verb-praeposition' && item.answers[0] === 'auf',
  );
  const s = state.sessions[0];
  s.queue[0] = { id: q.id, format: 'input', phase: 'probe', retry: false };
  state = applyAction(
    state,
    {
      type: 'answer',
      profileId: p,
      sessionId: s.id,
      index: 0,
      response: 'gegen',
      ai: { verdict: 'variant', issues: ['praeposition'] },
    },
    t,
  );
  const result = state.sessions[0].results[0];
  assert.equal(result.possibleVariant, true);
  assert.equal(result.correct, null);
  assert.equal(result.localDiagnosis.correct, false);
  assert(result.localDiagnosis.issueCodes.length);
  assert.equal(state.profiles[0].stats.praepositionen.tries, 0);
  assert.equal(writingStructure('dat-adjektiv', 'Ich schneide mit einer kleinen Schere.'), true);
  assert.equal(writingStructure('dat-adjektiv', 'Ich schneide das Papier klein.'), false);
  assert.equal(writingStructure(undefined, 'Ich schneide das Papier klein.'), null);
});
function start(state = initialState(), mode = 'daily', skill) {
  return applyAction(state, { type: 'start', profileId: p, mode, skill }, t);
}
function answer(state, { wrong = false, hinted = false, now = t } = {}) {
  const s = currentSession(state, p),
    q = questionFor(s.queue[s.index]);
  return applyAction(
    state,
    {
      type: 'answer',
      profileId: p,
      sessionId: s.id,
      index: s.index,
      response:
        q.type === 'writing'
          ? 'Ich schreibe einen vollständigen Satz.'
          : wrong
            ? 'unsicher'
            : q.answers[0],
      giveUp: wrong,
      hinted,
      seconds: 30,
    },
    now,
  );
}
function next(state, now = t) {
  const s = currentSession(state, p);
  return applyAction(
    state,
    { type: 'advance', profileId: p, sessionId: s.id, index: s.index },
    now,
  );
}
test('Content has unique IDs, evaluable answers and valid choices', () => {
  assert.equal(new Set(exercises.map((q) => q.id)).size, exercises.length);
  for (const q of exercises) {
    if (q.type === 'writing') continue;
    assert(q.answers.length);
    assert(evaluate(q, q.answers[0]), q.id);
    if (q.type === 'choice') assert(q.options.includes(q.answers[0]), q.id);
    if (q.type === 'order') assert(evaluate(q, q.tokens.join(' ')));
  }
});
test('Spelling retains capitalization and umlauts', () => {
  const q = exercises.find((q) => q.answers[0] === 'Häuser');
  assert(evaluate(q, '  Häuser  '));
  assert(!evaluate(q, 'häuser'));
  assert(!evaluate(q, 'Hauser'));
});
test('All levels and learning days build varied valid queues', () => {
  for (const level of [1, 2])
    for (let lessons = 0; lessons < 35; lessons++) {
      const profile = { ...initialState().profiles[0], level, lessons };
      const q = buildQueue(profile, 'daily', null, dayKey(t), String(lessons));
      assert.equal(q.length, 13);
      assert.equal(new Set(q.map((x) => x.id)).size, q.length);
      assert(q.some((x) => exercises.find((y) => y.id === x.id).type === 'writing'));
      for (const x of q) assert(exercises.find((y) => y.id === x.id).level <= level);
    }
});
test('Profiles isolated; completed daily lesson increments once', () => {
  let state = start();
  while (currentSession(state, p)) {
    state = answer(state);
    state = next(state);
  }
  assert.equal(state.profiles[0].lessons, 1);
  assert.equal(state.profiles[1].lessons, 0);
  assert.deepEqual(state.profiles[1].stats, {});
  assert.throws(() => start(state), /geschafft/);
  assert.equal(state.profiles[0].stats.schreiben.independent, 0);
  assert.equal(skillStatus(state.profiles[0], 'schreiben').score, null);
});
test('Repeated submission never advances or duplicates results', () => {
  let state = answer(start());
  const s = currentSession(state, p);
  const repeated = answer(state);
  assert.equal(repeated.sessions[0].index, 0);
  assert.equal(repeated.sessions[0].results.length, 1);
  assert.equal(s.results.length, 1);
  assert.equal(next(repeated).sessions[0].index, 1);
});
test('Wrong answers get different examples without inflating the main score', () => {
  let state = start(initialState(), 'skill', 'artikel');
  state = answer(state, { wrong: true });
  const session = state.sessions[0],
    id = session.queue[0].id;
  assert.equal(session.queue.length, 7);
  assert.notEqual(session.queue.at(-1).id, id);
  assert.equal(session.queue.at(-1).transfer, true);
  assert.equal(state.profiles[0].patterns.genus.stage, 0);
  assert.equal(state.profiles[0].patterns.genus.due, '2026-10-01');
  state = next(state);
  while (currentSession(state, p)) {
    state = answer(state);
    state = next(state);
  }
  assert.equal(state.profiles[0].stats.artikel.tries, 6);
  assert.equal(state.profiles[0].patterns.genus.stage, 0);
  assert(state.profiles[0].patterns.genus.recent.some((r) => r.transfer && r.correct));
});
test('Hints count separately and prevent a mastery increase', () => {
  const state = answer(start(initialState(), 'skill', 'artikel'), { hinted: true }),
    profile = state.profiles[0];
  assert.equal(profile.stats.artikel.independent, 0);
  assert.equal(profile.stats.artikel.assisted, 1);
  assert.equal(profile.patterns.genus.stage, 0);
  assert.equal(profile.patterns.genus.due, '2026-10-01');
});
test('Optional draft remains available without blocking the daily lesson', () => {
  let state = start(initialState(), 'skill', 'schreiben');
  const s = currentSession(state, p, 'skill');
  state = applyAction(
    state,
    { type: 'draft', profileId: p, sessionId: s.id, index: 0, response: 'Mein Entwurf' },
    t,
  );
  state = start(state);
  assert.equal(state.sessions.length, 2);
  assert.equal(currentSession(state, p, 'skill').draft, 'Mein Entwurf');
  assert.equal(currentSession(state, p, 'daily').mode, 'daily');
  assert.deepEqual(state.profiles[0].stats, {});
});
test('A case error is revisited with a different example the next day', () => {
  const base = initialState();
  base.profiles[0].lessons = 3;
  let state = start(base, 'skill', 'endungen');
  state = answer(state, { wrong: true });
  const missed = findItem(state.sessions[0].queue[0].id);
  assert.equal(state.profiles[0].patterns[missed.pattern].due, '2026-10-01');
  const later = new Date('2026-10-01T12:00:00Z');
  state = applyAction(state, { type: 'start', profileId: p, mode: 'daily' }, later);
  const daily = currentSession(state, p, 'daily');
  assert.equal(daily.queue[0].phase, 'probe');
  assert.equal(findItem(daily.queue[0].id).pattern, missed.pattern);
  assert.notEqual(daily.queue[0].id, missed.id);
  state = answer(state, { now: later });
  const pattern = state.profiles[0].patterns[missed.pattern];
  assert.equal(pattern.needsPractice, false);
  assert.equal(pattern.recent.at(-1).recovered, true);
  assert.equal(state.profiles[1].patterns, undefined);
});
test('Short typed answers accept valid contractions and identify target changes', () => {
  const place = findItem('muster-wechsel-ort-2');
  assert(evaluate(place, 'im Park'));
  assert(evaluate(place, 'in dem Park.'));
  assert(!evaluate(place, 'in den Park'));
  assert.deepEqual(changedParts(findItem('muster-dat-adjektiv-1'), 'ein blauer Stift'), [
    'Artikel / Begleiter',
    'Adjektivendung',
  ]);
});
test('Cross-midnight completion counts toward completion day', () => {
  let state = start();
  const tomorrow = new Date('2026-10-01T12:00:00Z');
  while (currentSession(state, p)) {
    state = answer(state, { now: tomorrow });
    state = next(state, tomorrow);
  }
  assert.throws(
    () => applyAction(state, { type: 'start', profileId: p, mode: 'daily' }, tomorrow),
    /geschafft/,
  );
  assert.equal(state.profiles[0].days['2026-10-01'].lessons, 1);
});
test('Local day handles Berlin DST; unknown actions are rejected', () => {
  assert.equal(dayKey(new Date('2026-09-30T22:10:00Z')), '2026-10-01');
  assert.throws(() =>
    applyAction(initialState(), { type: 'start', profileId: 'missing', mode: 'daily' }, t),
  );
  assert.throws(() =>
    applyAction(
      initialState(),
      { type: 'start', profileId: p, mode: 'skill', skill: 'missing' },
      t,
    ),
  );
});

test('Every item produces a known pattern and the first lesson includes six productive genus examples', () => {
  assert(exercises.every((q) => Object.hasOwn(patterns, q.pattern)));
  const queue = buildQueue(initialState().profiles[0], 'daily', null, dayKey(t), 'checked');
  assert.equal(
    queue
      .slice(0, 6)
      .filter(
        (entry) => questionFor(entry).pattern === 'genus' && questionFor(entry).type === 'input',
      ).length,
    6,
  );
  assert.equal(queue.filter((entry) => questionFor(entry).type === 'dictation').length, 1);
});
test('Thirty practice days preserve reading novelty before spaced repeats', () => {
  let state = initialState();
  const stories = [];
  for (let i = 0; i < 30; i++) {
    const now = new Date(addDays(dayKey(t), i) + 'T12:00:00Z');
    state = applyAction(state, { type: 'start', profileId: p, mode: 'daily' }, now);
    const queue = currentSession(state, p).queue;
    stories.push(queue.map(questionFor).find((q) => q.skill === 'lesen').story);
    while (currentSession(state, p)) {
      state = answer(state, { now });
      state = next(state, now);
    }
  }
  assert.equal(new Set(stories.slice(0, 16)).size, 16);
  assert(stories.every((story, i) => i === 0 || story !== stories[i - 1]));
});
test('Plausible stem slip and lowercase are distinguished from a missing ending', async () => {
  const { assessAnswer } = await import('../lib/answer-check.mjs');
  const q = findItem('muster-dat-adjektiv-1');
  assert.deepEqual(assessAnswer(q, 'einem blauen stift').issueCodes, ['grossschreibung']);
  assert.equal(assessAnswer(q, 'einem blauen Slift').possibleTypo, true);
  assert.deepEqual(assessAnswer(q, 'einem blau Stift').issueCodes, ['adjektiv']);
  assert.deepEqual(assessAnswer(q, 'einem Stift').issueCodes, ['wort_fehlt', 'adjektiv']);
});
test('A legacy multiple choice hit does not advance a grammar pattern', () => {
  const base = start(initialState(), 'skill', 'artikel');
  base.sessions[0].queue[0] = { id: 'artikel-001', retry: false };
  const state = answer(base);
  assert.equal(state.profiles[0].patterns.genus.stage, 0);
  assert.equal(state.profiles[0].patterns.genus.recent[0].format, 'choice');
});

test('The built-in teaching example does not reset a successful pattern', () => {
  let state = answer(start());
  const record = state.profiles[0].patterns.genus;
  const before = [record.stage, record.due];
  state = next(state);
  state = answer(state);
  const after = state.profiles[0].patterns.genus;
  assert.deepEqual([after.stage, after.due], before);
  assert.equal(after.needsPractice, false);
  assert.equal(state.sessions[0].results[1].guided, true);
});

test('An allowed AI priority changes both the lesson block and the writing prompt', () => {
  const state = initialState();
  const profile = state.profiles[0];
  const entry = { stage: 0, due: dayKey(t), needsPractice: true, recent: [] };
  profile.patterns = { genus: { ...entry }, 'dat-adjektiv': { ...entry } };
  const planned = applyAction(
    state,
    { type: 'start', profileId: p, mode: 'daily', suggested: 'dat-adjektiv' },
    t,
  );
  const lesson = currentSession(planned, p);
  assert.equal(lesson.focus, 'dat-adjektiv');
  assert(lesson.queue.slice(0, 6).every((item) => questionFor(item).pattern === 'dat-adjektiv'));
  assert.match(questionFor(lesson.queue.at(-1)).prompt, /bastelst/);
});
