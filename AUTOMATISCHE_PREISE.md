**Abgelöst für SPAR/EUROSPAR/INTERSPAR:** [Aktueller Produktwelt-Import und PLUS-Abholshop](PRODUKTWELT_2026-12-30.md). Dieser Bericht dokumentiert den vorherigen Flugblattstand.

# Automatische kostenlose Teilquellen

Prüfstand des ersten lokalen Flugblattimports am 30.12.2026. Die spätere Erweiterung um Shopimporte und Veröffentlichung steht in [Direktimporte](DIREKTIMPORT_2026-12-30.md).

| Format | Sicher gelesene Angebote im Test | Offizielle Wiener Ausgabe |
|---|---:|---|
| SPAR | 4 | [KW 53](https://flugblatt.spar.at/wien/spar/261228-1-flugblatt-kw-53/) |
| EUROSPAR | 6 | [KW 51, weiterhin gültige Ausgabe](https://flugblatt.spar.at/wien/eurospar/261217-1-flugblatt-kw-51/) |
| INTERSPAR | 2 | [KW 53](https://flugblatt.interspar.at/wien/wien_kw53/) |
| BILLA PLUS | 4 | [Wiener Flugblatt](https://view.publitas.com/billa-plus/billa_plus_fb_kw52_2026_wien/) |

Dies sind 16 Angebote, kein vollständiger Produktkatalog. Der automatische Parser erkennt weniger Produkte als der vorherige manuelle Ausschnitt. Die App behält die vier getrennten Quellen und Markt-IDs bei.

## Ermittlung und Prüfung

BILLA PLUS: Die [offizielle Flugblattseite](https://www.billa.at/unsere-aktionen/flugblatt) liefert die aktuelle Publitas-Adresse. Der Import prüft Händler, Region Wien, Seitenanzahl, vollständige Seitentexte und Angebotszeitraum. Genutzt werden die öffentlichen `data.json`- und `spreads.json`-Dateien des eingebetteten Viewers, keine angemeldete oder kostenpflichtige Schnittstelle. Der derzeitige Parser erkennt wenige eindeutig zuordenbare Obst-/Gemüseangebote mit ausdrücklich gedrucktem Packungspreis, Packung und dazu passendem Grundpreis. Er berechnet keinen fehlenden Packungspreis aus einem Grundpreis zurück.

SPAR/EUROSPAR/INTERSPAR: Die üblichen Übersichts- und Produktseiten waren teilweise mit HTTP 403 geschützt. Die öffentlichen Wochenflugblätter waren erreichbar. Der Import prüft ein begrenztes, aus den beobachteten Adressen abgeleitetes Muster für die letzten 21 Tage: Montag/Dienstag/Donnerstag bei SPAR und EUROSPAR, Wochenadresse bei INTERSPAR. Zwischen Folgeversuchen liegen 500 ms. Format, genaue Originaladresse, Seiten und echter Gültigkeitszeitraum müssen übereinstimmen. Nur HTTP 404 führt zum nächsten Kandidaten; Schutzmeldungen, Verbindungsfehler und unerwartete Strukturen brechen ab. Eine gefundene aktuelle, aber nicht eindeutig lesbare Ausgabe führt nicht zum Rückgriff auf eine ältere Ausgabe.

Der SPAR-Parser verwendet die öffentlichen Suchtexte im JSON des Viewers. Er erkennt wenige bekannte Produktlayouts und ausdrücklich gedruckte Einzelpreise. Beispielsweise werden 0,99 € für eine Flasche übernommen; 0,49 € ab sechs Flaschen bleibt ein Hinweis. Kartenpreise, fehlende Einzelpreise und mehrdeutige Zuordnungen werden nicht geschätzt. Wiederholungen mit widersprüchlichen Einzelpreisen brechen den Import ab.

Diese öffentlichen Seitenformate und Adressmuster sind keine zugesagte API. Neue Layouts oder URL-Muster können Anpassungen erfordern. Es wurden keine Zugangssperren umgangen. Neue Abhängigkeiten wurden nicht installiert.

## Zeitregeln und Fehlerfälle

Die Originalausgabe kann mehrere Tage gültig sein. Die App gibt automatisch gelesene Flugblattpreise konservativ nur bis zum aktuell geprüften Wiener Kalendertag frei; deshalb heißt der Hinweis „Für den Vergleich geprüft bis“. Sonntags und an österreichischen bundesweiten Feiertagen erfolgt keine neue Freigabe. Das ist keine Aussage über Öffnungszeiten bestimmter Filialen.

Ein erfolgreicher Import ersetzt nur seine eigene Datei atomar. Bei Fehlern bleiben Datei und Erfassungszeit unverändert. Ohne neue Freigabe bleiben Produkte und Listeneinträge sichtbar, erhalten jedoch keinen automatischen Preisvorschlag. Auch eine gespeicherte manuelle Zuordnung kann diese Grenze nicht umgehen. Die bisherigen Preisberechnungen und der lokale Listenspeicher bleiben erhalten.

`npm run data` aktualisiert alle acht angebundenen Teilquellen. Einzelne Quellen können über ihre bestehenden Schlüssel ausgewählt werden, etwa `npm run data -- sparoffers eurosparoffers intersparoffers billaplusoffers`.

Der GitHub-Pages-Workflow enthält diese Importe. Sein täglicher Termin ist 05:20 UTC. Verzögerungen oder Ausfälle von GitHub Actions sind möglich. Die spätere Veröffentlichung und der Erhalt erfolgreicher Preisstände sind in [Direktimporte](DIREKTIMPORT_2026-12-30.md) beschrieben.

## Prüfungen

Liveabrufe aller vier Formate erfolgreich. Parser-Tests decken Einzel-/Mehrkauf, uneindeutige Daten, Zeiträume, Feiertage, Jahreswechsel, unvollständige Seiten und Abruffehler ab. Ein simulierter Netzwerkausfall ließ alle vier Preisdateien einschließlich ihrer Zeitstempel unverändert.

Chrome-Prüfung aller vier Ansichten bei 320, 390, 768 und 1440 Pixeln: getrennte Quellen und Regionshinweise, korrekte Einzelpreise, sieben zugeordnete und ein offener Artikel, Testsumme 16,80 €, gespeicherte Häkchen sowie kein horizontales Überlaufen. Mit auf den Folgetag gesetzter Browseruhr wurden alle acht Testartikel ohne Preisfreigabe beibehalten; veraltete Angebote waren auch manuell nicht kaufbar.

Nicht geprüft: echte Filialpreise oder Verfügbarkeit, Safari, echtes Smartphone und der GitHub-Runner. Eine Datenlizenz für eine Weiterveröffentlichung ist durch den kostenlosen technischen Zugriff nicht bestätigt.
