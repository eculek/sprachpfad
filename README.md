# Sprachpfad

Deutsch üben auf Handy und Tablet: zwei lokale Profile, Tageslektionen, gezieltes Training und Fortschrittsanzeige. Ohne Konto, ohne Übermittlung von Antworten an einen App-Server.

297 Aufgaben in acht Bereichen. Pro Profil gibt es eine Tageslektion mit etwa 15 Minuten Übungszeit. Sie verbindet selbst geschriebene Grammatikformen, einen kurzen Lesetext mit Fragen, Rechtschreibung und einen eigenen Text. „Gezielt üben“ bietet freiwillige Zusatzrunden.

Die ersten drei Tageslektionen sammeln Antworten zu mehreren Fehlermustern. Ab Lektion vier steigen fällige Muster aus früheren Antworten in die Tageslektion ein. Die Fortschrittsansicht zeigt Ergebnisse, verzögert richtig gelöste Muster und konkrete Korrekturen. Vorhandene Lernstände und begonnene Lektionen können weiterverwendet werden.

## Lernstand

Die Speicherung erfolgt im localStorage dieses Browsers. Geprüfte Antworten bleiben nach dem Schließen erhalten. Bei eigenen Texten vor dem Schließen „Entwurf speichern“ oder „Pause“ wählen. Die zwei Profile sind unabhängig, aber für alle zugänglich, die denselben Browser benutzen. Keine automatische Synchronisierung zwischen Geräten. Browserdaten nicht löschen; Privatmodus vermeiden. Unter Fortschritt können die gespeicherten Daten als JSON exportiert werden. Ein Import ist nicht enthalten.

Die Lernstände der früheren privaten Serverversion werden nicht automatisch übernommen. GitHub Pages stellt nur die öffentlichen App-Dateien bereit. Persönliche Antworten und Texte sind nicht Teil dieses Repositorys.

## Entwicklung

Node.js 22.13 oder neuer verwenden; unter Windows ARM gegebenenfalls x64-Node für native Build-Abhängigkeiten nutzen.

```sh
npm ci
npm test
npm run dev
npm run build
```

Die fertige Website steht in `docs/`. GitHub Pages veröffentlicht den Ordner `/docs` des Branches `main`. Nach Änderungen erneut bauen und sowohl Quellcode als auch `docs/` committen. Relative Asset-Pfade erlauben eine Veröffentlichung als Projektseite.

## Einordnung

Die [didaktische Notiz](Lernkonzept.md) dokumentiert die Forschung, die Entscheidung für kurze Schreibantworten und die Grenzen der Auswertung.

Die Anzeige zählt Erstversuche getrennt von direkter Fehlerwiederholung; Hilfen werden gesondert erfasst. Details der letzten 100 Runden beider Profile bleiben gespeichert, Gesamtsummen darüber hinaus.
