**Spätere Ergänzung:** MPREIS, dm und BIPA sind inzwischen über eigene aktuelle Shopquellen angebunden. Dieser Bericht dokumentiert die davon unabhängige Prüfung der GitHub-Exporte. Aktueller Stand: [Direktimporte](DIREKTIMPORT_2026-12-30.md).

# GitHub-Datenprüfung am 30.12.2026

Geprüft wurden die beiden vom Nutzer bestätigten Projekte [badlogic/heissepreise](https://github.com/badlogic/heissepreise) und [falknerdominik/heisse-preise-data](https://github.com/falknerdominik/heisse-preise-data). Beim Original wurden Marktliste, Aktualisierungslogik und dokumentierter Rohdaten-Export geprüft; beim zweiten Projekt zusätzlich der Release-Workflow und das tatsächlich heruntergeladene Archiv.

## Ergebnis des tatsächlichen Downloads

Die JSON-Datei war erreichbar (218.583.169 Bytes unkomprimiert), HTTP `Last-Modified` war 29.12.2026, 05:02:27 UTC. Das ist das Datum des Gesamtexports, kein Nachweis aktueller Preise aller enthaltenen Händler. Das Projekt führt Preisänderungshistorien und markiert nicht mehr im Abruf enthaltene Produkte als `unavailable`. Eine letzte Preisänderung belegt ebenfalls keine letzte Überprüfung.

| Österreichischer Projekt-Eintrag | Artikel insgesamt | Nicht als unverfügbar markiert | Letzte enthaltene Preisänderung |
|---|---:|---:|---|
| BILLA | 20.067 | 10.664 | 29.12.2026 |
| SPAR, Quelle ursprünglich INTERSPAR-Shop | 33.194 | 0 | 27.09.2026 |
| HOFER, Quelle ursprünglich Roksh | 6.520 | 0 | 07.11.2025 |
| LIDL | 0 | 0 | – |
| PENNY | 0 | 0 | – |
| MPREIS | 27.364 | 0 | 25.06.2024 |
| UNIMARKT | 3.426 | 0 | 13.02.2024 |
| dm | 34.455 | 0 | 29.07.2025 |
| BIPA | 14.522 | 0 | 20.09.2023 |
| Müller | 21.386 | 0 | 03.03.2025 |

Die Zählung betrifft den geprüften Export, keine heutige Filialverfügbarkeit. Die [Website](https://heisse-preise.io/) nennt mehrere eingestellte Aktualisierungen ausdrücklich. Die fünf zusätzlichen österreichischen Händler sind jetzt in der App auswählbar, vorerst ohne angebundene aktuelle Preisquelle. Mit den vorhandenen weiteren Marktformaten sind es insgesamt 13 auswählbare Einträge. Neue Namen verwenden gut lesbare neutrale Textdarstellungen, keine erfundenen Logos oder als offiziell ausgegebenen Markenfarbwerte.

Die Projektliste enthält außerdem dm Deutschland, REWE Deutschland, Müller Deutschland und SPAR Slowenien. Diese vier werden im Quellenbericht getrennt geprüft; sie wurden vorerst nicht in die österreichische Auswahl aufgenommen. Rückfrage zur gewünschten Länderabdeckung ist gestellt. Einträge in der Projektliste bestätigen weder heutigen Geschäftsbetrieb noch regionale Verfügbarkeit.

## BILLA: Vergleich statt ungeprüfter Zusammenführung

Der vorhandene Direktimport war vom 29.12.2026, 20:37:21 UTC. Der Abgleich über gleiche Händler-ID, gleiche Einheit und gleiche Packungsmenge ergab 9.571 vergleichbare Artikel: 9.563 gleiche und 8 unterschiedliche Preise. Unterschiedliche Erfassungszeiten können hierbei eine Rolle spielen. Weitere 389 Artikel mit Bedingungs-/Kartenhinweisen im Direktbestand wurden ausdrücklich nicht miteinander preislich verglichen. Gewichtsartikel und ungleiche Packungen sind ebenfalls ausgeschlossen.

Das ist kein EAN-Abgleich zwischen verschiedenen Händlern. Eine Namensähnlichkeit bestätigt keine Produktidentität. Der günstigere Wert aus zwei Quellen wird nicht automatisch übernommen. Beispiele und vollständige Zählungen stehen in [data-checks/heisse-preise.json](data-checks/heisse-preise.json).

## Vorbereiteter täglicher Ablauf

`npm run data:check` lädt den Rohdaten-Export einmal, validiert Markt-/Artikelstruktur und doppelte Identitäten, führt den beschriebenen Abgleich durch und schreibt atomar den kleinen Bericht `data-checks/heisse-preise.json`. Unbekannte neue Marktkennungen führen zu einem sichtbaren Fehler zur manuellen Prüfung. Fehler lassen den vorherigen Bericht und alle Preisdateien unverändert. Die Ausgaben stehen zusätzlich im Laufprotokoll.

Der vorhandene tägliche GitHub-Workflow ist lokal um diesen Schritt ergänzt. Er bleibt unabhängig von den acht tatsächlichen Preisimporten. Es wurde nichts gepusht, veröffentlicht oder remote aktiviert. Der Bericht ist eine Entwicklerprüfung; er wird nicht als Preisbestand in den Browser geladen. Der große Export wird ebenfalls nicht mit der App ausgeliefert.

Der echte Kommandozeilenabruf wurde erfolgreich getestet. `npm test` besteht mit 65 Tests, `npm run build` und `git diff --check` sind erfolgreich. Hinzu kommen gezielte Tests für Marktzuordnung, gleiche/abweichende Packungen und Preise, Gewichts-/Bedingungspreise, Duplikate und ungültige Strukturen. Die 13 Märkte wurden in Chrome in allen vier Ansichten bei 320/390/768/1440 Pixeln auf fehlende Daten, erhaltene Auswahl und Listen sowie Überlaufen geprüft. Safari, echte Smartphones und der GitHub-Runner wurden nicht geprüft.

## Weitere Quelle und Nutzungsbedingungen

### Ergänzung zu den vom Nutzer bereitgestellten Kommentaren und Filtern

Die beiden Screenshots zeigen Antworten unter `@mariozechner8024`: Die erste Antwort bezeichnet die Daten als frei verfügbar und begrüßt die mögliche Umsetzung einer mobilen App durch andere Entwickler. Das ist ein konkreter Hinweis auf die vom Betreiber gewünschte Weiterverwendung der bereitgestellten Daten. Die zweite erklärt den Totenkopf als fehlende Verfügbarkeit im Online-Sortiment; sie trifft keine Aussage über das Sortiment einer bestimmten Filiale. Die Kommentartexte wurden aus den bereitgestellten Screenshots gelesen. Das verlinkte YouTube-Video ließ sich über den verwendeten Webzugang nicht abrufen und wurde nicht angesehen.

Der übermittelte Heiße-Preise-Link schaltet „Nur verfügbar“ aus: Der erste Zustand im `f`-Parameter ist `-`; laut [Filtercode](https://github.com/badlogic/heissepreise/blob/main/site/views/items-filter.js) werden die Zustände alphabetisch serialisiert, `available` steht zuerst und `-` bedeutet `false`. Damit bleiben auch als `unavailable` markierte Archivartikel sichtbar. Datumsangaben in der URL sind Filter-/Diagrammeinstellungen und keine Bestätigung, dass die dargestellten Preise an diesem Tag erhoben wurden.

Die technische Bedeutung des Totenkopfs wurde zusätzlich im [Darstellungscode](https://github.com/badlogic/heissepreise/blob/main/site/views/items-list.js) und der [Zusammenführung](https://github.com/badlogic/heissepreise/blob/main/analysis.js) geprüft: Die Markierung folgt `unavailable`; dieses Feld wird gesetzt, wenn ein alter Artikel im neuen Abruf nicht enthalten ist. Auch eine übersprungene oder fehlgeschlagene Händlerquelle kann daher solche Markierungen erzeugen. Das Feld ist kein unabhängig überprüfter Nachweis, dass das Produkt tatsächlich nicht mehr online oder in Filialen angeboten wird. Die alten Änderungsdaten und die ausdrücklich eingestellten Händleraktualisierungen bleiben die getrennten Hinweise auf fehlende aktuelle Preiserhebung.

Die Betreiberäußerung zur Weiterverwendung wird berücksichtigt. Sie ändert weder die beobachtete Datenaktualität noch die Herkunftsgleichheit der beiden Downloads. Bestehende aktuelle Direktimporte bleiben daher erhalten; nicht neu überprüfte Archivpreise werden weiterhin nicht als heutige Kaufempfehlung eingesetzt.

### Herkunft des zweiten Projekts

[falknerdominik/heisse-preise-data](https://github.com/falknerdominik/heisse-preise-data) ist das vom Nutzer bestätigte zweite Projekt. Sein [Release-Workflow](https://github.com/falknerdominik/heisse-preise-data/blob/main/.github/workflows/download_and_release.yml) lädt ausdrücklich denselben Heiße-Preise-Export und verpackt ihn als `tar.gz`. Es sammelt keine weiteren Händlerpreise.

Das aktuelle Release-Archiv wurde am 30.12.2026 gegen 01:02 UTC heruntergeladen und ohne Dateiextraktion aus dem Archiv gelesen. Es enthielt genau eine `latest-canonical.json` mit 218.583.169 Bytes und 277.149 Artikeln. Diese Datei war **bytegenau identisch** mit dem zuvor geprüften Originalexport. Beide SHA-256-Prüfsummen waren `b785edf86024ade9345183a7d452dd20305611d188452751eaae963f78b2d5eb`. Das geprüfte Release stammt vom 29.12.2026; das Archiv war 17.726.260 Bytes groß.

Damit bringt die Zusammenführung der beiden geprüften Downloads weder zusätzliche Produkte oder Märkte noch eine unabhängige Preisbestätigung. Der tägliche Abgleich bleibt beim Originalexport. Es wurde kein zweiter redundanter Import und kein automatischer Wechsel auf einen möglicherweise älteren Spiegel eingebaut. Ein späterer Download kann einen anderen Stand haben; auch dann bleibt die Herkunft dieselbe Quelle.

Die [MIT-Lizenz](https://github.com/badlogic/heissepreise/blob/main/LICENSE) des Quellcodes bestätigt keine gesonderte Händlerdatenlizenz. Das Originalprojekt beschreibt ausdrücklich den Zugriff auf seinen Rohdaten-Export. Für die spätere Weiterveröffentlichung ist weiterhin keine umfassende Datenlizenz bestätigt; aus privatem, Studien- oder Portfolioeinsatz wurde keine pauschale rechtliche Freigabe abgeleitet.

Mit den beiden geprüften Projekten lässt sich das Ziel „fast jedes Produkt mit aktuellen Preisen in allen Märkten“ nicht erreichen. Die in der Tabelle beschriebenen Altbestände bleiben auch im zweiten Download Altbestände. Zusätzliche aktuelle Preise benötigen weitere tatsächlich aktuelle Händlerquellen. Die zehn österreichischen Händler des gemeinsamen Datenbestands sind bereits in der App vertreten; einschließlich der drei weiteren Marktformate bleibt die Auswahl bei 13 Einträgen.
