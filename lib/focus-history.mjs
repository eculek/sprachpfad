export const lessonPhases = [
  'probe',
  'focus',
  'contrast',
  'strategy',
  'reading',
  'spelling',
  'writing',
  'transfer',
  'practice',
];

const meaningPatterns = {
  genus: 'genus-verstehen',
  'dat-adjektiv': 'dativ-verstehen',
  'akk-adjektiv': 'kasus-verstehen',
  'dat-artikel': 'dativ-verstehen',
  'akk-artikel': 'kasus-verstehen',
  'dat-plural': 'dativ-verstehen',
  'wechsel-ort': 'ort-ziel-verstehen',
  'wechsel-ziel': 'ort-ziel-verstehen',
  'kasus-verstehen': 'fall-finden',
};

export function changedPractice(profile, pattern) {
  return profile.interventions?.[pattern] ? (meaningPatterns[pattern] ?? 'repair') : null;
}

export function coolingPatterns(profile) {
  return Object.keys(profile.interventions ?? {}).filter(
    (id) => profile.lessons < profile.interventions[id].blockedUntil,
  );
}

export function focusAllowed(profile, id) {
  return (
    !coolingPatterns(profile).includes(id) &&
    (profile.focusLog?.slice(-3).filter((pattern) => pattern === id).length ?? 0) < 3
  );
}

export function firstFocus(queue, index) {
  return index === queue.findIndex((entry) => entry.phase === 'focus');
}

function storeProbe(profile, session) {
  const result = session.results.find((r) => r.phase === 'probe' && !r.retry);
  const record = profile.patterns?.[session.focus];
  if (
    !record ||
    !result ||
    result.hinted ||
    result.guided ||
    result.scored === false ||
    typeof result.correct !== 'boolean'
  )
    return false;
  const probes = (record.probes ??= []);
  if (probes.some((probe) => probe.day === result.day)) return false;
  probes.push({ day: result.day, correct: result.correct });
  probes.sort((a, b) => a.day.localeCompare(b.day));
  return true;
}

export function recordFocusLesson(profile, session) {
  if (!session.focus) return;
  profile.focusLog = [...(profile.focusLog ?? []), session.focus].slice(-12);
  if (!storeProbe(profile, session)) return;
  updateIntervention(profile, session.focus, profile.lessons + 2);
}

function updateIntervention(profile, focus, blockedUntil) {
  const prior = profile.interventions?.[focus];
  const probes = profile.patterns[focus].probes
    .filter((probe) => !prior || probe.day > prior.lastProbeDay)
    .slice(-5);
  const correct = probes.filter((probe) => probe.correct).length;
  if (probes.length === 5 && correct < 2) {
    (profile.interventions ??= {})[focus] = {
      fromDay: probes[0].day,
      lastProbeDay: probes.at(-1).day,
      correct,
      blockedUntil,
    };
  }
}

export function migrateStudyHistory(state) {
  if (state.studyVersion === 1) return state;
  for (const session of state.sessions) {
    for (const result of session.results) {
      const entry = session.queue[result.index];
      result.phase ??= entry?.phase;
      result.format ??= entry?.format;
    }
  }
  for (const profile of state.profiles) {
    const sessions = state.sessions.filter((s) => s.profileId === profile.id);
    const daily = sessions
      .filter((s) => s.mode === 'daily' && s.completedAt && s.focus)
      .sort((a, b) => a.completedAt.localeCompare(b.completedAt));
    profile.focusLog ??= daily.map((s) => s.focus).slice(-12);
    for (const session of daily) storeProbe(profile, session);
    for (const [focus, record] of Object.entries(profile.patterns ?? {})) {
      if (!record.probes?.length || profile.interventions?.[focus]) continue;
      const last = daily.findLastIndex(
        (s) =>
          s.focus === focus &&
          s.results.some((r) => r.phase === 'probe' && r.day === record.probes.at(-1).day),
      );
      if (last < 0) continue;
      const subsequentLessons = daily.length - last - 1;
      updateIntervention(profile, focus, Math.max(0, profile.lessons + 2 - subsequentLessons));
    }

    // Match from the most recent results backwards so repeated items on
    // the same day still map to their original attempts.
    const byItem = new Map();
    for (const session of sessions)
      for (const result of session.results) {
        const key = result.itemId + ':' + result.day;
        const list = byItem.get(key) ?? [];
        list.push(result);
        byItem.set(key, list);
      }
    for (const record of Object.values(profile.patterns ?? {})) {
      const used = new Map();
      for (const attempt of [...record.recent].reverse()) {
        const key = attempt.item + ':' + attempt.day;
        const candidates = byItem.get(key) ?? [];
        const end = used.get(key) ?? candidates.length;
        const index = candidates
          .slice(0, end)
          .findLastIndex(
            (r) =>
              (!r.retry || r.transfer) &&
              r.correct === attempt.correct &&
              r.hinted === attempt.hinted &&
              !!r.transfer === !!attempt.transfer,
          );
        if (index < 0) continue;
        used.set(key, index);
        attempt.phase ??= candidates[index].phase;
      }
    }
    for (const stats of Object.values(profile.stats)) {
      const used = new Map();
      for (const attempt of [...stats.recent].reverse()) {
        const key = attempt.item + ':' + attempt.day;
        const candidates = byItem.get(key) ?? [];
        const end = used.get(key) ?? candidates.length;
        const index = candidates
          .slice(0, end)
          .findLastIndex(
            (r) =>
              !r.retry &&
              r.scored !== false &&
              typeof r.correct === 'boolean' &&
              (r.correct && !r.hinted) === attempt.ok,
          );
        if (index < 0) continue;
        used.set(key, index);
        attempt.format ??= candidates[index].format;
        attempt.hinted ??= candidates[index].hinted;
      }
    }
  }
  state.studyVersion = 1;
  return state;
}
