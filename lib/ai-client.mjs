import { evaluate } from './answer-check.mjs';
import { priorityPatterns, patterns } from './learning.mjs';

export const aiSettingsKey = 'sprachpfad-ai-settings-v1';
export const aiTokenKey = 'sprachpfad-ai-access-v1';

export function safeEndpoint(value) {
  const url = new URL(value);
  const local = ['localhost', '127.0.0.1'].includes(url.hostname);
  if (
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    (url.protocol !== 'https:' && !(local && url.protocol === 'http:'))
  ) {
    throw new Error('Verwende die HTTPS-Adresse deiner Schnittstelle.');
  }
  return url.href.replace(/\/$/, '');
}

export function readAiSettings() {
  try {
    const settings = JSON.parse(localStorage.getItem(aiSettingsKey));
    return settings?.url ? { ...settings, url: safeEndpoint(settings.url) } : null;
  } catch {
    return null;
  }
}

export async function requestAi(settings, operation, data = {}) {
  try {
    const token = sessionStorage.getItem(aiTokenKey);
    if (!settings?.url || !token || (operation !== 'demo' && !settings.enabled)) return null;
    const response = await fetch(safeEndpoint(settings.url), {
      method: 'POST',
      credentials: 'omit',
      redirect: 'error',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ operation, ...data }),
      signal: AbortSignal.timeout(4800),
    });
    if (response.ok) return await response.json();
  } catch {
    /* Continue with the local lesson when the service is unavailable. */
  }
  return null;
}

export function answerForAi(question, value) {
  if (question?.type !== 'input' || !question.pattern || evaluate(question, value)) return null;
  // Scope live requests to short answers on a specific exercise. Free texts and
  // any unexpected character (including digits, URLs or e-mail syntax) stay local.
  const response = value.trim().normalize('NFC');
  if (!/^[\p{L}\p{M} ,.'’\-]{1,80}$/u.test(response) || response.split(/\s+/).length > 9)
    return null;
  return { itemId: question.id, answer: response };
}

export function planForAi(profile, day) {
  const choices = priorityPatterns(profile, day).slice(0, 4);
  if (choices.length < 2) return null;
  const candidates = choices.map((id) => {
    const item = profile.patterns[id];
    const samples = item.recent
      .filter(
        (r) => r.format !== 'choice' && !r.transfer && !r.guided && typeof r.correct === 'boolean',
      )
      .slice(-8);
    const issues = Object.fromEntries(
      [...new Set(samples.flatMap((r) => r.issues ?? []))].map((issue) => [
        issue,
        samples.filter((r) => r.issues?.includes(issue)).length,
      ]),
    );
    return {
      id,
      needsPractice: !!item.needsPractice,
      attempts: samples.length,
      independent: samples.filter((r) => r.correct && !r.hinted).length,
      issues,
    };
  });
  return candidates.filter((c) => patterns[c.id]).some((c) => c.attempts >= 2)
    ? { candidates }
    : null;
}
