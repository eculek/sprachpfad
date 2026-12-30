export function normalize(value, caseSensitive = false) {
  const text = String(value).normalize('NFC').replace(/\s+/g, ' ').trim();
  return caseSensitive ? text : text.toLocaleLowerCase('de-DE');
}

const partsByPattern = {
  'akk-adjektiv': ['artikel', 'adjektiv', 'nomen'],
  'dat-adjektiv': ['artikel', 'adjektiv', 'nomen'],
  'nom-adjektiv': ['adjektiv'],
  'dat-artikel': ['artikel'],
  'akk-artikel': ['artikel'],
  'dat-plural': ['artikel', 'nomen'],
  'n-deklination': ['artikel', 'nomen'],
  genus: ['artikel', 'nomen'],
};

export const errorLabels = {
  artikel: 'Artikel / Begleiter',
  adjektiv: 'Adjektivendung',
  nomen: 'Nomenform',
  praeposition: 'Präposition',
  kasus: 'Fall',
  satzbau: 'Satzbau',
  grossschreibung: 'Großschreibung',
  wortende: 'Wortendung',
  wort_fehlt: 'Wort fehlt',
  schreibung: 'Schreibung',
  unsicher: 'Noch nicht eingeordnet',
};

function normalizeAnswer(question, value, caseSensitive = question.caseSensitive) {
  if (question.type === 'input' && question.articleNoun) {
    const text = normalize(value.replace(/[\u200B\uFEFF]/gu, ''))
      .replace(/[.!?]+$/u, '')
      .trim();
    const [article, ...rest] = text.split(' ');
    if (!rest.length || rest.join(' ') === normalize(question.articleNoun)) return article;
    return text;
  }
  const text = question.pattern && !question.legacy ? value.trim().replace(/\.$/, '') : value;
  const normalized = normalize(text, caseSensitive);
  return question.legacy &&
    ['akk-adjektiv', 'dat-adjektiv', 'nom-adjektiv'].includes(question.pattern)
    ? normalized.replace(/^-/, '')
    : normalized;
}

export function evaluate(question, value) {
  if (question.type === 'writing') return null;
  return question.answers.some(
    (answer) => normalizeAnswer(question, answer) === normalizeAnswer(question, value),
  );
}

function expectedParts(question, count) {
  const parts = partsByPattern[question.pattern];
  if (question.legacy && question.skill === 'endungen') return ['adjektiv'];
  if (!parts) return [];
  if (count === 3 && parts.includes('nomen')) return ['artikel', 'adjektiv', 'nomen'];
  if (count === 1 && parts.includes('artikel')) return ['artikel'];
  return parts.length === count ? parts : [];
}

function answerDifferences(question, response) {
  if (question.type === 'input' && question.articleNoun) {
    const [article, ...rest] = normalizeAnswer(question, response).split(' ');
    const expectedArticle = normalizeAnswer(question, question.answers[0]);
    const issues = article === expectedArticle ? [] : ['artikel'];
    if (rest.length) issues.push('nomen');
    return issues;
  }
  const expected = normalize(question.answers[0]).split(' ');
  const actual = normalizeAnswer(question, response, false).split(' ');
  const parts = expectedParts(question, expected.length);
  if (parts.length === 0) return [];
  if (expected.length === actual.length) {
    return parts.filter((_, index) => expected[index] !== actual[index]);
  }
  if (expected.length === actual.length + 1) {
    const missing = expected
      .map((_, i) => i)
      .filter((index) =>
        expected.filter((_, i) => i !== index).every((word, i) => word === actual[i]),
      );
    if (missing.length === 1) return ['wort_fehlt', parts[missing[0]]];
  }
  return [];
}

export const changedParts = (question, response) =>
  evaluate(question, response)
    ? []
    : answerDifferences(question, response).map((part) => errorLabels[part]);

// Only a single edit well inside a stem is treated as a possible typing slip.
// Function words and the last three letters are excluded to protect flexion data.
function possibleStemSlip(question, response) {
  if (question.legacy || !partsByPattern[question.pattern]) return false;
  const actual = normalizeAnswer(question, response, false).split(' ');
  const expected = normalize(question.answers[0]).split(' ');
  if (actual.length !== expected.length) return false;
  const diff = expected
    .map((word, index) => (word === actual[index] ? -1 : index))
    .filter((index) => index !== -1);
  if (diff.length !== 1) return false;
  const index = diff[0];
  if (!['adjektiv', 'nomen'].includes(expectedParts(question, expected.length)[index]))
    return false;
  const left = expected[index],
    right = actual[index];
  if (
    Math.min(left.length, right.length) < 5 ||
    left[0] !== right[0] ||
    left.slice(-3) !== right.slice(-3)
  )
    return false;
  if (left.length === right.length)
    return [...left].filter((char, i) => char !== right[i]).length === 1;
  const [longer, shorter] = left.length > right.length ? [left, right] : [right, left];
  if (longer.length !== shorter.length + 1) return false;
  return [...longer].some(
    (_, i) =>
      i > 0 && i < longer.length - 3 && longer.slice(0, i) + longer.slice(i + 1) === shorter,
  );
}

export function assessAnswer(question, response, giveUp = false) {
  if (question.type === 'writing') return { scored: false, correct: null, issueCodes: [] };
  if (giveUp) return { scored: true, correct: false, issueCodes: [] };
  if (evaluate(question, response)) {
    const caseWarning =
      !question.legacy &&
      question.type === 'input' &&
      !question.caseSensitive &&
      partsByPattern[question.pattern] &&
      !question.answers.some(
        (answer) =>
          normalizeAnswer(question, answer, true) === normalizeAnswer(question, response, true),
      );
    return { scored: true, correct: true, issueCodes: caseWarning ? ['grossschreibung'] : [] };
  }
  if (possibleStemSlip(question, response))
    return { scored: false, correct: null, issueCodes: ['schreibung'], possibleTypo: true };
  const specific = answerDifferences(question, response);
  const fallback = {
    praepositionen: question.pattern === 'verb-praeposition' ? 'praeposition' : 'kasus',
    satzbau: 'satzbau',
    rechtschreibung: question.type === 'dictation' ? 'wortende' : 'schreibung',
  };
  return {
    scored: true,
    correct: false,
    issueCodes: specific.length ? specific : [fallback[question.skill] || 'unsicher'],
  };
}

export const isScored = (result) => result.scored ?? result.correct !== null;
