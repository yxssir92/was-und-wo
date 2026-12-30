# Nachprüfung der erweiterten Preisimporte

Prüfstand 30.12.2026. Die erweiterten Importer waren im aktuellen Git-Stand bereits integriert. Diese Nachprüfung ergänzt den früheren [Umsetzungsbericht](IMPORT_UMSETZUNG.md).

## Tatsächlich geprüft

- HOFER erneut vollständig abgerufen: 1.207 Quelltreffer, 665 verwendbare Tagespreise.
- Lidl erneut vollständig abgerufen: 283 Quelltreffer, 72 verwendbare Tagespreise. Die öffentliche Suchmenge ist kein vollständiges Filialsortiment.
- Gespeicherte erweiterte Referenzbestände vollständig durch den tatsächlichen App-Parser geprüft: SPAR 1.559, EUROSPAR 2.253, INTERSPAR 2.216 Produkte. Ihre originalen Abrufzeiten blieben unverändert.
- Für alle fünf Dateien: keine verworfenen Zeilen, eindeutige IDs, rechnerisch passende Grundpreise, am Prüfzeitpunkt gültige Preiszeiträume. Am Folgetag sind alle Preise abgelaufen; gespeicherte manuelle Zuordnungen umgehen diese Grenze nicht.
- Die neue Suche auf der öffentlichen Website mit Hafermilch, laktosefreier Milch und Frischmilch geprüft; passende Vorschläge und kein horizontales Überlaufen bei 390 Pixeln.
- Gesamter Testsatz und Produktionsbuild erfolgreich.

## Zusätzliche SPAR-Stichprobe

Obst/Gemüse, Brot/Gebäck und Süßes/Salziges: erste Seite je Kategorie und Referenzfiliale live gelesen, insgesamt neun Abfragen mit je 32 Quelltreffern. Marktbezug, Seitenmetadaten und Übernahme durch den echten Mapper geprüft. Ergebnisse: [Stichproben](VALIDIERUNG_PUNKT2.json).

Das ist kein vollständiger Neuimport dieser drei großen Kategorien und keine Aussage über die Zahl zusätzlicher eindeutiger Produkte. Die vorhandenen gespeicherten Bestände wurden durch diese Stichprobe weder ersetzt noch zeitlich aufgefrischt. Die komplette Bestandsprüfung steht in [Bestandsprüfung](BESTANDSPRUEFUNG_PUNKT2.json).

## Zusätzliche Absicherung

Die bisherige konservative Behandlung unklarer 1-kg-Thekenreferenzen gilt jetzt auch für Obst/Gemüse und Brot/Gebäck. Ohne bestätigte feste Packung wird eine solche Referenz nicht zum Packungspreis umgedeutet. Explizite 500-g-Packungen und 1-kg-Vorratsartikel wie Mehl bleiben von dieser Einschränkung unberührt. Regressionstests decken diese Abgrenzung ab. Der gespeicherte Bestand enthielt zum Prüfzeitpunkt keine betroffenen 1-kg-Obst-/Gemüse-/Brotzeilen.

## Grenzen

SPAR bleibt ein lokaler Import mit benannten Wiener Referenzfilialen; die dokumentierte GitHub-Sperre ist nicht aufgehoben. Ein kompletter erneuter SPAR-Durchlauf wurde hier nicht durchgeführt. Keine unabhängige Prüfung echter Regalpreise, Warenbestände oder identischer Produkte. Lidl lieferte im geprüften Ausschnitt keinen passenden gewöhnlichen Milch-Treffer; daraus folgt keine Aussage über Milch in den Filialen.
