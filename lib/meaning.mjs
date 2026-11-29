// Both people can plausibly perform the action. Subject-first controls
// ensure that choosing a fixed word position does not solve the tasks.
const pairs = [
  ['Torwart', 'Stürmer', 'begrüßt'],
  ['Koch', 'Bäcker', 'ruft'],
  ['Hausmeister', 'Techniker', 'fragt'],
  ['Busfahrer', 'Fahrgast', 'fotografiert'],
  ['Nachbar', 'Gärtner', 'besucht'],
  ['Schüler', 'Lehrer', 'sucht'],
  ['Schiri', 'Trainer', 'lobt'],
  ['Gitarrist', 'Schlagzeuger', 'hört'],
  ['Kapitän', 'Steuermann', 'sieht'],
  ['Läufer', 'Radfahrer', 'grüßt'],
  ['Verkäufer', 'Kunde', 'begrüßt'],
  ['Reporter', 'Fotograf', 'interviewt'],
];
const objectForm = {
  Nachbar: 'Nachbarn',
  Gitarrist: 'Gitarristen',
  Kunde: 'Kunden',
  Fotograf: 'Fotografen',
};
const caseItems = pairs.flatMap(([a, b, verb], group) =>
  [[a, b, true], [b, a, true], group % 2 === 0 ? [b, a, false] : [a, b, false]].map(
    ([object, subject, objectFirst], i) => ({
      id: `wer-handelt-${group + 1}-${i + 1}`,
      type: 'choice',
      skill: 'faelle',
      pattern: 'kasus-verstehen',
      level: 1,
      meaningPair: `rolle-${group}`,
      prompt: `Wer ${verb}?`,
      cue: objectFirst
        ? `Den ${objectForm[object] ?? object} ${verb} der ${subject}.`
        : `Der ${subject} ${verb} den ${objectForm[object] ?? object}.`,
      options: [object, subject],
      answers: [subject],
      hint: 'Suche „der“. Dieser Begleiter zeigt in diesem Satz, wer handelt.',
      why: `„Der ${subject}“ handelt. „Den ${objectForm[object] ?? object}“ ist das Ziel der Handlung. Wer zuerst genannt wird, muss nicht handeln.`,
      meaningMarks: ['Den', 'der', 'Der', 'den'],
    }),
  ),
);

const objects = [
  ['Rucksack', 'der', 'Tasche', 'die'],
  ['Ball', 'der', 'Seil', 'das'],
  ['Flasche', 'die', 'Glas', 'das'],
  ['Stift', 'der', 'Schere', 'die'],
  ['Becher', 'der', 'Dose', 'die'],
  ['Schlüssel', 'der', 'Schloss', 'das'],
  ['Kappe', 'die', 'Tuch', 'das'],
  ['Buch', 'das', 'Mappe', 'die'],
];
const genusItems = objects.flatMap(([a, articleA, b, articleB], group) =>
  [
    [a, articleA],
    [b, articleB],
  ].map(([noun, article], i) => ({
    id: `was-ist-gemeint-${group + 1}-${i + 1}`,
    type: 'choice',
    skill: 'artikel',
    pattern: 'genus-verstehen',
    level: 1,
    meaningPair: `genus-${group}`,
    prompt: 'Welches Ding ist gemeint?',
    cue: `Du siehst zwei Dinge. Jemand sagt: „${article[0].toUpperCase() + article.slice(1)} hier fehlt noch.“`,
    options: [a, b],
    answers: [noun],
    hint: 'Sag jedes Wort mit der, die oder das. Welcher Artikel passt zum Satz?',
    why: `Es heißt „${article} ${noun}“. Der Artikel zeigt hier, welches Ding gemeint ist.`,
    meaningMarks: [article[0].toUpperCase() + article.slice(1)],
  })),
);

const places = [
  ['Mara läuft', 'im Hof', 'in den Hof'],
  ['Der Hund rennt', 'im Garten', 'in den Garten'],
  ['Die Kinder springen', 'im Wasser', 'ins Wasser'],
  ['Der Roboter fährt', 'im Flur', 'in den Flur'],
  ['Der Ball rollt', 'auf dem Teppich', 'auf den Teppich'],
  ['Die Katze springt', 'auf dem Sofa', 'auf das Sofa'],
];
const placeItems = places.flatMap(([sentence, location, destination], group) =>
  [location, destination].map((phrase, i) => ({
    id: `ort-oder-ziel-${group + 1}-${i + 1}`,
    type: 'choice',
    skill: 'praepositionen',
    pattern: 'ort-ziel-verstehen',
    level: 1,
    meaningPair: `ort-ziel-${group}`,
    prompt: 'Was beschreibt die Wortgruppe?',
    cue: `${sentence} ${phrase}.`,
    options: ['Ort der Bewegung', 'Ziel der Bewegung'],
    answers: [i === 0 ? 'Ort der Bewegung' : 'Ziel der Bewegung'],
    hint: 'Die Bewegung kann am Ort stattfinden oder zu diesem Ort hinführen. Welche Form sagt dir mehr?',
    why:
      i === 0
        ? `„${phrase}“ steht im Dativ. Dort findet die Bewegung statt.`
        : `„${phrase}“ steht im Akkusativ. Dorthin führt die Bewegung.`,
    meaningMarks: phrase.split(' ').slice(0, -1),
  })),
);

const recipients = [
  ['der Lehrer', 'Schüler', 'Trainer'],
  ['die Moderatorin', 'Gast', 'Reporter'],
  ['der Schiedsrichter', 'Torwart', 'Stürmer'],
  ['die Lehrerin', 'Koch', 'Bäcker'],
  ['die Ärztin', 'Läufer', 'Radfahrer'],
  ['der Kapitän', 'Fotograf', 'Techniker'],
];
const recipientItems = recipients.flatMap(([subject, a, b], group) =>
  [
    [a, b],
    [b, a],
  ].map(([recipient, object], i) => ({
    id: `wem-${group + 1}-${i + 1}`,
    type: 'choice',
    skill: 'faelle',
    pattern: 'dativ-verstehen',
    level: 1,
    meaningPair: `wem-${group}`,
    prompt: `Wem stellt ${subject} jemanden vor?`,
    cue:
      i === 0
        ? `Dem ${objectForm[recipient] ?? recipient} stellt ${subject} den ${objectForm[object] ?? object} vor.`
        : `Den ${objectForm[object] ?? object} stellt ${subject} dem ${objectForm[recipient] ?? recipient} vor.`,
    options: [a, b],
    answers: [recipient],
    hint: 'Suche „dem“. Dieser Begleiter markiert hier die Antwort auf „wem?“. ',
    why: `„Dem ${objectForm[recipient] ?? recipient}“ steht im Dativ. „Den ${objectForm[object] ?? object}“ steht im Akkusativ.`,
    meaningMarks: ['Dem', 'Den', 'dem', 'den'],
  })),
);

export const meaningExercises = [...caseItems, ...genusItems, ...placeItems, ...recipientItems];
