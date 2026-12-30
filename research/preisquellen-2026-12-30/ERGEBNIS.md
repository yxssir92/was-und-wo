# Preisquellenprüfung, 30.12.2026

Dies ist Recherche, keine Änderung der laufenden Importer oder Preisdateien. Andere Agenten bearbeiten derzeit bereits die App; ihre Änderungen wurden nicht verändert. Maschinenlesbare Prüfungen stehen neben dieser Datei.

## Heisse Preise

Originalexport heute vollständig neu geladen und mit dem vorhandenen `checkHeisseData` geprüft. BILLA: 20.067 historische IDs, 10.659 nicht als unverfügbar markiert, letzte Preisänderung 30.12.2026. Abgleich mit lokalem BILLA-Direktbestand vom 30.12.2026 04:29 UTC: 9.573 gleiche IDs/Packungen und Preise, keine Abweichungen; 389 bedingte Preise ausgelassen. Kein unabhängiger Filialtest.

SPAR 33.194 IDs / letzte Änderung 27.09.2026; HOFER 6.520 / 07.11.2025; MPREIS 27.364 / 25.06.2024; UNIMARKT 3.426 / 13.02.2024; dm 34.455 / 29.07.2025; BIPA 14.522 / 20.09.2023; Müller 21.386 / 03.03.2025. Alle diese Bestände sind vollständig als unavailable markiert. Lidl und Penny: null Artikel. Deutschland/Slowenien gesondert in heisse-pruefung.json. unavailable bedeutet fehlend im neuen Abruf, nicht unabhängig bestätigte Filialauslistung. Letzte Preisänderung bedeutet nicht letzte Überprüfung.

Quelle: https://heisse-preise.io/data/latest-canonical.json
Dokumentation: https://github.com/badlogic/heissepreise#using-data-from-heisse-preiseio

## HOFER: konkreter größerer Abruf

`https://www.hofer.at/produkte?page=2` liefert tatsächlich die nächste Seite (offset 60). Rootseite hat offset 0, limit 60, totalCount 1206. Alle 21 Seiten sequenziell mit 500 ms Pause abgerufen. Assertions prüften konstanten Gesamtumfang, erwartete Offsets, vollständige Seitenlängen, eindeutige SKUs und vollständigen Abschluss.

Ergebnis: 1.206 eindeutige Produkte, 706 durch unverändertes mapHofer akzeptierte Kandidaten. Alle 314 bisherigen IDs enthalten; 392 zusätzliche Kandidaten. Enthält saisonale Weihnachtsware und möglicherweise Nonfood. Nicht als 706 heute verfügbare Lebensmittel ausgeben! Vor Übernahme Warengruppen und Saison-/Gültigkeitsregeln kontrollieren. Die Preise stammen aus der aktuellen Website, nicht aus einer Filialprüfung.

Umsetzung: fetchHofer von der bisherigen Auswahl weniger Kategoriepfade auf vollständige Pagination der Produktübersicht erweitern. Validierung und atomare Schreibregeln beibehalten; begrenzte Gesamtzahl, Duplikate und Teilabrüche prüfen. Tests für zweite Seite, letzte Teilseite, wiederholte Seite, verändertes totalCount und HTTP-Fehler. Kategorie- und Saisonprüfung vor breiter Freigabe ergänzen.

## Lidl: öffentlicher Suchendpunkt funktioniert

`https://www.lidl.at/q/api/search?version=2.1.0&assortment=AT&locale=de_AT&fetchsize=48&offset=0`

Der Pfad /q/api/search und die Version stehen in der öffentlichen Nuxt-Konfiguration. Erfolgreicher Abruf ohne Schlüssel/Anmeldung. Sechs Seiten mit Offsets 0,48,96,144,192,240 vollständig geprüft (Gesamtzahl, Offset, Länge, eindeutige Produkt-ID). Produktdaten unter items[].gridbox.data können direkt an bestehendes mapLidl gehen.

282 eindeutige Treffer, 126 akzeptierte Kandidaten gegenüber aktuell 74 lokalen Artikeln: 52 zusätzliche IDs, keine alte lokale ID fehlt. Der Bestand war während der Recherche von einem anderen Prozess aktualisiert worden; deshalb zählt der Vergleich den beim Abschluss vorhandenen Stand, nicht ältere Dokumentationszahlen. Enthält Food/Near-Food, Tierbedarf und zukünftige Angebote. `category=Food` allein ist kein verlässlicher Filter auf menschliche Lebensmittel. Vor Freigabe Kategorien und Angebotsdatum beachten; keine bundesweite Verfügbarkeit behaupten.

Ein einfaches ?page=2 an der HTML-Kategorieseite wiederholte dieselben vier Produkte. Stattdessen den bestätigten Suchendpunkt mit Offset nutzen. Bestehende Prüfungen auf Regionalpreis, Einzelpreis, Packung und Gültigkeitsfenster beibehalten. Kein Vollsortiment: 282 ist die aktuelle öffentliche Suchmenge, keine Aussage zum tatsächlichen Lidl-Filialsortiment.

## SPAR / EUROSPAR / INTERSPAR

Öffentlicher bestehender Produktwelt-Endpunkt:
`https://api-scp.spar-ics.com/ecom/pw/v1/search/v1/navigation?query=*&page=1&marketId=4110&filter=pwCategoryIds%3Alebensmittel&hitsPerPage=32`

Erste Seite für Markt 4110, 4131 und 8200 erfolgreich gelesen: jeweils 16.256 Katalogtreffer, 508 Seiten zu 32. Die jeweils 32 Treffer hatten ausschließlich den angeforderten Marktbezug. Der gleiche Gesamtumfang bestätigt keine gleiche Verfügbarkeit oder gleiche Preise. Die Wirkung des breiten Kategoriefilters ist nicht separat bewiesen; Zahl vorsichtshalber als Katalogtreffer behandeln. hitsPerPage=100 lieferte weiterhin 32; tatsächliche Antwortgröße beachten.

Bisher beschränkt SPAR_CATEGORIES den Import auf elf Kategorien; zusätzlich begrenzen 180 Gesamtrequests und maximal 60 Seiten je Kategorie den Lauf. Ein breiter 508-Seiten-Abruf würde diese Grenzen erreichen. Lösung: Lebensmittel-Unterkategorien aus der tatsächlichen Navigation bestimmen und vollständig paginieren; pro Artikel Kategorie behalten. Gegen unbeabsichtigte Gesamtwiederholungen und doppelte Seiten prüfen, nur nach tatsächlicher Bestandsmessung passende Grenzen setzen. Nicht einfach alle Grenzen entfernen. Bestehende Markt-, Tages-, Packungs- und Grundpreisprüfung erhalten. Lose Ware und Käsethekenreferenzen brauchen eigene Semantik; `mapSpar(..., 'Lebensmittel')` wäre keine sichere Abkürzung, weil es die Kategorieprüfung der Käsetheke umgehen könnte.

Kein vollständiger 1.524-Seiten-Crawl durchgeführt. Keine belastbare Zahl zusätzlicher verwendbarer SPAR-Preise ermittelt. Auf GitHub antworteten die bisherigen Produktabfragen laut Projektbericht mit 403; lokaler Abruf oder eigener autorisierter Server muss vor täglichem Betrieb geprüft werden. Keine Sperrumgehung.

SPAR erklärt Marktbezug und Aktualisierung: https://www.spar.at/service/produktwelt-faq und https://www.spar.at/service/einkaufsliste-faq

## Ungeeignete Abkürzung: ROKSH als HOFER-Regalpreise

ROKSH erklärt ausdrücklich eigene Onlinepreise, die von HOFER-Filialpreisen abweichen können. Deshalb höchstens eigene Quelle mit eigener Bezeichnung, keine Übernahme als HOFER-Regalpreis.
https://help.roksh.com/at/roksh-neues-modell

## E-Mail-Entwurf an Mario (nicht versendet)

Betreff: Heisse Preise: aktuelle Quellen für österreichische Supermarkt-App

Hallo Mario,

ich entwickle gerade die österreichische Einkaufslisten- und Preisvergleichs-App „Was und Wo“. Danke für Heisse Preise und dafür, dass du die Daten zur Weiterverwendung bereitstellst!

Ich habe den Rohdatenexport geprüft: BILLA ist aktuell; bei SPAR und HOFER sind nur ältere, als unavailable markierte Bestände enthalten, Lidl ist leer. Gibt es dafür neuere Exporte, gepflegte Forks oder öffentliche Quellen, die du empfehlen würdest?

Direkt bei HOFER konnte ich die Produktübersicht mit ?page=2 usw. paginieren. Bei Lidl funktioniert derzeit /q/api/search mit österreichischem Sortiment und Offset. Bei SPAR nutzen wir die Produktwelt mit ausdrücklich gewähltem Markt. Kennst du dabei Fallstricke oder bessere Wege zu einem möglichst vollständigen aktuellen Sortiment, insbesondere bei den Diskontern?

Du hattest erwähnt, dass die Daten für beliebige Zwecke verwendet werden dürfen. Könntest du mir bitte kurz bestätigen, ob das auch das Speichern, Aktualisieren und öffentliche Anzeigen in unserer App einschließlich einer späteren kommerziellen Nutzung umfasst und welche Quellenangabe du möchtest?

Vielen Dank und liebe Grüße
Yassir
