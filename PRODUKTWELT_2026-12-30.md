# Produktwelt und PLUS-Abholshop: aktuelle Referenzpreise

Prüfstand: 30.12.2026. Dieser Bericht ergänzt die früheren [Shopimporte](DIREKTIMPORT_2026-12-30.md) und ersetzt für die vier Formate die kleinen Flugblattausschnitte als aktive Preisquelle.

## Getrennte Referenzen

| Format | Referenz in Wien | Quellenschlüssel | Verwendbare Produkte |
|---|---|---|---:|
| SPAR | Gumpendorfer Straße 121, 1060, Markt 4110 | `sparcatalog` | 496 |
| EUROSPAR | Wagramer Straße 171, 1220, Markt 4131 | `eurosparcatalog` | 708 |
| INTERSPAR | Schottentor, Schottengasse 6–8, 1010, Markt 8200 | `intersparcatalog` | 599 |
| BILLA PLUS | Abholshop Hütteldorfer Straße 112, 1140, Markt 00-1400 | `billapluscatalog` | 9.409 |

Die vier angegebenen Wiener Standorte dienen als getrennte Referenzen. Markt-IDs und gespeicherte Listen bleiben unverändert. Die vier alten `...offers.json` und der historische `spar.json` bleiben als frühere Beobachtungen erhalten und werden für diese Vorschläge nicht mehr geladen.

Die Referenz steht in der Marktauswahl, bei jedem aufgeklappten Vergleichsangebot sowie in den Datenhinweisen. Es gibt keine Zusage für andere Filialen oder österreichweit einheitliche Preise. PLUS-Abholshoppreise sind nicht als bestätigte Regal- oder Lieferpreise ausgewiesen. Diese Unterscheidung erscheint zusätzlich auf den Arbeitsansichten.

## SPAR-Produktwelt

Die öffentliche [SPAR-Produktwelt](https://www.spar.at/produktwelt/lebensmittel) liefert über `api-scp.spar-ics.com/ecom/pw/v1/search/v1/navigation` strukturierte Produktdaten. Der direkte Abruf wurde ohne Anmeldung, Schlüssel oder kostenpflichtigen Anbieter geprüft. Die SPAR-Website selbst antwortete beim normalen Browserabruf mit einem Schutzbildschirm; dieser wurde nicht umgangen. Der frühere Fact-Finder-Kanal `products_lmos_at` existiert nicht mehr und wird nicht verwendet.

Die öffentliche Filialliste `/mobile/b2c/apps/spar/v1/spar-app-at/v8/public/shops` bestätigt vor jedem Import Typ, Adresse, Wien, Auswählbarkeit und Preis-/Verfügbarkeitsanzeige. Selbstständige Kaufleute werden für diese Referenzen nicht akzeptiert. Die vollständige Filialliste mit unnötigen Kontaktfeldern wird nicht gespeichert oder veröffentlicht. Jede Produktantwort muss exakt die angeforderte Markt-ID enthalten. Gleiche Preise in mehreren Filialen sind eigenständige Beobachtungen, keine Kopien einer Formatdatei.

Vollständig paginiert werden elf überprüfte Kategorien: Frisch-/Haltbarmilch, Butter, Naturjoghurt, Schnittkäse, Nudeln/Teigwaren, Reis/Hülsenfrüchte, Mehl/Grieß, Zucker/Traubenzucker, Müsli/Cerealien, Mineralwasser/Soda und gemahlener Kaffee. Es ist ausdrücklich kein Vollsortiment. Die Kategorieprüfung der App erkennt die echten Produktwelt-Bezeichnungen für Nudeln und Reis zusätzlich zu den bisherigen Quellen.

Übernommen werden nur verfügbare, als relevant markierte Artikel mit regulärem Einzelpreis, expliziter Packungsgröße und passendem gedruckten Grundpreis. App-, Mengen-, Prozent- und Aktionspreise sowie Vorbestellartikel bleiben in diesem Import ausgeschlossen. Packungspreis und Basispreis der Quelle müssen übereinstimmen. Ein Preis pro 100 g darf nicht als Preis einer 1-kg-Packung erscheinen. Die unklare 1-kg-Referenz an der Käsetheke wird ausgelassen; Obst, Fleisch und andere lose Ware werden durch diesen Import nicht ergänzt. Die bisherigen Gewichtsregeln anderer Quellen bleiben erhalten.

Laut [offizieller Produktwelt-FAQ](https://www.spar.at/service/produktwelt-faq) werden die Preise täglich aktualisiert und gelten nur bis zum Tagesende; auch Verfügbarkeitsangaben können verzögert sein. Deshalb muss `last_imported_price` dem aktuellen Wiener Kalendertag entsprechen und darf nicht in der Zukunft liegen. Jeder übernommene Preis erhält genau diesen Tag als Preiszeitraum.

## BILLA PLUS mit Abholmarkt-Parameter

Das öffentlich ausgelieferte JavaScript des [BILLA Online-Shops](https://shop.billa.at) verwendet bei gewählter Abholung `storeId` für Produktabfragen. Die öffentliche Liste `/api/stores` enthält die Markt-ID `00-1400`, den Typ `Billa Plus`, Österreich, Wien, Hütteldorfer Straße 112, 1140 und `PickupAvailable`. Der Import bestätigt diese Angaben vor jedem Lauf und fragt dann **jede** Seite mit `storeId=00-1400` ab:

```text
https://shop.billa.at/api/product-discovery/products?page=0&pageSize=500&storeId=00-1400
```

Die Kontextprüfung lieferte 10.692 rohe Produkte für `00-1400` und einen abweichenden Bestand von 10.876 für die ebenfalls offiziell gelistete PLUS-Filiale `00-1007`. Eine absichtlich ungültige Marktkennung antwortete mit HTTP 404. Der Parameter wird bei diesen geprüften Abrufen also tatsächlich ausgewertet. Daraus wird keine Garantie für identische Regalpreise abgeleitet. Es wird nicht einfach der allgemeine BILLA-Katalog unter PLUS dupliziert.

Die vorhandene REWE-Abbildung für Packungen, Gewichtsware, Einzel-/Mehrkauf- und Kartenhinweise wird wiederverwendet. Zusätzlich muss der gewählte Preis zum gedruckten Grundpreis und dessen Bezugseinheit passen. Bei Mehrkauf wird weiterhin nur der bestätigte Einzelpreis verglichen; widersprüchliche Standard-/Grundpreisfelder werden ausgelassen. Lose Ware behält die bereits bestehende eindeutig gekennzeichnete 1-kg-Referenz. Fehlende/unklare Mengen und zukünftige oder bereits abgelaufene Angebote werden nicht aufgenommen.

Seitenoffset, tatsächliche Trefferzahl und `isTotalTruncated=false` werden geprüft. Alle Seiten bis zum ausgewiesenen Gesamtbestand müssen erfolgreich abgerufen werden; doppelte SKUs brechen ab. Die Preisfreigabe wird zusätzlich auf den aktuellen Wiener Abrufstag begrenzt. Ein längeres Originalangebot wird nicht als Bestätigung des Folgetags behandelt. Das ist eine konservative Importregel, keine Behauptung über die tatsächliche Dauer eines regulären Shoppreises.

Ein allgemeiner, öffentlich zugesagter PLUS-Datenzugang oder eine Datenlizenz ist damit weiterhin nicht bestätigt. Die offizielle Quelle liefert hier den Online-Katalog im geprüften Abholmarkt-Kontext. Andere PLUS-Filialen und Lieferpreise werden daraus nicht berechnet.

## Tagesablauf und Fehlerfälle

`npm run data` enthält lokal weiterhin elf aktive Quellen. GitHub fragt gezielt nur die acht dort erfolgreich erreichbaren Quellen einschließlich BILLA PLUS ab. Die vier aktiven Quellenschlüssel wechseln von `...offers` auf `...catalog`; App-Markt-IDs, Preisberechnung und Speicherformat bleiben erhalten. Einzelabruf:

```sh
npm run data -- sparcatalog eurosparcatalog intersparcatalog billapluscatalog
```

Zwischen SPAR-Anfragen liegen mindestens fünf Sekunden. Der erste schnellere Versuch traf eine HTTP-429-Ratenbegrenzung und wurde ohne Teilbestand verworfen. `Retry-After` wird beachtet; eine noch laufende Wartefrist sperrt im selben Prozess auch weitere Abrufe derselben Quelle. Fehlende Seiten, doppelte Seiten, widersprüchliche Packungen/Preise, geänderte Referenzdaten oder überschrittene Grenzen brechen den jeweiligen Import ab. Ein Preisstand wird erst nach vollständiger Prüfung atomar ersetzt. Alte Datei und Zeitstempel bleiben bei Fehlern erhalten.

**Ausführungsort:** Die öffentlichen SPAR-Produktabfragen funktionieren vom geprüften Mac aus, im GitHub-Runner jedoch nicht. Schutzantworten werden nicht umgangen. Eine automatische lokale Ausführung benötigt einen laufenden Mac und Codex.

Ohne erfolgreiche Tagesaktualisierung bleiben alle Listeneinträge erhalten, aber die abgelaufenen Preise werden auch bei gespeicherter manueller Zuordnung nicht vorgeschlagen. Die Marktauswahl zeigt bei diesen Beständen „Kein gültiger Tagespreis“, statt nur auf das junge Abrufdatum zu vertrauen.

Der vorhandene GitHub-Workflow läuft weiterhin täglich um 05:20 UTC. Der Zeitrahmen bleibt 15 Minuten, weil die langsamen SPAR-Abfragen dort nach dem bestätigten HTTP 403 ausgelassen werden. Erfolgreiche Preisdateien werden vor der Pages-Veröffentlichung per Bot-Commit erhalten. Code-Pushes bauen und veröffentlichen den eingecheckten geprüften Preisstand; neue Shopabrufe laufen beim täglichen Termin oder bei manuell gestartetem Workflow. GitHub kann geplante Läufe verzögern oder auslassen. Keine Garantie für einen dauerhaft unveränderten, öffentlich erreichbaren Endpunkt oder eine Datenlizenz.

## Tatsächlich durchgeführte Prüfungen

- Alle vier Liveimporte erfolgreich. INTERSPAR wurde nach einem Verbindungsfehler ohne Teilübernahme vollständig wiederholt.
- 82 Tests bestanden (42 Vitest und 40 Node-Tests): Filialkontext, vollständige Pagination, Preis-/Packungsprüfung, Mehrkauf, alte/zukünftige Daten, Tagesgrenzen und Erhalt gespeicherter Listen.
- Produktionsbuild mit `npm run build` erfolgreich.
- Alle vier neuen Dateien werden vom echten Datenleser der App ohne verlorene Datensätze akzeptiert; eindeutige IDs, konsistente Grundpreise und Tagesgrenzen geprüft.
- Simuliertes HTTP 403: alle vier Dateien samt Zeitstempeln unverändert, Import beendet sich mit Fehlerstatus.
- Chrome bei 320, 390, 768 und 1440 Pixeln: alle vier Ansichten, Referenzhinweise, fünf zugeordnete und ein offener Testartikel, korrekte Mengen/Summen, gespeicherte Häkchen und Marktauswahl. Kein horizontales Überlaufen und keine JavaScript-Fehler.
- Mit Browseruhr nach Wiener Mitternacht: alle sechs Einträge bleiben erhalten, keine abgelaufenen Preisvorschläge, Marktauswahl zeigt fehlende Tagesfreigabe.
- Browserprüfung erfolgte mit reduzierter Bewegung; Navigation und Animationslogik wurden nicht verändert.
- [GitHub-Tageslauf](https://github.com/yxssir92/was-und-wo/actions/runs/52678933743): acht Direktquellen inklusive 9.409 PLUS-Preisen erfolgreich, Bot-Commit und Veröffentlichung bestätigt. Alle drei SPAR-Produktabfragen antworteten dort mit HTTP 403; die lokal geprüften Dateien blieben unverändert. Ein grüner Gesamtworkflow wurde ausdrücklich nicht als Beleg für erfolgreiche SPAR-Abrufe gewertet.
- Die Datumsvalidierung für PLUS verwirft auch unbekannte oder unmögliche Originaldaten vor der Tagesfreigabe. Ein erneuter Liveabgleich mit dieser strengeren Prüfung ergab denselben Bestand von 9.409 Produkten.

Nicht geprüft: echte Regalpreise, Safari und ein physisches Smartphone. Öffentlicher technischer Zugriff bestätigt keine Wiederverwendungslizenz.
