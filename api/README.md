# Optionale KI-Schnittstelle für Sprachpfad

Der Cloudflare Worker stellt drei Aktionen bereit. Die Website kann über GitHub Pages veröffentlicht bleiben.

| Aktion | Inhalt | Wirkung |
| --- | --- | --- |
| Demo | Ein fest eingebauter erfundener Satz | Prüft Zugang und Modellantwort. |
| Kurzantwort | ID einer geprüften Aufgabe und eine kurze Antwort | Meldet Fehlerkategorien oder eine mögliche Variante. |
| Lektionsplanung | Fehlerkategorien und Anzahlen für bis zu vier fällige Muster | Schlägt einen Schwerpunkt aus der vorgegebenen Liste vor. Die App wählt geprüfte Aufgaben. |

Eine mögliche Variante wird ungewertet angezeigt und erhöht den Lernstand nicht. Eindeutige Fehler an Artikel oder Endung werden lokal eingeordnet. Die App nutzt höchstens zwei optionale KI-Auswertungen pro Runde und eine Empfehlung beim Start der Tageslektion. Bei Verzögerung oder einem Fehler übernimmt die lokale Logik die Aufgabe.

## Demomodus bereitstellen

1. Im Ordner `api` mit Wrangler an einem eigenen Cloudflare-Konto anmelden. In `wrangler.toml` steht die erlaubte Adresse der Schulungsseite als Origin.
2. Einen zufälligen Zugangscode mit mindestens 24 Zeichen erzeugen. Die folgenden Befehle nehmen die Geheimnisse interaktiv entgegen.

   ```sh
   npx wrangler secret put OPENAI_API_KEY
   npx wrangler secret put APP_ACCESS_TOKEN
   npx wrangler deploy
   ```

3. In Sprachpfad **Für Eltern → Optionale KI-Auswertung** öffnen. Die veröffentlichte Worker-Adresse und den selbst gewählten Sprachpfad-Zugangscode eingeben. **Mit einem Beispiel testen** sendet ausschließlich ein fest eingebautes erfundenes Beispiel. Der Zugangscode bleibt im aktuellen Tab. Der OpenAI-Schlüssel ist ein Geheimnis des Workers.
4. Die Schnittstelle verlangt einen Zugangscode, prüft die zugelassene Herkunft der Browseranfrage und begrenzt die Anfragen pro Minute. Der eingestellte Worker-Grenzwert gilt je Standort. Für weitere Kostenkontrolle ein eigenes API-Projekt verwenden.

## Option für echte Kurzantworten

Die bereitgestellte Konfiguration hat `ALLOW_LEARNER_DATA = "no"`. Prüfe vor einer Freischaltung die Anforderungen für personenbezogene Daten Minderjähriger und die vertraglichen Bedingungen des konkreten API-Projekts. Bei OpenAI ist für personenbezogene Daten von Kindern unter 13 oder unter dem geltenden digitalen Einwilligungsalter Zero Data Retention vorgesehen. `store:false` in einem Request ersetzt diese Kontoeinstellung nicht. [OpenAI-Leitlinie für Minderjährige](https://developers.openai.com/api/docs/guides/safety-checks/under-18-api-guidance) · [Dateneinstellungen](https://developers.openai.com/api/docs/guides/your-data)

Nach erfüllten Voraussetzungen `ALLOW_LEARNER_DATA` in der Worker-Konfiguration auf `yes` setzen und neu bereitstellen. Die KI zusätzlich je Kinderprofil in der App aktivieren. Die App überträgt keine Profilnamen, Schulklasse, Rohhistorie oder freien Texte. Kurze Antworten können dennoch personenbezogene Angaben enthalten. Die Schnittstelle gibt nur validierte Kategorien und Aufgabenplan-IDs zurück. Sie schreibt keine Rohantworten in Anwendungslogs.

Die Tests verwenden einen simulierten OpenAI-Endpunkt. Mit `npm test` im Projektordner lassen sich der Demomodus, die abgesicherte Freischaltung, das Ausgabeformat und der Anfrageschutz erneut prüfen.
