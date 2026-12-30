const focusPrompts = {
  artikel: 'Sag das Nomen zuerst mit seinem Grundartikel. Prüfe dann den Begleiter im Satz.',
  adjektiv: 'Lies den Begleiter vor dem Adjektiv. Welche Endung braucht das Adjektiv dazu?',
  nomen: 'Schau auf das Ende des Nomens. Welche Form braucht es in diesem Satz?',
  praeposition: 'Prüfe das Verb und die Bedeutung des Satzes. Welche Präposition passt dazu?',
  kasus: 'Schau auf die Präposition oder das Verb. Welchen Fall braucht die Wortgruppe hier?',
  satzbau: 'Suche das gebeugte Verb. An welche Stelle gehört es in diesem Satz?',
};

export function repairPrompt(question, result) {
  const code = result.issueCodes?.find((issue) => focusPrompts[issue]);
  if (question.pattern === 'genus')
    return 'Sag das Nomen laut mit der, die oder das. Prüfe deinen Artikel.';
  if (question.pattern.startsWith('wechsel-'))
    return 'Geht es um einen Ort oder um ein Ziel? Prüfe danach Artikel und Endung.';
  return (
    focusPrompts[code] ??
    'Lies den Satz mit deiner Antwort. Prüfe die Form, die in die Lücke gehört.'
  );
}

function difference(correct, actual) {
  if (correct === actual) return correct;
  let start = 0;
  let end = 0;
  while (start < correct.length && correct[start] === actual[start]) start++;
  while (
    end < correct.length - start &&
    end < actual.length - start &&
    correct[correct.length - 1 - end] === actual[actual.length - 1 - end]
  )
    end++;
  const segment = correct.slice(start, correct.length - end);
  return segment ? (
    <>
      {correct.slice(0, start)}
      <mark>{segment}</mark>
      {end > 0 && correct.slice(-end)}
    </>
  ) : (
    <mark>{correct}</mark>
  );
}

function formLabel(pattern) {
  if (pattern === 'genus') return 'Grundartikel';
  if (pattern.startsWith('dat-') || pattern === 'wechsel-ort') return 'Dativ';
  if (pattern.startsWith('akk-') || pattern === 'wechsel-ziel') return 'Akkusativ';
  if (pattern === 'nom-adjektiv') return 'Nominativ';
  return null;
}

export function CorrectionForm({ question, result }) {
  const answer = question.answers[0];
  const correct = question.articleNoun
    ? [answer.split(' ')[0], question.articleNoun].join(' ')
    : answer;
  if (question.type === 'choice') return question.model || correct;
  const expected = correct.split(/\s+/);
  const actual = result.response.trim().split(/\s+/);
  if (question.articleNoun && actual.length === 1) actual.push(question.articleNoun);
  const label = formLabel(question.pattern);
  const article = question.pattern === 'genus' ? expected[0].toLowerCase() : null;
  return (
    <span className="correct-form">
      {label && (
        <span className="form-label" data-form={article ?? label}>
          {article && ['der', 'die', 'das'].includes(article) ? `${label} ${article}` : label}
        </span>
      )}
      {expected.length === actual.length
        ? expected.map((word, index) => (
            <span key={index}>
              {index > 0 && ' '}
              {difference(word, actual[index])}
            </span>
          ))
        : difference(correct, result.response.trim())}
    </span>
  );
}

export function MeaningCue({ question }) {
  const words = new Set(question.meaningMarks);
  return question.cue
    .split(/([\p{L}]+)/u)
    .map((part, index) => (words.has(part) ? <mark key={index}>{part}</mark> : part));
}
