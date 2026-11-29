import test from 'node:test';
import assert from 'node:assert/strict';
import { handleAi } from '../api/worker.mjs';
import { answerForAi } from '../lib/ai-client.mjs';
import { findItem } from '../lib/learning.mjs';

const origin = 'https://example.com';
const token = 'synthetic-token-for-test-12345';
const env = {
  APP_ORIGINS: origin,
  APP_ACCESS_TOKEN: token,
  OPENAI_API_KEY: 'fake',
  AI_RATE_LIMIT: { limit: async () => ({ success: true }) },
};
const request = (payload, from = origin, auth = token) =>
  new Request('https://worker.example.com', {
    method: 'POST',
    headers: { Origin: from, 'Content-Type': 'application/json', Authorization: 'Bearer ' + auth },
    body: JSON.stringify(payload),
  });
const provider = (result) =>
  Response.json({
    status: 'completed',
    output: [{ content: [{ type: 'output_text', text: JSON.stringify(result) }] }],
  });

test('Default configuration only sends the hard-coded fictional sample', async () => {
  const answer = { operation: 'demo', answer: 'DO NOT SEND' };
  const response = await handleAi(request(answer), env, async (url, options) => {
    assert.equal(url, 'https://api.openai.com/v1/responses');
    const data = JSON.parse(options.body);
    assert.equal(data.store, false);
    assert.equal(data.text.format.strict, true);
    assert(!data.input.includes(answer.answer));
    return provider({ verdict: 'mismatch', issues: ['adjektiv'] });
  });
  assert.deepEqual(await response.json(), {
    verdict: 'mismatch',
    issues: ['adjektiv'],
    demo: true,
  });
  const disallowed = await handleAi(
    request({ ...answer, operation: 'score', itemId: 'muster-dat-adjektiv-1' }),
    env,
    () => assert.fail('Called model'),
  );
  assert.equal(disallowed.status, 403);
});
test('A parent access code and approved origin are required', async () => {
  const deny = () => assert.fail('Called model');
  assert.equal(
    (await handleAi(request({ operation: 'demo' }, 'https://other.example'), env, deny)).status,
    403,
  );
  assert.equal(
    (await handleAi(request({ operation: 'demo' }, origin, 'wrong'), env, deny)).status,
    401,
  );
});
test('Free texts, links and exact answers are omitted from the client request', () => {
  const exercise = findItem('muster-dat-adjektiv-1');
  assert.equal(answerForAi(findItem('schreiben-001'), 'Some draft text'), null);
  assert.equal(answerForAi(exercise, 'max@example.com'), null);
  assert.equal(answerForAi(exercise, exercise.answers[0]), null);
  assert.deepEqual(answerForAi(exercise, 'einem blaue Stift'), {
    itemId: exercise.id,
    answer: 'einem blaue Stift',
  });
});
test('Planning uses only sanitized counts and rejects an unknown model focus', async () => {
  const candidate = (id) => ({
    id,
    attempts: 2,
    independent: 0,
    needsPractice: true,
    issues: { adjektiv: 2 },
    privateText: 'Discard',
  });
  const req = request({
    operation: 'plan',
    candidates: [candidate('genus'), candidate('dat-adjektiv')],
  });
  const out = await handleAi(req, { ...env, ALLOW_LEARNER_DATA: 'yes' }, async (_, options) => {
    assert(!JSON.parse(options.body).input.includes('Discard'));
    return provider({ focus: 'not-a-pattern' });
  });
  assert.equal(out.status, 503);
});
test('The rate limit prevents provider calls', async () => {
  const out = await handleAi(
    request({ operation: 'demo' }),
    { ...env, AI_RATE_LIMIT: { limit: async () => ({ success: false }) } },
    () => assert.fail('Called model'),
  );
  assert.equal(out.status, 429);
});
