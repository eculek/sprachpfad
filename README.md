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

Details der letzten 100 Runden beider Profile bleiben gespeichert. Die App bewahrt Summen und den Verlauf der kurzen Lernchecks länger auf. Vorhandene Lernstände und begonnene Lektionen können weiterverwendet werden. Aus älteren Lektionen übernimmt die App eindeutig zuordenbare Lernchecks aus den gespeicherten Runden.
