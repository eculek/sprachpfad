const tasks = {
  genus: [
    'Beschreibe zwei Dinge in deinem Rucksack. Schreib jeweils den bestimmten Artikel dazu.',
    'Der Stift ist neu. Das Heft ist schon voll.',
  ],
  'dat-adjektiv': [
    'Beschreibe in zwei Sätzen, womit du etwas bastelst. Verwende „mit“ und ein Adjektiv.',
    'Ich schneide mit einer kleinen Schere. Dann male ich mit einem dicken Stift.',
  ],
  'akk-adjektiv': [
    'Schreib in zwei Sätzen, was du für einen Ausflug einpackst. Nutze „Ich brauche“ oder „Ich nehme“ und ein Adjektiv.',
    'Ich brauche einen warmen Pullover. Ich nehme eine volle Flasche mit.',
  ],
  'dat-plural': [
    'Schreib zwei Sätze darüber, mit wem oder womit man im Team arbeiten kann. Benutze einmal „mit“ und eine Mehrzahl.',
    'Wir arbeiten mit den anderen Kindern. Wir schreiben mit den neuen Stiften.',
  ],
  'n-deklination': [
    'Stell dir vor, jemand braucht deine Unterstützung. Schreib zwei Sätze und verwende „der Junge“ passend zu „sehen“ und „helfen“.',
    'Ich sehe den Jungen. Dann helfe ich dem Jungen.',
  ],
  'dat-artikel': [
    'Beschreibe einen Weg und ein Verkehrsmittel. Verwende „mit“ und den passenden Artikel.',
    'Ich fahre mit dem Bus. Dann gehe ich zu Fuß weiter.',
  ],
  'akk-artikel': [
    'Schreib zwei Sätze darüber, was du siehst oder suchst. Verwende jeweils den bestimmten Artikel.',
    'Ich sehe den Bus. Ich suche die Haltestelle.',
  ],
  'nom-adjektiv': [
    'Erfinde zwei Gegenstände für ein Spiel. Beginne beide Sätze mit „Das ist ein“ oder „Das ist eine“ und verwende ein Adjektiv.',
    'Das ist ein rotes Seil. Das ist eine große Karte.',
  ],
  'wechsel-ort': [
    'Wo liegen zwei Dinge auf deinem Tisch oder im Zimmer? Verwende „in“, „auf“ oder „neben“.',
    'Das Buch liegt auf dem Tisch. Der Stift liegt neben der Lampe.',
  ],
  'wechsel-ziel': [
    'Wohin räumst du zwei Dinge? Verwende „in“, „auf“ oder „neben“.',
    'Ich lege das Heft in die Tasche. Ich lege das Buch auf den Tisch.',
  ],
  'verb-praeposition': [
    'Schreib zwei Sätze mit Verben und ihren Präpositionen. Du kannst „warten auf“ und „sich freuen auf“ verwenden.',
    'Ich warte auf den Bus. Ich freue mich auf das Spiel.',
  ],
  'verb-am-ende': [
    'Erkläre in zwei Sätzen eine Entscheidung. Verwende einmal „weil“ und prüfe die Stellung des Verbs.',
    'Wir gehen früher los, weil der Weg lang ist.',
  ],
  'verb-zweite-stelle': [
    'Beschreibe zwei Dinge, die du nach der Schule machst. Beginne mit „Heute“ und „Danach“.',
    'Heute spiele ich Fußball. Danach lese ich ein Buch.',
  ],
  relativsatz: [
    'Beschreibe einen Gegenstand in zwei Sätzen. Ergänze einen Relativsatz, der erklärt, welchen du meinst.',
    'Das Buch, das ich suche, ist blau. Es liegt auf dem Tisch.',
  ],
};

export function writingTransfer(pattern) {
  const task = tasks[pattern];
  if (!task) return null;
  return {
    prompt: task[0],
    model: task[1],
    checks: [
      'Ich habe die geforderte Form verwendet.',
      'Ich habe meinen Satz noch einmal gelesen.',
    ],
  };
}
