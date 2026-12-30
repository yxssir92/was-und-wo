# Originalgestaltung mit gezielten Ergänzungen

Grundlage ist Commit `bc56d33` (vor dem nicht veröffentlichten Redesign). Die fünf Redesign-Dateien wurden einzeln aus diesem Commit wiederhergestellt; ihr vorheriger Inhalt liegt zusätzlich unter `/private/tmp/was-und-wo-redesign-backup`. Kein Git-Reset, keine Änderung an Preisen, Datenquellen, Markt-IDs oder Speicherformaten.

## Bewegung

- Die verbundene Navigation zeigt ausschließlich die aktuelle Position. Frühere Schritte werden nicht als erledigt markiert. Die Linie läuft 380 ms mit `cubic-bezier(.22, 1, .36, 1)` zum Ziel und lässt sich währenddessen umkehren.
- Alle Aufrufer verwenden `createViewNavigation`: Navigation, Hauptbuttons, Markenlink, Listenwechsel und neue Liste. Nur die jeweils letzte Anfrage darf die Ansicht aktualisieren. Nur ein tatsächlicher Wechsel fokussiert die neue Überschrift.
- Die View Transitions API animiert ausschließlich die Arbeitsfläche. Alte Inhalte sind Browserbilder, keine doppelte interaktive DOM-Struktur. Navigation und App-Rahmen werden nicht skaliert. Bei fehlender API erscheint die neue Ansicht sofort mit einem kleinen Web-Animations-Eingangseffekt. Eingaben bleiben im bestehenden App-Zustand.
- Abhaken aktualisiert die Checkbox unmittelbar. Sechs dekorative Punkte bewegen sich maximal 20 px für 420 ms. Rückgängig machen, initiales Laden und normale Neudarstellung erzeugen keine Partikel. Die Elemente werden entfernt.
- Reduzierte Bewegung: keine Zooms, Partikel oder eigenen Randeffekte; die Linie springt sofort zur Position. Ein währenddessen geänderter Wunsch beendet laufende Bewegung.

## Tatsächlich scrollender Bereich und Overscroll

Das Original verwendet das Dokument (`document.scrollingElement`), keinen eigenen Scrollbereich. Die bestehenden nativen Gesten bleiben erhalten; `overscroll-behavior` wird nicht als Bounce-Implementierung verwendet.

Es gibt keine eigene elastische Verformung und kein zusätzliches Momentum. Auf Apple-Plattformen sowie Geräten mit Touch-Eingabe erfolgt keinerlei zusätzliches Randfeedback, um natives Verhalten nicht zu verdoppeln. Auf anderen Desktop-Systemen ohne Touch leuchtet bei einem weiteren Mausradversuch an einer tatsächlichen Dokumentgrenze kurz ein stationärer Rand auf (280 ms). Das ist ausdrücklich kein Bounce. Es gibt keinen zuverlässigen plattformübergreifenden Test für natives elastisches Scrollen; diese konservative Auswahl ist eine Plattformregel, kein behaupteter Fähigkeitstest.

Der Wheel-Listener ist passiv. Eingabefelder, Textauswahl, Zoomgesten und verschachtelte Scrollbereiche bleiben ausgenommen. Es wird kein `preventDefault` verwendet und kein Touch-Ereignis abgefangen. Ein Randlicht ist ohne scrollbaren Inhalt inaktiv.

## Geprüfte Markenfarben

Prüfdatum: 29.12.2026. Die folgenden Werte wurden als technische Werte in offiziellen Webauftritten gelesen. Sie sind **keine Behauptung einer verbindlichen Corporate-Design-Farbdefinition**. Es wurden keine Pixelwerte aus Bildern geschätzt.

| Textnamen | Geprüfte Quelle | Beobachtete technische Werte | Umsetzung |
|---|---|---|---|
| BILLA, BILLA PLUS | [billa.at](https://www.billa.at/) und [BILLA PLUS](https://www.billa.at/unsere-maerkte/billa-plus) | Root-Variablen `--ws-color-accent: #BC0B1C`, `--ws-color-primary: #FFD300` | Roter Text auf gelber Fläche |
| SPAR, EUROSPAR, INTERSPAR | [SPAR Österreich Jahresbericht](https://www.spar.at/content/dam/spardam/at/spar-website/unternehmen/downloads/spar-jahresbericht-2024.pdf), [SPAR-Presskit](https://spar-international.com/pressroom/presskit/), [offizielles SVG](https://spar-international.com/wp-content/themes/spar_international/img/spar-logo.svg) | Österreichischer Auftritt: Rot/Weiß/Grün; SVG-Füllungen `#E4002B`, `#007A33`, `#FFFFFF` | Roter Text auf Weiß, grüner Akzent für alle drei Formate |
| HOFER | [hofer.at](https://www.hofer.at/), Stylesheets `entry.CTbGzCdd.css` und `default.Da6k-sbX.css` | Primäre UI-Farbe `#0D3A93`, Akzent `#FFC800` | Blauer Text auf Weiß, kleiner gelber Akzent |
| LIDL | [lidl.at](https://www.lidl.at/), `entry.Ck6wXtQz.css` | ODS-Farben `#0050AA`, `#FFF000`, `#E60A14` | Blauer Text auf Gelb, roter Akzent |
| PENNY | [penny.at](https://www.penny.at/) | `--ws-color-primary: #CD1414`, `--color-brand-bg-accent: rgb(255, 212, 0)` | Weißer Text auf Rot, kleiner gelber Akzent |

Der direkte Abruf von SPAR/INTERSPAR war teilweise geschützt. Es wurde keine Sperre umgangen. Die österreichischen Markenfamilien wurden über den offiziellen Jahresbericht geprüft und die Farbangaben aus dem öffentlich erreichbaren SVG des offiziellen internationalen SPAR-Auftritts gelesen. Das Presskit beschränkt Bildnutzung auf Pressekontexte bzw. verlangt für andere Zwecke Kontaktaufnahme; eine Freigabe zur Verwendung echter Logos in dieser App wurde nicht festgestellt. Deshalb bleiben alle Markt-Darstellungen reine Textnamen mit der vorhandenen App-Schrift.

## Durchgeführte Prüfungen

- `npm test`: 29 Tests bestanden, davon sechs gezielte neue Tests für Navigation und Scrollgrenzen.
- `npm run build` und `git diff --check`: bestanden.
- Chrome auf macOS, isolierte Browserkontexte: alle vier Ansichten bei 320, 390, 768 und 1440 px, lange Namen, Menge 999, vorhandene/andere/leere/neue Listen, alle Hauptbuttons, Markenlink und Listenwechsel. Kein horizontales Überlaufen oder JavaScript-Fehler im geprüften Ablauf.
- Navigation vorwärts, rückwärts, direkt übersprungen und schnelle mehrfach geänderte Ziele: letzte Auswahl bleibt maßgeblich; ungesendete Eingabe bleibt erhalten. Fokuswechsel nur bei tatsächlichem Ansichtswechsel.
- Übergangs-Zwischenbilder und tatsächliche CSS-Interpolation auf 390/1440 px: Linie fährt vor und zurück; nur die Arbeitsfläche hat die 380-ms-Browserbilder, die Navigation behält ihre Position.
- Sechs Partikel je Abhaken, anschließende Entfernung; kein Effekt bei Undo, Neuladen oder Mengenänderung. Reduzierte Bewegung deaktiviert Zoom, Partikel, Randeffekt und Linienübergang. Fallback ohne View Transitions ebenfalls geprüft.
- Acht tatsächlich gerenderte Marken-Schriftzüge: kleinste Textkontraste BILLA/BILLA PLUS 4,55:1, SPAR-Formate 4,85:1, HOFER 10,28:1, LIDL 6,49:1, PENNY 5,67:1. Eigene deckende Flächen schützen den Kontrast auch auf ausgewählten Marktkarten.
- Randfeedback in Chrome mit simulierten Windows-/Apple-/Touch-Merkmalen: stationäres Licht nur an tatsächlichen Scrollgrenzen; kein Blockieren von Wheel-Ereignissen und keine Reaktion in Eingaben, verschachtelten Scrollbereichen oder bei Zoom.

Nicht geprüft: Safari, Firefox, echte Smartphones, echte Windows-/Android-Geräte und das tatsächliche native elastische Scrollen im Betriebssystem. Die Plattform-Simulation bestätigt die Auswahlregeln und Ereignisbehandlung, nicht das reale native Bounce-Verhalten. Es wurde nichts veröffentlicht oder deployt.
