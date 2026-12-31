import test from 'node:test';
import assert from 'node:assert/strict';
import { applyAction, initialState, questionSnapshot, exercises } from '../lib/learning.mjs';
import { queueFormat } from '../lib/curriculum.mjs';
import { prepareHistory } from '../lib/lesson-store.mjs';
import { answerCsv, archiveRows } from '../lib/answer-archive.mjs';
import { parseBackup } from '../lib/backup.mjs';

test('Questions retain dictation, reading text, offered choices and the presented prompt', () => {
  for (const q of exercises) {
    const format = queueFormat(q);
    const snapshot = questionSnapshot({ id: 'demo', queue: [{ id: q.id, format }] }, 0);
    assert.ok(snapshot.prompt);
    if (format === 'dictation') assert.equal(snapshot.audio, q.audio);
    if (format === 'choice') assert.ok(snapshot.options.includes(q.answers[0]));
    if (q.context) assert.ok(snapshot.passage.includes(q.context.text));
  }
});

test('Archiving more than 100 lessons preserves earlier answers and their exact wording', () => {
  const profileId = 'kind-6';
  const start = { type: 'start', profileId, mode: 'skill', skill: 'schreiben' };
  let state = initialState();
  for (let i = 0; i < 102; i++) {
    state = applyAction(state, start);
    const common = { profileId, sessionId: state.sessions.at(-1).id, index: 0 };
    state = applyAction(state, {
      ...common,
      type: 'answer',
      response: 'Mein Text mit „ä“; "Zitat"\nZeile ' + i,
    });
    state = applyAction(state, { ...common, type: 'advance' });
  }
  const original = state.sessions[0].results[0];
  original.question.prompt = 'Früherer Aufgabentext';
  delete state.sessions[1].results[0].question;
  const restored = prepareHistory(parseBackup(JSON.stringify(state)));
  const rows = archiveRows(restored.sessions);
  assert.equal(rows.length, 102);
  assert.equal(rows.at(-1).prompt.startsWith('Früherer Aufgabentext'), true);
  assert.equal(rows.at(-2).source, 'Frage rekonstruiert');
  const csv = answerCsv({ name: '=1+1' }, rows);
  assert.ok(csv.includes('"\'=1+1"'));
  assert.ok(csv.includes('"Mein Text mit „ä“; ""Zitat""\nZeile 0"'));
});

test('An open lesson records the original answer and subsequent correction in one row', () => {
  const profileId = 'kind-6';
  let state = applyAction(initialState(), { type: 'start', profileId, mode: 'daily' });
  const common = { profileId, sessionId: state.sessions[0].id, index: 0 };
  state = applyAction(state, { ...common, type: 'answer', response: 'falsch' });
  const previous = state;
  const solution = state.sessions[0].results[0].question.solution;
  state = applyAction(state, { ...common, type: 'repair', response: solution });
  assert.equal(archiveRows(previous.sessions)[0].corrected, 'Offen');
  const [row] = archiveRows(state.sessions);
  assert.equal(row.response, 'falsch');
  assert.equal(row.status, 'Falsch');
  assert.equal(row.correction, solution);
  assert.equal(row.corrected, 'Richtig');
});
