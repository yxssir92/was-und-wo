**Spätere Ergänzung am selben Tag:** [SPAR-Produktwelt mit drei getrennten Wiener Referenzfilialen und PLUS-Abholshopkatalog](PRODUKTWELT_2026-12-30.md). Die nachfolgende Tabelle dokumentiert den vorherigen Shopimport.

# Aktuelle Händlerquellen und tägliche Aktualisierung

## Erfolgreiche lokale Abrufe am 30.12.2026

| Quelle | Importierte Produkte/Angebote | Umfang |
|---|---:|---|
| BILLA | 11.501 | Öffentlicher Online-Katalog, gültige Packungen und bestätigte Kilopreise |
| PENNY | 318 | Online gelistetes Teilsortiment |
| HOFER | 314 | Öffentlich gelistete Kategorieausschnitte |
| LIDL | 74 | Öffentlich gelistete Filialangebote mit eindeutigen Größen und Preisen |
| **MPREIS, neu** | **2.062** | Reguläre Einzel-/Dauerpreise aus 47 anfänglichen Lebensmittel-/Getränkekategorien und deren verlinkten Unterkategorien |
| **dm Österreich, neu** | **1.213** | Ernährungskatalog, eindeutige Einzelpreise und Mengen |
| **BIPA Österreich, neu** | **67** | Reguläre Ernährungspreise ohne reine Online-/Aktions-/Kartenangebote |
| BILLA PLUS | 4 | Automatischer Wiener Flugblatt-Ausschnitt |
| SPAR | 4 | Automatischer Wiener Flugblatt-Ausschnitt |
| EUROSPAR | 6 | Automatischer Wiener Flugblatt-Ausschnitt |
| INTERSPAR | 2 | Automatischer Wiener Flugblatt-Ausschnitt |

Insgesamt 15.565 importierte Datensätze aus elf getrennten Quellen, darunter 3.342 Datensätze aus drei neuen Shopquellen. Das sind keine vollständig abgedeckten Sortimente und keine bestätigten Filialverfügbarkeiten. Die App validiert die Dateien beim Laden zusätzlich. Die Anzahl kann bei jedem neuen Abruf wechseln.

## Neue Direktquellen

**MPREIS:** Die [öffentliche Website](https://www.mpreis.at/) verlinkt Lebensmittel-/Getränkekategorien. Deren eingebetteter JSON-Zustand liefert Produkt-ID, Namen, Marke, Packung und Preis. Der Import liest die Daten ohne Ausführung fremden JavaScripts. Genutzt werden die öffentlich enthaltenen Produkte der ermittelten Kategorien und ihrer tiefer verlinkten Unterkategorien. Die Erfassung ist auf höchstens 150 Kategorieseiten begrenzt; weitere Ergebnisseiten einzelner Kategorien und das gesamte Sortiment sind damit nicht zugesagt.

Die Preise stammen aus dem beobachteten Standardkontext ohne gewählte Filiale (interne Preis-Marktkennung `8450`). Es wird keine bestimmte Filiale als ausgewählt ausgegeben. Nur ausdrücklich reguläre Preise einschließlich „Immer günstig“ werden übernommen, wenn Preisfelder, Packung und Währung übereinstimmen. Aktionen, Mehrkauf, App-Preise und gewichtsabhängige Artikel werden in diesem neuen Import zunächst ausgelassen. Die Website kann ohne Filialwahl abweichende oder keine Verfügbarkeitsangaben liefern; daraus wird keine Filialverfügbarkeit abgeleitet. Die öffentlichen Standardpreise werden in der App entsprechend beschrieben.

**dm:** Der öffentliche österreichische Katalog-Endpunkt `product-search.services.dmtech.com/at/search/crawl` wurde direkt geprüft. Die Kategorie `040000` enthält Ernährung. Der Endpunkt begrenzt eine Antwort auf 1.000 Produkte; eine versuchte Folgeseite lieferte keinen verwendbaren vollständigen Bestand. Deshalb wird diese Kategorie über drei geprüfte Preisbänder (bis 2 €, 2–4 €, ab 4 €) vollständig je Abfrage eingelesen. Überschneidungen werden anhand der Händler-ID zusammengeführt; widersprüchliche Ergebnisse brechen ab. Übersteigt ein Band das Limit, bleibt der bisherige Bestand erhalten und die Bänder müssen angepasst werden.

Der Import verwendet ausschließlich den `at`-Katalog und Links auf `www.dm.at`, keine deutschen Preise. Der dargestellte Einzelpreis, das numerische Preisfeld, Packungsmenge und gedruckter Grundpreis müssen zusammenpassen. Unklare Mengen, abweichende Bezugsgewichte, reine Online-Markierungen und Karten-/Couponhinweise werden ausgelassen. Die Schnittstelle antwortet mit einem Cache-Maximalalter von vier Tagen; tägliches Abrufen garantiert deshalb keine minutengenaue Änderungserkennung beim Händler. Die Website und Schnittstelle bleiben öffentliche, nicht zugesagte Datenzugänge. Beispiel: [dmBio Alpenmilch](https://www.dm.at/p/d/1455033/dmbio-alpenmilch-haltbar-3-5-prozent).

**BIPA:** Die [Ernährungsübersicht](https://www.bipa.at/c/ernaehrung) verlinkt Kategorien. Die darin öffentlich eingebetteten Seitenzustände müssen den österreichischen EUR-Kontext bestätigen. Aus den ersten sichtbaren Kategorieergebnissen werden ausschließlich reguläre, bestellbare Produkte mit expliziter Packungsgröße und plausiblen Grundpreisen übernommen. Die tatsächlichen Produktlinks stammen aus der HTML-Seite. Reine Online-Angebote, Aktions-/Kartenpreise, Mindestabnahmemengen und unklare Bezugsgewichte werden nicht als normale Preise eingesetzt. Dies ergibt bewusst einen kleinen, überprüfbaren Ausschnitt.

Pro Kategorieseite gibt es eine kurze Pause. Fehlende Seiten, Schutzmeldungen und unerwartete Strukturen brechen die jeweilige Quelle ab, statt eine unvollständige Erfassung als neuen Stand zu speichern. Bei HTTP 429 wird eine begrenzte Wartezeit einschließlich `Retry-After` respektiert; bei längeren Vorgaben wird abgebrochen. HTTP 401/403/404 werden nicht wiederholt oder umgangen.

## Weiterhin fehlende beziehungsweise eingeschränkte Quellen

- **Müller:** Startseite, Lebensmittelkategorie und Robots-Datei antworteten beim normalen direkten Abruf mit HTTP 403. Keine Zugangssperre umgangen und kein Scheinimport eingerichtet. Auswählbar, „Keine Preisdaten“.
- **UNIMARKT:** Die frühere Shopadresse zeigt eine Schließungsseite (`/upload/content/schliessung/…`) statt eines aktuellen Produktkatalogs. Die [offizielle Presseunterlage 2024](https://unimarkt.at/wp-content/uploads/Jahrespressegespraech-UNIGruppe_2024_final.pdf) beschreibt die Schließung des damaligen Onlineshops. Keine aktuellen Preise angebunden.
- **SPAR/EUROSPAR/INTERSPAR:** Die Produktwelt und der frühere Lebensmittelshop waren direkt mit HTTP 403 geschützt. Die offiziellen Wiener Flugblätter bleiben als getrennte, kleine automatische Teilquellen erhalten. Die [SPAR-FAQ](https://www.spar.at/service/produktwelt-faq) beschreibt die Produktwelt und mögliche Preisabweichungen selbstständiger Kaufleute; sie wurde nicht als zugesagte frei zugängliche API interpretiert.
- **BILLA PLUS:** Weiterhin der eigene Wiener Flugblatt-Ausschnitt. Der BILLA-Katalog wird nicht als bestätigter BILLA-PLUS-Bestand kopiert.

## Täglicher Ablauf und Veröffentlichung

Der Benutzer hat in diesem Schritt ausdrücklich auch den Push auf GitHub beauftragt. Der vorhandene Pages-Workflow führt `npm test`, `npm run data`, den getrennten Heiße-Preise-Quellenabgleich und `npm run build` aus. Der tägliche Termin ist **05:20 UTC**: 06:20 Uhr MEZ beziehungsweise 07:20 Uhr MESZ. GitHub kann geplante Läufe verzögern oder auslassen.

Jede Quelle ersetzt ihre Datei erst nach einem erfolgreichen Abruf des beschriebenen Umfangs. Ein Fehler lässt Datei und Erfassungszeit unverändert. Nach einem erfolgreichen Build speichert der Workflow die Preisdateien und den Prüfbericht mit einem Bot-Commit auf `main`. Dadurch steht bei einem späteren Ausfall auch im frischen Actions-Checkout der letzte erfolgreiche Stand zur Verfügung. Ein fehlgeschlagener Abruf setzt keinen Zeitstempel neu. Bot-Pushes mit dem regulären `GITHUB_TOKEN` starten laut [GitHub-Dokumentation](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow) keinen rekursiven Push-Lauf.

Danach wird die bestehende GitHub-Pages-Webapp aktualisiert. Gespeicherte Einkaufslisten bleiben im Browser unter demselben Speicherschlüssel. Markt-IDs, Preisvergleich, Zeitgrenzen und Mengenberechnung werden weiterverwendet; für die neuen Quellen sind keine zusätzlichen App-Abhängigkeiten installiert worden.

## Prüfung

Der lokale Gesamtlauf aller elf Quellen und der anschließende vertiefte MPREIS-Abruf waren erfolgreich. Gezielte Tests prüfen die drei Parser, Standard-/Länderkontexte, Mengen und Grundpreise, nicht zulässige Angebote, Preisbandüberschneidungen und Abruffehler. Ein isolierter Test mit simuliertem HTTP 403 bestätigte für alle drei neuen Quellen unveränderte Preisdateien einschließlich der Erfassungszeit und einen Fehlerstatus.

`npm test` besteht mit 73 Tests; `npm run build`, `git diff --check` und die YAML-Syntaxprüfung sind erfolgreich. Chrome-Prüfungen aller vier Ansichten bei 320, 390, 768 und 1440 Pixeln bestätigen aktuelle Quellen, MPREIS-Milch für 0,84 € je Liter, BIPA-Quellwasser für 0,79 € je 300 ml, Mengen/Summen, offene Einträge und gespeicherte Häkchen ohne horizontales Überlaufen oder JavaScript-Fehler. Die tatsächlichen Remote-Ergebnisse stehen bei [GitHub Actions](https://github.com/yxssir92/was-und-wo/actions).

Nicht zugesagt: vollständige Sortimente, minutengenaue Aktualität, Filialpreise oder Filialverfügbarkeit. Safari und echte Smartphones wurden in diesem Schritt nicht geprüft. Die technischen Abrufe sind kostenlos erreichbar; eine umfassende juristische Prüfung der Weiterveröffentlichungsrechte wurde nicht durchgeführt.
