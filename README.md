# Sprachpfad

Deutsch üben auf Handy und Tablet: zwei lokale Profile, Tageslektionen, gezieltes Training und Fortschrittsanzeige. Ohne Konto, ohne Übermittlung von Antworten an einen App-Server.

233 Aufgaben in acht Bereichen: Artikel, Fälle, Präpositionen, Endungen, Satzbau, Rechtschreibung, Lesen und eigene Texte. Ein Einstieg mit 20 Lernschritten führt zur Schwerpunktwahl nach Lernbedarf. Der feste Aufgabenpool wird wiederverwendet. Freie Texte werden gemeinsam anhand einer Prüfliste besprochen, nicht automatisch korrigiert.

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

Verteilte Wiederholung, kurze Erklärungen, Abrufübungen, Lesen mit Textbelegen und eigene Anwendung orientieren sich unter anderem an Kim & Webb (2022), DOI 10.1111/lang.12479, und dem WWC-Leitfaden Reading Interventions Grades 4–9 (2022): https://ies.ed.gov/ncee/wwc/practiceguide/29. Die Intervalle 1, 3, 7 und 14 Tage sind eine praktische Heuristik. Die App selbst wurde nicht in einer Interventionsstudie validiert und ist kein normierter Sprachtest. Für langfristiges Lernen sollten neue Schultexte, Schreibanlässe und persönliche Rückmeldung hinzukommen.

Die Anzeige zählt Erstversuche getrennt von direkter Fehlerwiederholung; Hilfen werden gesondert erfasst. Details der letzten 100 Runden beider Profile bleiben gespeichert, Gesamtsummen darüber hinaus.
