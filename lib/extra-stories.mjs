const stories = [
  [
    'Der stille Pausenhof',
    'Die Klasse zählt in zwei Pausen, wie viele Kinder den Tischtennisplatz nutzen. Am Montag regnet es. Am Dienstag ist es trocken. Am Dienstag spielen mehr Kinder. Für einen fairen Vergleich möchte die Klasse noch an weiteren trockenen Tagen zählen.',
    [
      'Warum ist der Vergleich schwierig?',
      'Das Wetter war unterschiedlich.',
      'Die Kinder haben falsch gezählt.',
      'Es gab keinen Platz.',
    ],
    [
      'Was will die Klasse als Nächstes tun?',
      'An weiteren trockenen Tagen zählen.',
      'Den Tisch wegräumen.',
      'Am Montag nicht mehr zählen.',
    ],
    'Beschreibe einen Test. Verwende „mit“ und „weil“.',
  ],
  [
    'Eine Flasche für das Experiment',
    'Mira füllt zwei gleiche Flaschen mit Wasser. Eine Flasche stellt sie in den Schatten, die andere in die Sonne. Nach einer halben Stunde misst sie die Temperatur. Die Flasche in der Sonne ist wärmer.',
    [
      'Was war bei beiden Flaschen gleich?',
      'Die Art der Flasche.',
      'Der Standort.',
      'Die Temperatur am Ende.',
    ],
    [
      'Wozu dient die zweite Flasche?',
      'Als Vergleich.',
      'Zum Umfüllen.',
      'Zum Abkühlen der ersten Flasche.',
    ],
    'Beschreibe zwei Gegenstände an verschiedenen Orten. Schreibe je einen Satz mit „in“ und „auf“.',
  ],
  [
    'Ein Buch kommt zurück',
    'Im Klassenregal fehlt ein Buch. Aylin schreibt eine Nachricht an die Klasse. Sie fragt, ob jemand das Buch ausgeliehen hat. Noah antwortet, dass er es morgen zurückbringt. Er hatte es für sein Referat mitgenommen.',
    ['Warum hat Noah das Buch mitgenommen?', 'Für sein Referat.', 'Für Aylin.', 'Für ein Spiel.'],
    ['Worauf bezieht sich „es“?', 'Auf das Buch.', 'Auf das Klassenregal.', 'Auf die Nachricht.'],
    'Schreibe zwei Sätze für eine freundliche Nachricht. Nutze „dass“ in einem Satz.',
  ],
  [
    'Zwei Wege zur Schule',
    'Der Weg durch den Park ist kürzer. Nach starkem Regen ist dort aber ein Abschnitt überflutet. Pia wählt heute den längeren Weg über die Brücke. Sie will pünktlich sein und ihre Schuhe trocken halten.',
    [
      'Warum geht Pia über die Brücke?',
      'Der Weg im Park ist teilweise überflutet.',
      'Der Weg über die Brücke ist immer kürzer.',
      'Die Schule hat später begonnen.',
    ],
    [
      'Welche Aussage trifft zu?',
      'Pia ändert ihren Weg wegen der Bedingungen.',
      'Pia geht immer über die Brücke.',
      'Der Park ist vollständig gesperrt.',
    ],
    'Beschreibe zwei mögliche Wege zu einem Ort. Begründe deine Wahl mit „weil“.',
  ],
  [
    'Das neue Schild',
    'Am Eingang des Sportplatzes hängt ein Schild. Darauf steht, dass Fahrräder vor dem Tor abgestellt werden sollen. Hinter dem Tor bleibt der Weg für Rettungsfahrzeuge frei. Nach einer Woche beobachtet die Klasse, ob das Schild beachtet wird.',
    [
      'Warum sollen Fahrräder vor dem Tor stehen?',
      'Der Weg hinter dem Tor soll frei bleiben.',
      'Am Eingang ist es sonniger.',
      'Fahrräder sind auf dem Schulweg verboten.',
    ],
    [
      'Was beobachtet die Klasse?',
      'Ob sich die Leute an den Hinweis halten.',
      'Ob mehr Fahrräder verkauft werden.',
      'Ob das Tor neu gestrichen wird.',
    ],
    'Schreib einen kurzen Hinweis mit „vor“ oder „hinter“. Erkläre den Grund.',
  ],
  [
    'Ein Spiel ohne Strom',
    'Die Gruppe wollte einen Film zeigen, doch der Beamer funktioniert nicht. Stattdessen legt sie Karten auf den Tisch. Jede Karte nennt eine Frage zum Thema des Films. Später entscheidet die Klasse, welche Fragen sie weiter untersucht.',
    [
      'Warum benutzt die Gruppe Karten?',
      'Der Beamer funktioniert nicht.',
      'Der Film ist schon zu Ende.',
      'Die Karten sind Teil des Beamers.',
    ],
    [
      'Was geschieht mit den Fragen?',
      'Einige werden später weiter untersucht.',
      'Alle werden sofort gelöscht.',
      'Keine bezieht sich auf das Thema.',
    ],
    'Erkläre eine Planänderung in zwei Sätzen. Beginne den zweiten Satz mit „Deshalb“.',
  ],
  [
    'Die undichte Kanne',
    'Ben gießt zwei Pflanzen mit derselben Kanne. Beim zweiten Topf merkt er, dass unten Wasser aus der Kanne tropft. Er kann daher nicht sicher sagen, ob beide Pflanzen gleich viel Wasser bekommen haben.',
    [
      'Was bemerkt Ben?',
      'Die Kanne verliert Wasser.',
      'Die zweite Pflanze ist kleiner.',
      'Die Töpfe wurden vertauscht.',
    ],
    [
      'Was ist unsicher?',
      'Ob beide Pflanzen gleich viel Wasser bekommen haben.',
      'Ob Ben zwei Pflanzen gegossen hat.',
      'Ob die Kanne Wasser enthielt.',
    ],
    'Beschreibe an einem Beispiel, warum eine Messung unsicher sein kann. Benutze „mit“.',
  ],
  [
    'Eine ruhige Ecke',
    'Die Klasse richtet in der Bibliothek eine ruhige Ecke ein. Zwei Stühle stehen neben dem Fenster. Eine Kiste mit kurzen Büchern steht darunter. Nach einigen Tagen fragen die Kinder, welche Bücher oft gelesen wurden.',
    ['Was steht neben dem Fenster?', 'Zwei Stühle.', 'Zwei Kisten.', 'Ein Tisch mit Heften.'],
    [
      'Was will die Klasse später wissen?',
      'Welche Bücher oft gelesen wurden.',
      'Wer das Fenster eingebaut hat.',
      'Wie schwer die Stühle sind.',
    ],
    'Beschreibe eine Leseecke in zwei Sätzen. Verwende Ortsangaben mit Präposition.',
  ],
];

export const extraStories = stories.flatMap(([title, text, first, second, prompt], i) => {
  const story = 8 + i;
  const reads = [first, second].map(([question, correct, ...other], index) => ({
    id: 'sachtext-' + (i + 1) + '-' + (index + 1),
    skill: 'lesen',
    pattern: 'sinn',
    type: 'choice',
    level: 1,
    story,
    context: { title, text },
    prompt: question,
    answers: [correct],
    options: [correct, ...other],
    hint: 'Suche den passenden Satz im Text.',
    why: 'Vergleiche die Antwort mit der passenden Stelle im Text.',
  }));
  return [
    ...reads,
    {
      id: 'transfer-' + (i + 1),
      skill: 'schreiben',
      pattern: 'text-transfer',
      type: 'writing',
      level: 1,
      story,
      prompt,
      answers: [],
      options: [],
      checks: ['Ich habe die geforderte Form benutzt.', 'Ich habe die Wortenden geprüft.'],
      hint: 'Schreib zuerst einen einfachen Satz. Lies ihn anschließend noch einmal.',
      model: 'Wir spielen mit einem neuen Ball. Deshalb treffen wir uns im Hof.',
      why: 'Du kannst deinen Text später mit der Prüfliste in Ruhe durchgehen.',
    },
  ];
});
