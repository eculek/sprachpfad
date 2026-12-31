# Sprachpfad

Sprachpfad bietet zwei lokale Profile mit einer Tageslektion pro Tag, Fortschrittsanzeige und freiwilligem Zusatztraining. Der Grundbetrieb speichert Lerndaten im Browser. Die optionale KI-Verbindung wird separat eingerichtet.

Pro Profil gibt es eine Tageslektion mit etwa 15 Minuten Übungszeit. Nach dem ersten Versuch folgt ein kurzer Block zum selben Muster. Danach kommen Kontrastaufgaben, ein kurzer Lesetext, Rechtschreibung oder Diktat und ein eigener Text.

Die nächste Lektion berücksichtigt fällige Muster aus früheren Antworten. Wenn ein Muster über mehrere unabhängige Lernchecks schwierig bleibt, wechselt die App vorübergehend den Schwerpunkt und später die Übungsform. Nach einem Fehler in einer Schreib- oder Satzaufgabe zum Schwerpunkt hilft ein Hinweis beim zweiten Versuch. Der erste Versuch bleibt die Grundlage für den Fortschritt.

## Lernstand

Die Speicherung erfolgt im Browser. Bei eigenen Texten vor dem Schließen „Entwurf speichern“ oder „Pause“ wählen. Unter „Für Eltern“ können beide Profile zusammen als JSON gesichert und später wiederhergestellt werden. Die Wiederherstellung ersetzt nach Bestätigung beide Profile auf dem Gerät. Die Sicherung enthält die eingegebenen Antworten und Texte. Geräte synchronisieren ihre Lernstände nicht automatisch.

Die Lernstände der früheren privaten Serverversion werden nicht automatisch übernommen. GitHub Pages stellt nur die öffentlichen App-Dateien bereit. Persönliche Antworten und Texte sind nicht Teil dieses Repositorys.

## Entwicklung

Node.js 22.13 oder neuer verwenden; unter Windows ARM gegebenenfalls x64-Node für native Build-Abhängigkeiten nutzen.

```sh
npm ci
npm run dev
npm run verify
```

Die fertige Website steht in `docs/`. GitHub Pages veröffentlicht den Ordner `/docs` des Branches `main`. Nach Änderungen zuerst `npm run verify` ausführen und Quellcode und Website gemeinsam committen. Eine Vorlage für automatisierte Tests, Build und Veröffentlichung liegt in `deployment/github-actions.yml`. Für die Umstellung die Datei mit einem GitHub-Zugang mit Workflow-Schreibrechten nach `.github/workflows/pages.yml` übernehmen und in den Pages-Einstellungen GitHub Actions als Quelle wählen.

Für das getrennte KI-Backend siehe [KI-Schnittstelle einrichten](api/README.md).

## Einordnung

Die [didaktische Notiz](Lernkonzept.md) dokumentiert die Forschung, die Entscheidung für kurze Schreibantworten und die Grenzen der Auswertung.

Unter „Für Eltern“ zeigt „Fragen und Antworten“ alle auf diesem Gerät gespeicherten Versuche des ausgewählten Kindes. Datum, Bereich, Ergebnis und Suche lassen sich kombinieren. Die CSV für Tabellenprogramme enthält pro Aufgabe eine Zeile mit Erstversuch und möglicher Selbstkorrektur. Die JSON-Sicherung enthält das Archiv beider Kinder und kann auf einem anderen Gerät eingelesen werden.

Die App übernimmt beim ersten Start den vorhandenen Lernstand in IndexedDB. Alle abgegebenen Antworten bleiben dort ohne feste Rundengrenze bis zur Löschung der Websitedaten oder zum Ersetzen durch eine Sicherung gespeichert. Bei alten Antworten wird der Fragetext aus dem verfügbaren Aufgabenbestand rekonstruiert. Neu abgegebene Antworten enthalten die konkrete Frage einschließlich Lesetext, Optionen und Lösung.
