import { findItem, patterns, skills } from './learning.mjs';
import { lessonPhases } from './focus-history.mjs';

const profileIds = ['kind-6', 'kind-7'];
const skillIds = new Set(skills.map((skill) => skill.id));
const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const int = (value, max = 1e9) => Number.isSafeInteger(value) && value >= 0 && value <= max;
const date = (value) =>
  typeof value === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value));
const iso = (value) =>
  typeof value === 'string' && value.length === 24 && Number.isFinite(Date.parse(value));
const text = (value, max) => typeof value === 'string' && value.length <= max;
const bool = (value) => typeof value === 'boolean';
const nullableBool = (value) => value === null || bool(value);
const phase = (value) => lessonPhases.includes(value);
const format = (value) => ['input', 'choice', 'order', 'dictation', 'writing'].includes(value);
const issueCodes = (codes) => bounded(codes, 5, (code) => text(code, 40));
const knownPattern = (id) => Object.hasOwn(patterns, id);
const optional = (value, test) => value === undefined || test(value);
const bounded = (value, limit, test) =>
  Array.isArray(value) && value.length <= limit && value.every(test);
const map = (value, test) =>
  object(value) && Object.entries(value).every(([key, item]) => test(item, key));
const pick = (value, keys) =>
  Object.fromEntries(
    keys.filter((key) => Object.hasOwn(value, key)).map((key) => [key, value[key]]),
  );

function validProfile(profile) {
  return (
    object(profile) &&
    profileIds.includes(profile.id) &&
    text(profile.name, 30) &&
    !!profile.name.trim() &&
    int(profile.grade, 13) &&
    profile.grade > 0 &&
    [1, 2].includes(profile.level) &&
    int(profile.lessons) &&
    optional(profile.focusLog, (value) => bounded(value, 12, knownPattern)) &&
    optional(profile.interventions, (value) =>
      map(
        value,
        (row, key) =>
          knownPattern(key) &&
          object(row) &&
          date(row.fromDay) &&
          date(row.lastProbeDay) &&
          row.fromDay < row.lastProbeDay &&
          int(row.correct, 1) &&
          int(row.blockedUntil, profile.lessons + 2),
      ),
    ) &&
    map(
      profile.stats,
      (row, key) =>
        skillIds.has(key) &&
        object(row) &&
        int(row.tries) &&
        int(row.independent) &&
        int(row.assisted) &&
        bounded(
          row.recent,
          20,
          (entry) =>
            object(entry) &&
            findItem(entry.item) &&
            date(entry.day) &&
            bool(entry.ok) &&
            optional(entry.format, format) &&
            optional(entry.hinted, bool),
        ),
    ) &&
    map(
      profile.items,
      (row, key) =>
        findItem(key) &&
        object(row) &&
        int(row.attempts) &&
        date(row.lastDay) &&
        optional(row.due, date) &&
        optional(row.stage, (value) => int(value, 4)) &&
        optional(row.lastWrong, bool),
    ) &&
    map(
      profile.days,
      (row, key) => date(key) && object(row) && int(row.lessons) && int(row.seconds),
    ) &&
    optional(profile.stories, (value) =>
      map(value, (count, key) => /^\d{1,2}$/.test(key) && int(count)),
    ) &&
    optional(profile.patterns, (value) =>
      map(
        value,
        (row, key) =>
          Object.hasOwn(patterns, key) &&
          object(row) &&
          int(row.stage, 4) &&
          date(row.due) &&
          optional(row.lastItem, (id) => Boolean(findItem(id))) &&
          optional(row.needsPractice, bool) &&
          optional(row.lastFailureDay, date) &&
          optional(row.lastIndependentDay, date) &&
          optional(
            row.probes,
            (value) =>
              Array.isArray(value) &&
              value.every(
                (probe, index) =>
                  object(probe) &&
                  date(probe.day) &&
                  bool(probe.correct) &&
                  (index === 0 || value[index - 1].day < probe.day),
              ),
          ) &&
          bounded(
            row.recent,
            40,
            (entry) =>
              object(entry) &&
              findItem(entry.item) &&
              date(entry.day) &&
              nullableBool(entry.correct) &&
              bool(entry.hinted) &&
              bool(entry.recovered) &&
              optional(entry.phase, phase) &&
              optional(entry.possibleVariant, bool) &&
              optional(entry.issues, issueCodes),
          ),
      ),
    )
  );
}

function validSession(session) {
  return (
    object(session) &&
    text(session.id, 96) &&
    session.id.length > 0 &&
    profileIds.includes(session.profileId) &&
    ['daily', 'skill'].includes(session.mode) &&
    (session.skill === null || skillIds.has(session.skill)) &&
    optional(session.focus, (focus) => focus === null || Object.hasOwn(patterns, focus)) &&
    date(session.day) &&
    iso(session.startedAt) &&
    (session.completedAt === null || iso(session.completedAt)) &&
    int(session.seconds, 1e6) &&
    text(session.draft, 4000) &&
    bounded(
      session.queue,
      40,
      (entry) =>
        object(entry) &&
        findItem(entry.id) &&
        bool(entry.retry) &&
        optional(entry.phase, phase) &&
        optional(entry.revise, bool) &&
        optional(
          entry.taskPattern,
          (name) => findItem(entry.id).type === 'writing' && Object.hasOwn(patterns, name),
        ) &&
        optional(
          entry.format,
          (format) =>
            format === findItem(entry.id).type ||
            (format === 'input' && findItem(entry.id).type === 'choice'),
        ),
    ) &&
    session.queue.length > 0 &&
    int(session.index, session.queue.length) &&
    (session.completedAt !== null
      ? session.index === session.queue.length
      : session.index < session.queue.length) &&
    bounded(
      session.results,
      session.index + 1,
      (result) =>
        object(result) &&
        int(result.index, session.index) &&
        session.queue[result.index]?.id === result.itemId &&
        text(result.response, 4000) &&
        optional(
          result.question,
          (q) =>
            object(q) &&
            [
              'prompt',
              'cue',
              'example',
              'audio',
              'passage',
              'options',
              'solution',
              'model',
              'explanation',
              'checks',
              'topic',
              'skill',
            ].every((key) => text(q[key], 50000)) &&
            skillIds.has(q.skill),
        ) &&
        optional(result.answeredAt, iso) &&
        optional(result.gaveUp, bool) &&
        nullableBool(result.correct) &&
        bool(result.retry) &&
        bool(result.hinted) &&
        date(result.day) &&
        optional(result.scored, bool) &&
        optional(
          result.phase,
          (value) => phase(value) && value === session.queue[result.index].phase,
        ) &&
        optional(result.format, format) &&
        optional(
          result.localDiagnosis,
          (row) =>
            object(row) &&
            result.possibleVariant === true &&
            row.scored === true &&
            row.correct === false &&
            issueCodes(row.issueCodes),
        ) &&
        optional(
          result.repair,
          (row) =>
            object(row) &&
            result.correct === false &&
            (row.status === 'pending'
              ? !session.completedAt && result.index === session.index
              : row.status === 'skipped' ||
                (row.status === 'attempted' &&
                  text(row.response, 4000) &&
                  !!row.response.trim() &&
                  bool(row.correct))),
        ) &&
        optional(result.checks, (checks) => bounded(checks, 20, bool)) &&
        optional(result.issueCodes, issueCodes),
    ) &&
    session.results.every((result, index) => result.index === index) &&
    session.results.length >= session.index
  );
}

export function parseBackup(raw) {
  if (typeof raw !== 'string') throw Error('Bitte wähle eine JSON-Datei aus.');
  let state;
  try {
    state = JSON.parse(raw);
  } catch {
    throw Error('Die Datei ist keine gültige Sprachpfad-Sicherung.');
  }
  if (
    !object(state) ||
    state.version !== 1 ||
    !optional(state.studyVersion, (value) => value === 1) ||
    !int(state.revision, Number.MAX_SAFE_INTEGER - 1) ||
    !bounded(state.profiles, 2, validProfile) ||
    state.profiles.length !== 2 ||
    new Set(state.profiles.map((p) => p.id)).size !== 2 ||
    !Array.isArray(state.sessions) ||
    !state.sessions.every(validSession) ||
    new Set(state.sessions.map((s) => s.id)).size !== state.sessions.length
  ) {
    throw Error('Diese Sicherung ist unvollständig oder passt nicht zu Sprachpfad.');
  }
  for (const profileId of profileIds) {
    for (const mode of ['daily', 'skill']) {
      if (
        state.sessions.filter(
          (session) =>
            session.profileId === profileId && session.mode === mode && !session.completedAt,
        ).length > 1
      )
        throw Error('Die Sicherung enthält widersprüchliche offene Lektionen.');
    }
  }
  return pick(state, ['version', 'studyVersion', 'revision', 'profiles', 'sessions']);
}
