**Historischer manueller Prüfstand:** Die unten beschriebenen 29 manuell erfassten Preise wurden inzwischen durch engere automatische Teilimporte ersetzt. Aktueller Ablauf und Grenzen: [Automatische Preise](AUTOMATISCHE_PREISE.md).

# Übrige Marktformate: Quellenprüfung am 30.12.2026

## Ergebnis und Grenzen

Lokal eingebunden sind **29 manuell geprüfte Preise aus den offiziellen Wiener Flugblättern**. Das ist ein kleiner aktueller Ausschnitt, kein vollständiger automatisch aktualisierter Produktkatalog und keine bestätigte Filialverfügbarkeit. Preise wurden getrennt je Marktformat übernommen; der BILLA-Shop wurde nicht pauschal für BILLA PLUS kopiert und die drei SPAR-Formate teilen keine ungeprüft gleichgesetzte Preisliste.

| Format | Artikel | Datei | Offizielle Quelle |
|---|---:|---|---|
| BILLA PLUS | 9 | `public/data/billaplusoffers.json` | [Offizielle Flugblattseite](https://www.billa.at/unsere-aktionen/flugblatt), dort verlinktes [Wiener PDF](https://assets-eu-01.kc-usercontent.com/cc0b17b0-a734-010a-8710-f644b7ee1f24/eef7605f-8899-45e0-ab43-0e478c2a96de/BILLA_PLUS_FB_KW52_2026_Wien.pdf), Seiten 1, 7 und 12 |
| SPAR | 7 | `public/data/sparoffers.json` | [Wien, KW 53](https://flugblatt.spar.at/wien/spar/261228-1-flugblatt-kw-53/), Seiten 1, 2, 6 und 12 |
| EUROSPAR | 7 | `public/data/eurosparoffers.json` | [Wien, KW 51–53](https://flugblatt.spar.at/wien/eurospar/261217-1-flugblatt-kw-51/), Seiten 6, 11 und 13 |
| INTERSPAR | 6 | `public/data/intersparoffers.json` | [Wien, KW 53](https://flugblatt.interspar.at/wien/wien_kw53/), Seiten 7 und 8 |

Die SPAR-Flugblätter sind auf der [offiziellen Aktionsübersicht](https://www.spar.at/aktionen) separat nach Bundesland und Marktformat verlinkt. Die öffentlichen Viewer waren direkt mit HTTP 200 abrufbar. Ihre eingebetteten, durchsuchbaren Seitentexte wurden gelesen; Textreihenfolge und Bedingungen wurden manuell geprüft. Dies ist kein allgemeiner PDF-/OCR-Importer. Mehrdeutige Varianten, Packungsgrößen und reine App-Gutscheinpreise wurden ausgelassen. Die Suchkategorien wurden zur Einordnung in unsere bestehende Produktsuche zugewiesen; sie sind keine behaupteten offiziellen Shopkategorien.

## Zeitgrenzen und Mehrkauf

Der dokumentierte Prüfzeitpunkt in allen vier Dateien ist **2026-12-30T00:02:36.238Z**. Die veröffentlichten Flugblätter laufen teilweise bis 2.1.2027. In der App werden die ausgewählten Preise vorsichtshalber nur bis **31.12.2026** berücksichtigt. Dadurch wird insbesondere keine Gültigkeit an Neujahr behauptet. Das INTERSPAR-Lachsangebot beginnt ausdrücklich erst am **30.12.2026**.

Die Dateien sind feste Beobachtungen. Ein Build oder der tägliche Abruf von BILLA/PENNY/HOFER/LIDL setzt ihren Zeitpunkt nicht neu. Es existiert **kein automatischer Aktualisierer für diese vier Flugblatt-Ausschnitte**. Nach dem erfassten Zeitraum werden sie nicht mehr empfohlen, auch bei gespeicherter manueller Marktwahl.

Bei Mengenangeboten wird der ausdrücklich gedruckte **Einzelpreis** verglichen, beispielsweise Vöslauer 1,5 l zu 0,99 € statt des bedingten Preises von 0,49 € ab sechs Flaschen. EUROSPAR-Fasslbutter wird zu 2,56 € pro 250-g-Packung geführt; das Angebot ab drei Packungen bleibt ein Hinweis. Gedruckte Stattpreise wurden nicht als bestätigte Normalpreise rekonstruiert und nicht für Ersparnisbehauptungen verwendet.

Lychees bei INTERSPAR sind ausdrücklich lose Ware zu 4,99 €/kg. Sie nutzen die bereits vorhandene Kennzeichnung für kg-Schätzungen. Es wird keine feste 1-kg-Packung behauptet. Die übrigen übernommenen Artikel haben eindeutig angegebene Packungsgrößen oder Stückmengen.

## Noch kein vollständiger SPAR-Produktwelt-Import

Die [SPAR-Produktwelt-FAQ](https://www.spar.at/service/produktwelt-faq) beschreibt aktuelle Produktinformationen für SPAR, EUROSPAR und INTERSPAR ohne Registrierung. Laut [SPAR-Einkaufslisten-FAQ](https://www.spar.at/service/einkaufsliste-faq) werden Preise täglich aktualisiert, beziehen sich auf den gewählten Markt und können bei selbstständigen Kaufleuten zusätzlich abweichen. Ein beliebiger Referenzpreis ist daher keine bestätigte Auskunft für alle Formate und Filialen.

Direkte Abrufe der Produktwelt und FAQ lieferten hier weiterhin HTTP 403 mit Schutzseite. Auch ein gewöhnlicher isolierter Chrome-Aufruf der Produktwelt lieferte HTTP 403. Es wurde keine Schutzabfrage umgangen. Der in einem älteren öffentlichen Connector genannte Suchdienst `search-spar.spar-ics.com/fact-finder/rest/v4/search/products_lmos_at` antwortete HTTP 400: Der Datenkanal existiert nicht mehr. Die Behauptung des älteren Connectors wurde deshalb nicht als Nachweis eines laufenden Zugangs übernommen.

Ein Drittanbieter erwähnt eine neuere Backend-Domain für die Produktwelt. Die konkreten öffentlich nutzbaren Endpunkte und die korrekte Marktzuordnung konnten nicht bestätigt werden. Es wurde kein kostenpflichtiger Anbieter eingerichtet und kein unbestätigter Zugang eingebaut.

Für BILLA PLUS liegt ein aktuelles offizielles Flugblatt mit ausdrücklich genannten PLUS-Angeboten vor. Daraus folgt keine Gleichheit des gesamten Sortiments oder aller Preise mit dem BILLA-Onlineshop. Der verifizierte Ausschnitt bleibt deshalb in einer eigenen Datei.

## Umsetzung und Prüfung

- Markt-IDs, gespeicherte Listen und Preisberechnung bleiben erhalten. Nur die vier Quellenzuordnungen wurden erweitert. Der historische INTERSPAR-Bestand in `public/data/spar.json` bleibt unverändert erhalten; er wird für aktuelle Vorschläge nicht herangezogen.
- Marktauswahl, ausgewählte Märkte, Vergleich und Einkauf weisen sichtbar auf Wiener Ausgabe, manuelle Prüfung, Teilsortiment und fehlende automatische Aktualisierung hin. Anbieterlinks führen direkt zum jeweiligen offiziellen Flugblatt.
- Die Suche erkennt beim neuen PLUS-Artikel auch „Äpfel“ unter dem gedruckten Singular „Apfel“. Andere Wort- und Kategorieprüfungen bleiben bestehen.
- `npm test`: **49 Tests bestanden** (37 Vitest, 12 Node), einschließlich vier neuer Tests für getrennte Formatquellen, normale Einzelpreise, begrenzte Gültigkeit und Apfel/Äpfel.
- `npm run build` und `git diff --check`: bestanden.
- Chrome bei **320, 390, 768 und 1440 px**: alle vier Ansichten, Quellen-/Regionshinweise, korrekte Einzelpreise, 7 zugeordnete und ein offener Artikel im Testkorb, unabhängig nachgerechnete Teilsumme 22,16 €, Häkchen nach Neuladen erhalten. Keine JavaScript-Seitenfehler und kein horizontales Überlaufen.
- Simuliertes Datum 1.1.2027: keine Vorschläge oder wählbaren Preise aus diesen Ausschnitten; alle acht Testeinträge bleiben unter „Noch offen“ erhalten.
- Kein Deployment oder Veröffentlichung. Safari, echte Smartphones und tatsächliche Preise in einzelnen Filialen sind nicht geprüft. Weiterverwendungsrechte der Preisdaten bleiben vor einer Veröffentlichung zu klären.
