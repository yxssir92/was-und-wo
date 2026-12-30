# Einkaufstest am 29.12.2026

Lokaler Test mit dem vorhandenen Datenbestand; keine erneute Prüfung der Preise in Filialen oder auf Anbieter-Websites. Alle acht Marktformate ausgewählt. Isolierte Chrome-Browserkontexte; vorhandene persönliche Listen wurden nicht verändert. Keine Veröffentlichung oder Deployment.

## Ergebnis

20 typische Einkaufsbegriffe, bei Milch zwei Packungen und sonst eine Packung. 19 Einträge erhalten einen gültigen Vorschlag; Bananen bleiben ohne Preis unter „Noch offen“. Geschätzte Teilsumme: **38,90 €**. Das ist die Summe dieses Testkorbs aus den geladenen Dateien, keine bestätigte aktuelle Filialsumme oder Ersparnis. Ähnliche Produkte bleiben als solche bezeichnet. Die Marktwahl erfolgt weiterhin nach Grundpreis; die Summe verwendet ganze Packungen.

## Behobene Fehler

- **Butter:** Die zu breite Kategorieprüfung ließ auch HOFER-Schmelzkäse „Butter-Rahm“ zu. Butterkäse und andere Käseprodukte werden ausgeschlossen; allgemeine Milchprodukte-Kategorien werden nur am Ende eines Kategoriepfads akzeptiert.
- **Hühnerbrust:** Vorhandene Hendl-/Hühnerfilets wurden unter diesem Begriff nicht gefunden. Passende Filet-/Brustnamen werden innerhalb der Fleischkategorien als ähnliche Produkte gefunden. Keulen, Pute, Tierfutter und Aufstriche aus anderen Kategorien bleiben ausgeschlossen. Bio-Einschränkungen gelten weiter.
- **Kartoffeln:** Ein BILLA-Hendlfilet steht im gelieferten Datenbestand fälschlich in der Kartoffelkategorie. Zusätzlich zum Kategoriepfad ist jetzt ein Kartoffel-/Erdäpfelname erforderlich. Die Quelldatei wird nicht umgeschrieben.
- **Hinweise:** Die Erklärung unterscheidet jetzt korrekt „ältere“ (bis sieben Tage, weiterhin verwendbare) von „veralteten“ Preisen (ausgeschlossen). Ein einzelner fehlender Eintrag wird grammatisch korrekt bezeichnet. Keine Änderung der Preisregeln.

## Beobachteter Testkorb

Die Preise und Zuordnungen gelten für den Testzeitpunkt und die mitgelieferten Daten. Keine bestätigten Produktidentitäten.

| Begriff | Packungen | Vorgeschlagener Markt | Tatsächlicher Artikel | Packung | Preis je Packung |
|---|---:|---|---|---|---:|
| Milch | 2 | BILLA | Clever Haltbarmilch 0.5% | 1 l | 0,84 € |
| Butter | 1 | BILLA | Clever Österreichische Teebutter | 250 g | 1,39 € |
| Bananen | 1 | Offen | Kein passender Artikel im Bestand | – | Kein Preis |
| Eier | 1 | BILLA | Clever Eier aus Bodenhaltung M | 15 Stk | 3,80 € |
| Brot | 1 | BILLA | Clever Mischbrot 45% | 1 kg | 1,61 € |
| Reis | 1 | BILLA | Clever Langkornreis | 1 kg | 1,13 € |
| Nudeln | 1 | BILLA | Clever Fusilli | 1 kg | 1,28 € |
| Mehl | 1 | BILLA | Clever Weizenmehl Glatt | 1 kg | 0,71 € |
| Zucker | 1 | BILLA | Clever Feinkristallzucker | 1 kg | 0,99 € |
| Salz | 1 | BILLA | Clever Kristallsalz | 500 g | 0,37 € |
| Haferflocken | 1 | BILLA | Clever Haferflocken Zart | 500 g | 0,69 € |
| Joghurt | 1 | BILLA | Clever Joghurt Natur 0.1% | 250 g | 0,46 € |
| Gouda | 1 | HOFER | Gouda Scheiben | 400 g | 2,53 € |
| Äpfel | 1 | PENNY | Äpfel | 2 kg | 2,29 € |
| Tomaten | 1 | BILLA | Clever Tomaten | 1 kg | 2,49 € |
| Kartoffeln | 1 | BILLA | Wunderlinge Erdäpfel | 2,5 kg | 2,07 € |
| Zwiebeln | 1 | BILLA | Clever Zwiebel Gelb | 3 kg | 1,98 € |
| Hühnerbrust | 1 | PENNY | Hühnerfilet* | 1 kg | 6,99 € |
| Mineralwasser | 1 | BILLA | Clever Mineralwasser Still | 1,5 l | 0,45 € |
| Olivenöl | 1 | BILLA | Clever Raffiniertes Olivenöl | 1 l | 5,99 € |

## Durchgeführte Prüfungen

- `npm test`: **41 Tests bestanden** (31 Vitest, 10 Node); drei neue Regressionstests für die Suchfehler.
- `npm run build`: bestanden; `git diff --check`: bestanden.
- Chrome bei **320, 390, 768 und 1440 px**, alle vier Ansichten: Märkte auswählen, 20 Artikel per Eingabe/Enter hinzufügen, Mengen ändern, nach Neuladen wiederfinden, konkrete Artikel und Packungen prüfen, Preisvergleich öffnen und Einkauf aufteilen. Kein horizontales Überlaufen und keine JavaScript-Seitenfehler.
- Niedrigere zukünftige LIDL-Milchpreise und zukünftige PENNY-Hühnerfiletpreise bleiben ausgeschlossen. Fehlende Marktquellen bleiben ausdrücklich ohne Preise. Grundpreise der gewählten Artikel sind mit Packungsmenge und Packungspreis konsistent (Rundung auf Cent).
- Teilsumme unabhängig aus gewählten Packungspreisen und Mengen nachgerechnet; 19 zugeordnete und ein offener Eintrag. Häkchen für zugeordnete und offene Produkte, Listenwechsel und Neuladen erhalten die Zustände. Mengenänderung auch per Tastatur geprüft.
- Zusätzlicher manueller Milchvergleich: zweimal HOFER zu 1,32 € ergibt 2,64 €, auch nach Neuladen. Zurücksetzen auf den automatischen Vorschlag ergibt zweimal BILLA zu 0,84 € = 1,68 €.
- Simulierter fehlgeschlagener Datenabruf zeigt „Keine Preisdaten“. Simulierte fehlgeschlagene Speicherung zeigt die vorhandene Warnung. Diese Fehler wurden ausschließlich im isolierten Testkontext erzeugt.
- Bei 768 px reduzierte Bewegung aktiviert. Bildschirmaufnahmen und detaillierte Ergebnisse liegen im lokalen Visualisierungsordner unter `basket/`.

## Grenzen

Kein echter Einkauf vor Ort, keine echten iOS-/Android-Geräte, keine native Bildschirmtastatur und kein Safari-Test. Die Sortimente bleiben unvollständig; insbesondere Bananen sind im verwendbaren Bestand nicht enthalten. Die regelbasierte Suche kann bei anderen Begriffen oder falschen Quellkategorien weitere Fehler liefern. Fehlende Treffer beweisen keine fehlende Verfügbarkeit im Markt. Keine Änderung an Preisberechnung, Datenquellen, Speicherstruktur oder Layout.
