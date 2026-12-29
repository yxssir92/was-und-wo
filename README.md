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
npm run data -- billa penny
```

## Stand des Prototyps

- React, Vite und TypeScript; keine Anmeldung oder kostenpflichtige Schnittstelle.
- Mehrere benennbare Listen, Stückzahlen, Marktauswahl und Häkchen werden ausschließlich im lokalen Browser gespeichert.
- Vergleich und manuelle Marktwahl; ähnliche Produkte sind ausdrücklich gekennzeichnet.
- Der niedrigste Grundpreis bestimmt den Vorschlag. Die Summe rechnet mit ganzen Packungen, nicht mit einer vorgegebenen identischen Gesamtmenge.
- Abgelaufene, zukünftige und mehr als sieben Tage alte Preise werden nicht automatisch vorgeschlagen. Auch gespeicherte manuelle Zuordnungen umgehen diese Grenzen nicht.
- Einkauf ohne gefundenen Preis bleibt unter „Noch offen“ erhalten.

## Daten

Siehe [DATENSTATUS.md](DATENSTATUS.md) für Prüfungen und Grenzen. Die Dateien in `public/data` enthalten Beobachtungen aus öffentlichen Websites, keine zugesagten Filialpreise. Sie werden bei Veröffentlichung mit ausgeliefert. Eine Lizenz für die kommerzielle oder weitere Verbreitung dieser Preisdaten ist nicht bestätigt. Die MIT-Lizenz fremden Scraper-Codes begründet keine Datenlizenz.

Der Import ersetzt eine Datei erst nach einem erfolgreichen vollständigen Abruf. Bei Fehlern bleiben die vorherigen Daten und ihr Zeitstempel erhalten. Ein Workflow versucht täglich um 05:20 UTC BILLA und PENNY zu aktualisieren und die Webapp neu zu veröffentlichen. Die Website kann dadurch neuere Daten enthalten als die eingecheckten Dateien. Ein fehlgeschlagener Abruf macht alte Daten nicht wieder aktuell.

Marktformate werden nicht künstlich gleichgesetzt. Ohne eigene Daten bleiben BILLA PLUS, SPAR, EUROSPAR, HOFER und LIDL auswählbar und zeigen keine Preise. Der historische INTERSPAR-Bestand ist nur zur Ansicht vorhanden.

Die Suche ist regelbasiert und kann falsch oder unvollständig zuordnen. Der tatsächliche Produktname, Packung und Grundpreis müssen vor dem Einkauf geprüft werden. Keine bestätigte Filialverfügbarkeit, kein einheitlicher Pfandvergleich. Mengenangebote sind nur Hinweise; der Vergleich verwendet den normalen Einzelpreis. Gewichtsartikel mit nicht abgebildeter Mengenlogik werden beim Import ausgelassen.

## Weiterentwicklung

Die Dateien unter `src/lib` enthalten Datenmodell, Suche, Preisvergleich, Zeitregeln und Formatierung getrennt von der Oberfläche. Sie können später in eine mobile App übernommen werden. `storage.ts` verwendet derzeit die Browserplattform und braucht auf iOS/Android einen passenden lokalen Speicher.

Das [ursprüngliche Konzept](konzept_was_und_wo.md) bleibt als Ausgangspunkt erhalten; die späteren Entscheidungen und der tatsächlich implementierte Stand sind hier dokumentiert. Es gibt noch keine native iOS-/Android-App und keinen eigenen Server.
