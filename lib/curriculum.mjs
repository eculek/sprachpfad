import { exercises as original } from './content.mjs';
import { patterns as grammarPatterns, patternExercises } from './patterns.mjs';
import { extraStories } from './extra-stories.mjs';
import { meaningExercises } from './meaning.mjs';

const additional = [
  [
    'ort-ziel-verstehen',
    'praepositionen',
    'Ort oder Ziel?',
    'Sowohl am Ort als auch auf dem Weg zum Ziel kann sich etwas bewegen. Die Wortgruppe verrät, was gemeint ist.',
  ],
  [
    'dativ-verstehen',
    'faelle',
    'Wem gilt die Handlung?',
    'Suche „dem“ für die Antwort auf „wem?“. „Den“ zeigt hier, wer vorgestellt wird.',
  ],
  [
    'genus-verstehen',
    'artikel',
    'Welches Ding ist gemeint?',
    'Vergleiche den Grundartikel der beiden Wörter mit dem Artikel im Satz.',
  ],
  [
    'genus',
    'artikel',
    'Grundartikel und Mehrzahl',
    'Lerne Nomen als Paket: der Rucksack · die Rucksäcke. Der Grundartikel bleibt Teil des Wortes, auch wenn er sich im Satz ändert.',
  ],
  [
    'dat-artikel',
    'faelle',
    'Dativartikel',
    '„Mit“ verlangt hier den Dativ. Aus „der Stift“ wird „mit dem Stift“, aus „die Lupe“ wird „mit der Lupe“.',
  ],
  [
    'akk-artikel',
    'faelle',
    'Akkusativartikel',
    'Bei „suchen“ steht das Gesuchte im Akkusativ. Aus „der Stift“ wird „Ich suche den Stift“. „Die“ und „das“ bleiben hier gleich.',
  ],
  [
    'kasus-verstehen',
    'faelle',
    'Wer handelt?',
    'Suche erst das Verb. „Der Schüler“ ist hier das Subjekt, auch wenn „den Lehrer“ zuerst steht.',
  ],
  [
    'nom-adjektiv',
    'endungen',
    'Adjektive in der Grundform',
    'Vergleiche ein neu-er Plan, eine neu-e Idee und ein neu-es Heft.',
  ],
  [
    'wortstamm',
    'rechtschreibung',
    'Wortstamm und Verlängern',
    'Verlängere zuerst: der Hund → die Hunde. Das d ist in „Hunde“ deutlicher hörbar.',
  ],
  [
    'wortfamilie',
    'rechtschreibung',
    'Mehrzahl und Wortfamilie',
    'Vergleiche Stamm und Endung: Haus → Häus-er. Prüfe auch den Umlaut.',
  ],
  [
    'grossschreibung',
    'rechtschreibung',
    'Großschreibung',
    'Nomen werden großgeschrieben. „Beim Lesen“ enthält ein als Nomen verwendetes Verb.',
  ],
  [
    'das-dass',
    'rechtschreibung',
    'das oder dass',
    'Kannst du „dieses“, „jenes“ oder „welches“ einsetzen? Dann passt oft „das“. Die Konjunktion „dass“ verbindet Sätze.',
  ],
  [
    'relativsatz',
    'satzbau',
    'Relativsätze',
    'Prüfe im Relativsatz, welche Aufgabe das Bezugswort hat: der Schüler, dem ich helfe.',
  ],
  [
    'sinn',
    'lesen',
    'Text verstehen',
    'Lies oder höre den Text. Suche die Stelle, die deine Antwort stützt.',
  ],
  [
    'text-transfer',
    'schreiben',
    'Eigene Sätze',
    'Prüfe an einem eigenen Satz, ob die Form zum Satz passt.',
  ],
  [
    'hoer-endung',
    'rechtschreibung',
    'Endungen beim Hören und Schreiben',
    'Nutze den Satz als Hilfe. Nach „mit“ folgt hier Dativ. Vergleiche Stamm und Endung im Modell.',
  ],
  [
    'fall-finden',
    'faelle',
    'Fall bestimmen',
    'Suche den Auslöser: „mit“ verlangt den Dativ. Bei „auf“ entscheidet hier der Unterschied zwischen Ort und Richtung.',
  ],
];

export const patterns = {
  ...grammarPatterns,
  ...Object.fromEntries(
    additional.map(([id, skill, title, rule]) => [id, { id, skill, title, rule }]),
  ),
};

function patternOf(question) {
  const number = Number(question.id.split('-').at(-1));
  switch (question.skill) {
    case 'artikel':
      return 'genus';
    case 'faelle':
      return number > 54 ? 'kasus-verstehen' : number % 3 === 2 ? 'dat-artikel' : 'akk-artikel';
    case 'endungen':
      return ['nom-adjektiv', 'akk-adjektiv', 'dat-adjektiv'][number % 3];
    case 'praepositionen':
      if (number < 17) return number % 2 ? 'wechsel-ziel' : 'wechsel-ort';
      if (number < 19) return 'fall-finden';
      return 'verb-praeposition';
    case 'satzbau':
      if (number >= 17 || [7, 8, 15].includes(number)) return 'relativsatz';
      if ([13, 14, 16].includes(number)) return 'das-dass';
      return /\b(weil|dass|obwohl|bevor)\b/i.test(question.answers[0])
        ? 'verb-am-ende'
        : 'verb-zweite-stelle';
    case 'rechtschreibung':
      return number <= 6
        ? 'wortstamm'
        : number <= 12
          ? 'wortfamilie'
          : number <= 16
            ? 'grossschreibung'
            : 'das-dass';
    case 'lesen':
      return 'sinn';
    case 'schreiben':
      return 'text-transfer';
    default:
      throw new Error('Fehlende Lernkategorie: ' + question.id);
  }
}

// Keep historical item IDs and scoring. New queues explicitly choose written format.
function variedCasePrompt(question) {
  if (question.skill !== 'faelle') return undefined;
  const number = Number(question.id.split('-').at(-1));
  const noun = question.prompt.match(/___ (.+)\.$/)?.[1];
  if (number > 54 || !noun) return undefined;
  const verb =
    number % 3 === 2
      ? [
          'Die Gruppe arbeitet mit',
          'Wir planen mit',
          'Ich beginne mit',
          'Der Versuch gelingt mit',
          'Wir sind mit',
          'Die Klasse beschäftigt sich mit',
        ]
      : [
          'Wer findet',
          'Mira zeigt uns',
          'Wir brauchen',
          'Die Gruppe sucht',
          'Er beschreibt',
          'Die Klasse vergleicht',
        ];
  const index = Math.floor((number - 1) / 3) % verb.length;
  const start = verb[index] === 'Wir sind mit' ? 'Wir rechnen mit' : verb[index];
  return start + ' ___ ' + noun + (start === 'Wer findet' ? '?' : '.');
}

const tagged = original.map((question) => {
  const pattern = patternOf(question);
  const articleNoun =
    pattern === 'genus'
      ? question.prompt.match(/„([^“]+)“/)?.[1]
      : ['akk-artikel', 'dat-artikel'].includes(pattern)
        ? question.prompt.match(/___ (.+)\.$/)?.[1]
        : undefined;
  return {
    ...question,
    pattern,
    articleNoun,
    legacy: true,
    variedPrompt: variedCasePrompt(question),
  };
});
const wordGroups = [
  ['Rucksack', 'der', 'Rucksäcke'],
  ['Schlüssel', 'der', 'Schlüssel'],
  ['Versuch', 'der', 'Versuche'],
  ['Plan', 'der', 'Pläne'],
  ['Bericht', 'der', 'Berichte'],
  ['Tisch', 'der', 'Tische'],
  ['Idee', 'die', 'Ideen'],
  ['Lösung', 'die', 'Lösungen'],
  ['Nachricht', 'die', 'Nachrichten'],
  ['Tasche', 'die', 'Taschen'],
  ['Flasche', 'die', 'Flaschen'],
  ['Wand', 'die', 'Wände'],
  ['Buch', 'das', 'Bücher'],
  ['Fahrrad', 'das', 'Fahrräder'],
  ['Ergebnis', 'das', 'Ergebnisse'],
  ['Heft', 'das', 'Hefte'],
  ['Tor', 'das', 'Tore'],
  ['Bild', 'das', 'Bilder'],
];
const plurals = wordGroups.map(([noun, article, plural], i) => ({
  id: 'wortpaket-' + (i + 1),
  skill: 'artikel',
  pattern: 'genus',
  type: 'input',
  level: 1,
  prompt: 'Welcher bestimmte Artikel passt zu diesem Wort im Singular?',
  articleNoun: noun,
  cue: noun,
  answers: [article + ' ' + noun],
  options: [],
  model: article + ' ' + noun + ' · die ' + plural,
  why: 'Lerne beide Formen zusammen.',
  hint: 'Sag das Wort mit der, die oder das. Welcher Artikel passt?',
}));

const dictations = [
  ['mit einem neuen Fahrrad', 'Ich fahre ___ zur Schule.'],
  ['mit der kleinen Tasche', 'Ich gehe ___ aus dem Haus.'],
  ['mit den neuen Stiften', 'Wir zeichnen ___ ein Plakat.'],
  ['einen kalten Saft', 'Ich bestelle ___.'],
  ['in dem großen Garten', 'Wir spielen ___.', 'im großen Garten'],
  ['einem guten Freund', 'Sie hilft ___ bei der Aufgabe.'],
].map(([audio, sentence, alternative], i) => ({
  id: 'diktat-' + (i + 1),
  type: 'dictation',
  skill: 'rechtschreibung',
  pattern: 'hoer-endung',
  level: 1,
  prompt: 'Hör dir die Wortgruppe an und ergänze den Satz.',
  cue: sentence,
  audio,
  answers: [audio, ...(alternative ? [alternative] : [])],
  options: [],
  caseSensitive: true,
  model: sentence.replace('___', audio),
  hint: 'Prüfe zuerst die Präposition oder das Verb im Satz. Überlege dann, welche Endung zur Form passt.',
  why: 'Hör noch einmal hin und vergleiche die Wortenden mit der Lösung. Der Satz hilft dir, die passende Form herzuleiten.',
}));

const checks = [
  ['Ich fahre mit meinem Bruder.', 'Dativ'],
  ['Ich kaufe einen Stift.', 'Akkusativ'],
  ['Das Bild hängt an der Wand.', 'Dativ'],
  ['Ich hänge das Bild an die Wand.', 'Akkusativ'],
  ['Wir sprechen mit den Kindern.', 'Dativ'],
  ['Er braucht den großen Karton.', 'Akkusativ'],
  ['Wir spielen im Hof.', 'Dativ'],
  ['Wir laufen in den Hof.', 'Akkusativ'],
].map(([sentence, answer], i) => ({
  id: 'fall-finden-' + (i + 1),
  type: 'choice',
  skill: 'faelle',
  pattern: 'fall-finden',
  level: 1,
  prompt: 'Welcher Fall passt zur markierten Wortgruppe?',
  cue: sentence.replace(/[.]$/, ''),
  target: [
    'mit meinem Bruder',
    'einen Stift',
    'an der Wand',
    'an die Wand',
    'mit den Kindern',
    'den großen Karton',
    'im Hof',
    'in den Hof',
  ][i],
  answers: [answer],
  options: ['Dativ', 'Akkusativ'],
  hint: patterns['fall-finden'].rule,
  why: 'Die Wortgruppe steht im ' + answer + '. ' + patterns['fall-finden'].rule,
}));

export const exercises = [
  ...tagged,
  ...patternExercises,
  ...plurals,
  ...dictations,
  ...checks,
  ...extraStories,
  ...meaningExercises,
];

export function queueFormat(question) {
  if (!question.legacy || question.type !== 'choice') return question.type;
  if (
    question.skill === 'satzbau' ||
    question.skill === 'lesen' ||
    ['kasus-verstehen', 'fall-finden'].includes(question.pattern)
  )
    return 'choice';
  return 'input';
}
