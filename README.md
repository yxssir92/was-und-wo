# Was und Wo

[Webapp öffnen](https://yxssir92.github.io/was-und-wo/) · [Repository](https://github.com/yxssir92/was-und-wo)

Eine Webapp für Österreich: Märkte auswählen, eine Einkaufsliste mit Begriffen wie „Milch“ erstellen, Online-Preise vergleichen und den Einkauf nach Märkten aufteilen.

## Lokal starten

Node.js 24 oder neuer und npm werden benötigt.

```sh
npm ci
npm run dev
```

Die Terminalausgabe zeigt die lokale Adresse. Im selben WLAN lässt sich auch die angezeigte Netzwerkadresse am Handy öffnen. Dafür muss der Laptop eingeschaltet bleiben. Ein öffentlicher Testlink wird über GitHub Pages bereitgestellt.

```sh
npm test
npm run build
npm run data
npm run data:check
```

## Stand des Prototyps

- React, Vite und TypeScript; keine Anmeldung oder kostenpflichtige Schnittstelle.
- Mehrere benennbare Listen, Stückzahlen, Marktauswahl und Häkchen werden ausschließlich im lokalen Browser gespeichert.
- Vergleich und manuelle Marktwahl; ähnliche Produkte sind ausdrücklich gekennzeichnet.
- Der niedrigste Grundpreis bestimmt den Vorschlag. Die Summe rechnet mit ganzen Packungen, nicht mit einer vorgegebenen identischen Gesamtmenge.
- Abgelaufene, zukünftige und mehr als 48 Stunden alte Preise werden nicht automatisch vorgeschlagen. Auch gespeicherte manuelle Zuordnungen umgehen diese Grenzen nicht.
- Einkauf ohne gefundenen Preis bleibt unter „Noch offen“ erhalten.

## Daten

Aktuelle Nachprüfung der erweiterten HOFER-, Lidl- und SPAR-Importe: [Validierung und Grenzen](research/preisquellen-2026-12-30/VALIDIERUNG_PUNKT2.md).

Die erweiterten HOFER-/Lidl-Importe und die 21 SPAR-Kategorien sind im [Importbericht](research/preisquellen-2026-12-30/IMPORT_UMSETZUNG.md) dokumentiert. Neue Preise dieser Quellen sind im Vergleich nur am Wiener Abruf-/Quelltag freigegeben; fehlgeschlagene Abrufe verlängern die Gültigkeit nicht.

Siehe [PRODUKTWELT_2026-12-30.md](PRODUKTWELT_2026-12-30.md) für die aktuellen SPAR-Referenzfilialen und den PLUS-Abholshopimport sowie [DIREKTIMPORT_2026-12-30.md](DIREKTIMPORT_2026-12-30.md) für die weiteren Shopimporte und [DATENSTATUS.md](DATENSTATUS.md) für frühere Prüfungen. Die Dateien in `public/data` enthalten Beobachtungen aus öffentlichen Websites, keine zugesagten Filialpreise. Sie werden bei Veröffentlichung mit ausgeliefert. Eine Lizenz für die kommerzielle oder weitere Verbreitung dieser Preisdaten ist nicht bestätigt. Die MIT-Lizenz fremden Scraper-Codes begründet keine Datenlizenz.

Der Import ersetzt eine Datei erst nach einem erfolgreichen vollständigen Abruf der jeweiligen Teilquelle. Bei Fehlern bleiben die vorherigen Daten und ihr Zeitstempel erhalten. Der GitHub-Workflow aktualisiert sieben angebundene Quellen einschließlich des PLUS-Abholshops täglich um 05:20 UTC (06:20 Uhr MEZ bzw. 07:20 Uhr MESZ) und führt den Heiße-Preise-Quellenabgleich aus. Erfolgreich aktualisierte Preisdateien werden durch einen Bot-Commit erhalten; dadurch ist beim nächsten Abruffehler der letzte erfolgreiche Stand verfügbar. Code-Pushes bauen und veröffentlichen den eingecheckten geprüften Preisstand; neue Shopabrufe laufen beim täglichen Termin oder bei manuell gestartetem Workflow. SPAR, EUROSPAR und INTERSPAR werden lokal importiert: Ihre Produktabfragen antworteten beim geprüften GitHub-Lauf mit HTTP 403. Sie werden deshalb dort nicht weiter abgefragt. Ohne lokalen Tagesabruf laufen ihre Preisfreigaben ab. GitHub Actions kann geplante Läufe verzögern oder auslassen. Die Website kann dadurch neuere Daten enthalten als die eingecheckten Dateien. Ein fehlgeschlagener Abruf macht alte Daten nicht wieder aktuell.

Marktformate werden nicht künstlich gleichgesetzt. SPAR, EUROSPAR und INTERSPAR haben getrennte Produktwelt-Importe regulärer Packungspreise aus je einer ausdrücklich benannten Wiener Referenzfiliale. Elf geprüfte Lebensmittelkategorien werden langsam und vollständig paginiert; Preise anderer Filialen werden daraus nicht abgeleitet. BILLA PLUS verwendet den öffentlichen Online-Katalog mit der ausdrücklich geprüften Abholmarkt-ID der Filiale Hütteldorfer Straße 112, 1140 Wien. Abholshop-, Regal- und Lieferpreise werden nicht gleichgesetzt. Für alle vier Referenzen gilt die Preisfreigabe nur am Wiener Quell-/Prüftag. Details und aktuelle Bestandszahlen: [Produktwelt- und PLUS-Abholshopimport](PRODUKTWELT_2026-12-30.md). Die früheren kleinen Flugblattimporte sind in [Automatische Preise](AUTOMATISCHE_PREISE.md) dokumentiert. HOFER und LIDL liefern öffentlich gelistete Teilsortimente; ihre Grenzen stehen in [DATENPRUEFUNG_2026-12-29.md](DATENPRUEFUNG_2026-12-29.md). Der historische INTERSPAR-Bestand in `spar.json` bleibt unverändert erhalten und wird für die aktuellen Vorschläge nicht verwendet.

Zehn Märkte sind auswählbar: BILLA, BILLA PLUS, SPAR, EUROSPAR, INTERSPAR, HOFER, LIDL, PENNY, dm und BIPA. MPREIS, UNIMARKT und Müller wurden aus der App entfernt. Bereits gespeicherte Einkaufslisten bleiben erhalten; entfernte Märkte werden aus der Auswahl gefiltert.

`npm run data:check` lädt den dokumentierten Heiße-Preise-Export einmal und schreibt eine kleine Prüfung nach [data-checks/heisse-preise.json](data-checks/heisse-preise.json). Gleiche BILLA-IDs mit gleicher Packung werden mit unserem Direktimport verglichen; Gewichts- und Bedingungspreise bleiben dabei außen vor. **Dies ist ein Quellenabgleich, kein Preisimport.** Der geprüfte Export enthält bei den neuen österreichischen Händlern nur als nicht verfügbar markierte Altbestände. Die Downloadzeit, das Änderungsdatum der Gesamtdatei und die letzte Preisänderung werden nicht als neue Preisprüfung ausgegeben. Auch das zweite Projekt `falknerdominik/heisse-preise-data` wurde geprüft: Es verpackt denselben Export; die heruntergeladenen Dateien waren bytegenau identisch. Deshalb gibt es keinen doppelten täglichen Abruf und keine zusätzliche Marktabdeckung daraus. Prüfstand und Quellen: [GITHUB_DATENPRUEFUNG.md](GITHUB_DATENPRUEFUNG.md).

Die Suche ist regelbasiert und kann falsch oder unvollständig zuordnen. Der tatsächliche Produktname, Packung und Grundpreis müssen vor dem Einkauf geprüft werden. Keine bestätigte Filialverfügbarkeit, kein einheitlicher Pfandvergleich. Mengenangebote sind nur Hinweise; der Vergleich verwendet den normalen Einzelpreis. Lose BILLA-/PENNY-Gewichtsware mit bestätigtem Kilopreis wird zunächst für 1 kg geschätzt; Plus/Minus ändern die Einkaufsmenge in ganzen kg. Bei festen Packungen zählt die Menge weiterhin Packungen. Der endgültige Preis loser Ware richtet sich nach dem gewogenen Gewicht. Unklare Gewichts-/Stückpreise werden beim Import ausgelassen.

## Weiterentwicklung

Die Dateien unter `src/lib` enthalten Datenmodell, Suche, Preisvergleich, Zeitregeln und Formatierung getrennt von der Oberfläche. Sie können später in eine mobile App übernommen werden. `storage.ts` verwendet derzeit die Browserplattform und braucht auf iOS/Android einen passenden lokalen Speicher.

Das [ursprüngliche Konzept](konzept_was_und_wo.md) bleibt als Ausgangspunkt erhalten; die späteren Entscheidungen und der tatsächlich implementierte Stand sind hier dokumentiert. Es gibt noch keine native iOS-/Android-App und keinen eigenen Server.
