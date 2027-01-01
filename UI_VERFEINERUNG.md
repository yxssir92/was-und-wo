# UI-Verfeinerung – Arbeitsfolge

Originalgestaltung beibehalten; keine neuen Funktionen, Datenquellen, Preisregeln oder Speicherformate. Auftrag: Instagram-Tipps prüfen, anschließend die vier vorgeschlagenen UI-Verbesserungen einzeln umsetzen und veröffentlichen.

1. Linkvorschau: Open Graph, Social-Metadaten und 1200 × 630 PNG mit vorhandener Marke; keine erfundenen Preisbeispiele.
2. Grundlagen: stabile mobile Höhe, keine seitlichen Überläufe oder umgebrochenen Buttontexte, sichtbarer Fokus, lesbare kleine Schrift, ruhige gemeinsame Ausrichtung und abgestimmte neutrale Grüntöne. Bestehende gemeinsame Ansichtsübergänge und reduzierte Bewegung erhalten; Verlauf am Scrollrand weicher abstufen.
3. Preisvergleich: Preis, Bezugsmenge, Produktname, Grundpreis und Markt visuell ordnen. Vorschlag und manuelle Wahl klar unterscheiden; alle Datenhinweise erhalten.
4. Lange Namen: Namen und Hinweise dürfen umbrechen, Preise und Aktionen bleiben bedienbar; kleine Bildschirme und große Mengen prüfen.
5. Einkauf: größere Abhakflächen und deutliche Marktsummen; erledigte Produkte dezent markieren, wichtige Hinweise weiter lesbar halten. Nicht zugeordnete Produkte sichtbar lassen.
6. Feinschliff: Buttons, Eingaben, Abstände und Rückmeldungen über alle vier Ansichten abstimmen; Tests, Build, Browserprüfung, GitHub-Push und Pages-Deployment.

## Einordnung der Video-Tipps

- „Gleicher Hue“ betrifft die eigene grüne Palette, nicht fremde Marken oder Warnfarben. Kein neues Designsystem ohne vorhandene Vorlage.
- Kein künstlicher Zeitdruck: Fehler und fehlende/veraltete Preise weiterhin mit Worten erklären. Keine Countdown- oder Rabatt-Erfindungen.
- Bestehende Arbeitsfläche wird als Gruppe überblendet, Navigation bleibt stabil. Es werden nur Transform/Opacity-Effekte verwendet; 24 FPS sind keine auf allen Geräten garantierbare Eigenschaft.
- Slashed zero nur für tatsächlich angezeigten Code geeignet; Preise und normale Texte behalten ihre gut lesbaren Ziffern. Aktuell gibt es keinen Codebereich.
- Hervorhebungen erhalten Innenabstand. Keine zusätzliche Textmarker-Dekoration oder Zitate allein zur Anwendung eines Tipps.
- Keine neuen Schatten nur für einen Tipp; vorhandene dezente Flächen und Konturen beibehalten. Keine unnötigen Gradienten oder Animationen.

## Ergebnis und Prüfungen

- 1 abgeschlossen: Social-Metadaten mit absoluten Pages-URLs, Vorschau-PNG (1200 × 630, ca. 46 KB) aus vorhandenem App-Icon und Markenfarben gerendert und visuell geprüft. Keine privaten Listen oder erfundenen Preisbeispiele im Bild.
- 2 abgeschlossen: `svh` mit `vh`-Fallback; sichtbarer grüner Fokus; kräftigere Nebenbeschriftungen; dunklere, grün abgestimmte Sekundärschrift; Randverlauf mit mehreren Alpha-Stufen. Buttontexte bleiben einzeilig, lange Aktionsnamen wurden sinnvoll gekürzt, der vollständige Marktbezug bleibt bei Bedarf im zugänglichen Namen erhalten.
- 3 abgeschlossen: mobile Vergleichsüberschrift und gewählter Preis erhalten eigene Zeilen. Preis größer, Bezugsmenge direkt darunter, Markt daneben; Produktname vor Vergleichsstatus. In aufgeklappten Angeboten steht der Preis vor den ausführlichen Datenhinweisen. Der dort doppelt angezeigte Filialhinweis steht weiterhin einmal vollständig beim Markt.
- 4 abgeschlossen: flexible Spalten dürfen schrumpfen, Namen umbrechen und Marktinformationen bei Bedarf neue Zeilen belegen. Mengenangaben werden im Vergleich und Einkauf nicht doppelt vor dem Namen angezeigt; gespeicherte Eingaben bleiben unverändert.
- 5 abgeschlossen: 48-Pixel-Abhakflächen im Einkauf, deutlichere Marktsummen, dezent hinterlegte erledigte Zeilen mit durchgestrichenem Namen und weiterhin lesbaren Produkt-/Datenhinweisen. Nicht zugeordnete Produkte bleiben sichtbar.
- 6 abgeschlossen: einheitliche kurze Farb-/Konturübergänge und Eingabefokus. Große Listen über 30 Einträge wechseln ohne Zoom/Snapshot; das gilt auch beim Wechsel zu einer anderen gespeicherten Liste. Der Grenzwert ist eine konservative Vereinfachung und soll bei späteren Messungen auf echten Geräten überprüft werden.

## Grenzen der Video-Regeln

Im Chrome-Belastungstest mit 80 Einträgen und vierfacher CPU-Drosselung stockte die ursprüngliche Snapshot-Animation deutlich. Mit dem Rückfall auf sofortigen Wechsel entfällt diese Animation; die nachfolgenden gemessenen Frames lagen im Test bei ungefähr 17 ms. Das ist keine Garantie für Mindest-FPS auf beliebiger Hardware und schließt Arbeit vor dem ersten gezeichneten Frame nicht ein. Tastatur, Listeninhalt und Navigation bleiben auch ohne Animation bedienbar.

Safari, echte Smartphones, Browserleisten-/Tastaturverhalten auf echten Geräten und die Vorschau-Caches von WhatsApp/Instagram werden nicht durch die lokale Chrome-Prüfung abgedeckt.

## Durchgeführte Prüfungen

- `npm test`: 64 Vitest-Tests und 45 Import-/Skript-Tests erfolgreich, einschließlich eines neuen Tests für sofortige Navigation und das Verwerfen ausstehender Übergänge bei langen Listen.
- `npm run build`, `git diff --check` sowie Prüfung der Meta-Tags und der PNG-Abmessungen im Build erfolgreich.
- Chrome: alle vier Ansichten bei 320, 390, 768 und 1440 Pixeln; keine horizontalen Überläufe und keine umgebrochenen Buttontexte im geprüften Ablauf. Leere Listen, lange Produktnamen, alle zehn Märkte und Menge 999 geprüft.
- Bestehende Datenhinweise: fehlender Treffer, alte, abgelaufene und zukünftige Preise, fehlgeschlagene Dateien/Quellen und weiterhin gültiger letzter Preisstand in allen vier Breiten geprüft.
- Tastaturfokus auf neuer Überschrift, Tastaturbedienung von Details/Checkboxen, manuelle Marktwahl und Zurücksetzen, reduzierte Bewegung, gespeicherte Mengen/Häkchen und schnelle Navigation geprüft.
- 80 Einträge auf Smartphone-/Desktop-Breiten: kein Zoom/Snapshot, letzte Navigationswahl bleibt maßgeblich; Partikel nur beim Abhaken und anschließende Entfernung geprüft.
- Berechnete Text-/Hintergrundkontraste in allen vier Ansichten geprüft, darunter Markenflächen und erledigte Einkaufszeilen. Icon-Buttons nach 3:1, normaler Text nach 4,5:1 bzw. großer Text nach 3:1. Keine vollständige Screenreader- oder WCAG-Zertifizierung.
