# Erweiterte Importe, 30.12.2026

HOFER: vollständige Pagination der öffentlichen Produktübersicht, mit konsistentem Gesamtumfang, erwarteten Offsets und eindeutigen SKUs. Live: 1.207 Treffer geprüft, 665 verwendbare Tagespreise gegenüber vorher 314 Produkten. Ausschlüsse für unbekannte Packung, variable Gewichte, eingestellte Produkte und mehrdeutige Preise bleiben erhalten. Zukünftiges onSaleDate wird nicht übernommen.

Lidl: öffentliche AT-Suche statt der ersten Ausschnitte weniger Kategorien. Vollständige Pagination, gleiche Gesamtzahl, exakte Seitenlänge, eindeutige IDs. Live: 282 Treffer geprüft, 72 heute gültige Preise gegenüber 31 heute gültigen Artikeln im bisherigen 74-Artikel-Bestand. 41 zusätzliche IDs. Die Accept-Inhaltsaushandlung muss allgemeine Antworttypen erlauben; reines application/json lieferte auf Folgeseiten HTTP 401. JSON wird weiterhin strikt geparst. Keine Anmeldung oder Schlüssel verwendet. Regional-/Varianten-/Karten-/Mehrkaufregeln unverändert.

SPAR/EUROSPAR/INTERSPAR: 21 statt 11 abgefragte Kategorien, darunter gesamte Beilagen, Backen, Frühstück, Kaffee, Tee, Essig/Öl, Fertiggerichte, Tiefkühlprodukte, Eier und Joghurt/Topfen. Bisherige Unterkategorien bleiben für die Suchzuordnung erhalten; bei Überlappungen werden die Kategorien zusammengeführt. Keine doppelte Produktzählung. Widersprüchliche Packungen/Preise brechen den Import weiterhin ab. Maximal 400 Requests je Referenzmarkt, maximal 60 Seiten je Kategorie. Getrennte Marktbezüge und Tagesprüfung unverändert. Konservative Auslassung unklarer 1-kg-Thekenreferenzen bei Käse und Fertiggerichten. Die drei Referenzfilialen bleiben unverändert.

Alle fünf Quellen geben neue Preise nur bis zum Ende des Wiener Abruf-/Quelltags für den Vergleich frei. Lidl-Angebote müssen außerdem bereits begonnen haben und dürfen nicht abgelaufen sein. Die bestehende Vergleichslogik prüft die Gültigkeit erneut bei Verwendung und berücksichtigt sie auch bei manuellen Zuordnungen. Keine Datumsverlängerung alter Dateien bei Abruffehlern.

Ein schneller SPAR-Liveversuch traf HTTP 429; die bisherigen Dateien wurden atomar erhalten. Der bisherige Abstand von fünf Sekunden wurde wiederhergestellt und die serverseitige Wartefrist respektiert. Größere Abrufe dauern entsprechend länger. Kein Umgehen von Zugriffssperren.

Prüfungen: Pagination inklusive zweiter/letzter Seite, wiederholte Seiten/IDs, wechselnde Gesamtzahl, ungültige und zukünftige Datumsangaben, Tagesfreigabe, alte/zukünftige Lidl-Angebote und Erhalt genauer SPAR-Unterkategorien. Produktionsbuild und gesamter Testsatz erfolgreich. Kein Deployment.

## Vollständiger Live-Lauf

SPAR Markt 4110: 1.559 gültige Produkte gespeichert (vorher 496); alle 21 Kategorien vollständig gelesen. Laufzeit rund 21 Minuten bei fünf Sekunden Mindestabstand je Anfrage.

Ein zusätzlich erprobter serverseitiger Verfügbarkeitsfilter wurde wieder entfernt: Die Anzahl verfügbarer Produkte änderte sich bei EUROSPAR zwischen zwei Seiten von 44 auf 43; die Konsistenzprüfung brach den Import korrekt ab. Auch der INTERSPAR-Versuch mit diesem Filter brach sicher ab. Im endgültigen Import werden stattdessen die Kategorien ohne diesen veränderlichen Filter vollständig gelesen und Verfügbarkeit, Marktbezug, regulärer Preis und Quelltag weiterhin je Artikel geprüft.

Lidl: bekannte Startzeiten werden auf den tatsächlichen Zeitpunkt geprüft. Angebote mit einem Ablauf innerhalb des Abrufstags werden konservativ ausgelassen, damit sie nach Ablauf nicht bis zum Tagesende weiterverwendet werden. Die 72 gültigen Preise blieben im erneuten Live-Lauf unverändert. Antworten müssen das österreichische Sortiment und die österreichische Sprachregion bestätigen.

Die Suche erkennt jetzt auch die neue SPAR-Kategorie „Essig & Öl“ für Olivenöl; Sauce/Pesto mit Olivenöl bleiben ausgeschlossen.

Lokale Aktualisierung aller fünf Quellen:

```sh
npm run data -- hofer lidl sparcatalog eurosparcatalog intersparcatalog
```

Die SPAR-Referenzen bleiben lokale Abrufe; die bisherigen HTTP-403-Grenzen des GitHub-Runners werden durch diese Erweiterung nicht aufgehoben.

EUROSPAR Markt 4131: 2.253 gültige Produkte gespeichert (vorher 708); alle 21 Kategorien vollständig gelesen. Laufzeit rund 21 Minuten.

Die gemeinsame Vergleichsfreigabe verwendet jetzt ausschließlich den Status „aktuell“ (höchstens 48 Stunden). „Ältere“ und „veraltete“ Preise werden auch bei manueller Marktwahl nicht verwendet. Markthinweise und Auswahlknöpfe nutzen dieselbe zentrale Regel. Für die fünf erweiterten Quellen begrenzt zusätzlich die Tagesfreigabe den Zeitraum. Regressionstest prüft automatische Wahl, manuelle Wahl, Summe und den Fall ohne aktuelle Quelle.

## Abschluss

INTERSPAR Markt 8200: 2.216 gültige Produkte gespeichert (vorher 599); alle 21 Kategorien vollständig gelesen. Alle fünf angefragten Quellen wurden erfolgreich aktualisiert.

| Quelle | Neuer gültiger Bestand |
|---|---:|
| HOFER | 665 |
| Lidl | 72 |
| SPAR 4110 | 1.559 |
| EUROSPAR 4131 | 2.253 |
| INTERSPAR 8200 | 2.216 |

88 Tests bestanden (44 Vitest, 44 Node), abschließender Produktionsbuild und git diff --check erfolgreich. Zusätzlicher Selbstcheck verwendet die tatsächlich gespeicherten Dateien mit dem transpilierten App-Parser und der unveränderten Vergleichslogik: keine vom Parser verworfenen Zeilen, eindeutige IDs je Quelle, alle Preise am Prüfzeitpunkt gültig, alle am Folgetag ungültig. Alle 14 Testbegriffe finden einen aktuellen Vorschlag; die Prüfung bestätigt weder Produktidentität noch Filialverfügbarkeit. Am Folgetag erzeugen auch manuelle Zuordnungen zu jedem der fünf Märkte keinen Preisvorschlag und keine Einkaufssumme aus diesen abgelaufenen Beständen.

Nicht veröffentlicht. Keine Prüfung realer Filialpreise oder auf echten Smartphones. Die SPAR-Referenzen benötigen weiterhin lokale Tagesabrufe. Die vollständigen drei SPAR-Läufe dauern mit dem bestehenden Abstand von fünf Sekunden zusammen etwa eine Stunde.
