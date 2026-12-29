# „Was und Wo“ – Konzept & Machbarkeit (Entwurf v0.1)

Stand der Recherche: **29.12.2026**. Alle Aussagen zu Datenquellen beziehen sich auf diesen Tag und wurden – wo als „geprüft“ markiert – durch direkten Abruf der jeweiligen Website bzw. Schnittstelle verifiziert. Noch nichts davon ist programmiert.

---

## 1. Idee und Nutzen in Kürze

**Idee:** Eine Webapp (später iOS/Android), mit der Menschen in Österreich ihre Einkaufsliste auf die Supermärkte aufteilen, in denen sie heute ohnehin einkaufen wollen – jeweils dorthin, wo ein Produkt am günstigsten ist.

**Nutzen:**
- Man spart Geld, ohne selbst Preise in mehreren Prospekten/Apps vergleichen zu müssen.
- Der Vergleich beschränkt sich auf die **tatsächlich gewählten Märkte** – keine Empfehlung „fahr noch zu Lidl“, wenn man nur zu Billa und Spar will.
- **Ehrlichkeit als Kernprinzip:** Die App zeigt immer, ob wirklich *dasselbe* Produkt in *derselben* Packungsgröße verglichen wird, und wie aktuell ein Preis ist. Fehlende oder alte Preise sind sichtbar, nicht versteckt.

---

## 2. Ausdrückliche Annahmen

| # | Annahme | Warum relevant |
|---|---|---|
| A1 | Zielgruppe: Privatpersonen in Österreich, die regelmäßig bei **2–3 Ketten** einkaufen. | Bestimmt UI (kurze Marktauswahl) und Datenumfang. |
| A2 | Die App ist ein **Entscheidungshelfer**, kein Garant für den Kassenpreis. | Preise können je Filiale/Zeitpunkt abweichen (siehe Kap. 7). |
| A3 | „Markt“ meint im MVP eine **Kette bzw. ein Marktformat** (z. B. Billa, Billa Plus, Spar, Eurospar, Interspar), nicht eine konkrete Filiale. | Filialgenaue Preise sind nach heutigem Rechercheergebnis nicht verfügbar. |
| A4 | Online-Shop-Preise werden als Näherung für Filialpreise verwendet – **gekennzeichnet**. | Die meisten zugänglichen Daten stammen aus Online-Shops. |
| A5 | Produkte werden zunächst als **konkrete Artikel** (Marke + Packungsgröße) auf die Liste gesetzt; Oberbegriffe wie „Milch“ werden nur über eine bewusste Auswahl aufgelöst. | Nötig, damit „identisch“ überhaupt prüfbar ist. |
| A6 | Keine Optimierung von Wegen, Fahrzeiten oder Mindestbeträgen – nur Preis pro Produkt. | Entspricht deinem beschriebenen Ablauf; alles andere wäre eine Erweiterung. |

---

## 3. Nutzerablauf und Ansichten

```mermaid
flowchart LR
    A["1. Märkte wählen"] --> B["2. Einkaufsliste"]
    B --> C["3. Preisvergleich"]
    C --> D["4. Aufgeteilte Liste"]
    B -. "Liste speichern / laden" .-> B
```

| Ansicht | Zweck | Wesentliche Inhalte |
|---|---|---|
| **V1 – Märkte wählen** | Auswahl für heute | Liste der Ketten/Formate als Checkboxen; Hinweis, für welche Märkte Daten vorhanden sind und wie aktuell sie sind (z. B. „Penny: keine Preisdaten“). Auswahl wird gemerkt. |
| **V2 – Einkaufsliste** | Liste erstellen oder gespeicherte öffnen | Produktsuche mit Treffern (Name, Marke, Menge, Bild falls erlaubt); Menge/Stückzahl je Position; Liste benennen, speichern, später weiterbearbeiten. |
| **V3 – Preisvergleich** | Transparenz pro Produkt | Tabelle *Produkt × gewählte Märkte*: Packungspreis, Grundpreis (€/kg, €/l), **Vergleichsstatus** (identisch / andere Packung / Alternative), **Preisstand** (Datum, Quelle, Online vs. Filiale), Aktions-/Bedingungshinweise. Pro Zeile ein Vorschlag, den man überstimmen kann. |
| **V4 – Aufgeteilte Liste** | Einkauf erledigen | Je Markt ein Block mit seinen Produkten und Zwischensumme; eigener Block **„Nicht zuordenbar“** (kein Preis bei den gewählten Märkten); Abhaken während des Einkaufs; Gesamtsumme mit Hinweis auf Datenstand. |

Ergänzend nötig, aber keine eigene Funktion: eine kurze **Info-Seite** zu Datenquellen und Grenzen der Preisangaben.

---

## 4. Erste funktionierende Version (MVP) – Abgrenzung

**Enthalten (notwendig für den Ablauf):**
1. Marktauswahl aus den Ketten/Formaten, für die belastbare Daten vorliegen.
2. Produktsuche im Datenbestand und Einkaufsliste mit Mengen.
3. Speichern/Laden mehrerer Listen (siehe offene Frage zu Konto vs. Gerät).
4. Preisvergleich mit Vergleichsstatus, Grundpreis und Preisstand.
5. Vorschlag „günstigster gewählter Markt“ je Produkt, manuell änderbar.
6. Aufgeteilte Liste je Markt inkl. „Nicht zuordenbar“ und Abhaken.
7. Datenpipeline: regelmäßiger Import, Produktabgleich, Speicherung mit Zeitstempel und Quelle.

**Bewusst nicht enthalten:** Preisalarme, Preisverläufe/Charts, Prospekte, Rezepte, Routenplanung, Filialfinder, Kassenbon-Scan, Teilen von Listen, Gamification, Werbung/Affiliate. (Nur genannt, damit klar ist, was *nicht* gebaut wird.)

---

## 5. Woher kommen Produkt- und Preisdaten?

> [!IMPORTANT]
> Die Datenfrage entscheidet über die Machbarkeit. Es gibt nach meiner Recherche **keine offizielle, öffentliche Schnittstelle** der Ketten Billa, Hofer, Lidl, Penny oder Spar für Produktpreise – und **keine gesetzliche Pflicht** der Ketten, Preise in eine öffentliche Datenbank zu melden (anders als bei Treibstoff). Letzteres stammt aus einer Websuche und sollte juristisch bestätigt werden.

### 5.1 Geprüfte Quellen (am 29.12.2026 direkt abgerufen)

| Quelle | Was ich geprüft habe | Eignung |
|---|---|---|
| **Preisrunter API** (preisrunter.at/api) | API-Seite existiert mit veröffentlichten Paketen: *Starter* 10.000 Credits für 49 €/Monat, *Business* 100.000 Credits für 349 €/Monat, *Enterprise* auf Anfrage; kostenloses *Research*-Paket nur nicht-kommerziell. 1 Credit pro Produktpreis, Produktsuche 1 Credit je 10 Treffer. Kommerzielle Einbindung in eigene Produkte laut Bedingungen erlaubt; **keine Weitergabe der Rohdaten, kein Spiegeln/Bulk-Download**; Caching erlaubt. Website listet Billa, Spar, Hofer, Lidl, Penny u. a. | **Aussichtsreichste Option für den Start.** *Nicht* geprüft: tatsächliche Datenqualität, Abdeckung je Kette/Format, Aktualität, ob EAN, Filial- oder Regionsbezug geliefert werden. Erfordert Account mit SMS-Verifizierung. Hinweis: Preisrunter ist zugleich ein Anbieter mit eigenen Einkaufslisten. |
| **Heisse Preise** (heisse-preise.io, Open Source, MIT-Lizenz für den Code) | Rohdaten-Datei `latest-canonical.json` öffentlich abrufbar (~218 MB, zuletzt geändert 28.12.2026). Die Website meldet: **nicht mehr aktualisiert** werden u. a. Lidl (seit 27.3.2025), Penny (14.10.2025), Hofer (10.11.2025), dm, Bipa, MPreis, Unimarkt. Billa und Spar stehen nicht auf dieser Liste. Der Quellcode zeigt die Herkunft: Billa aus `shop.billa.at`, Spar aus dem **Interspar**-Onlineshop, Hofer früher über den Lieferdienst **roksh.at**. | Für Produktiv-Nutzung **ungeeignet** (Lücken, Datenlizenz ungeklärt). Sehr wertvoll als **Beleg**: Scraping-Quellen brechen regelmäßig weg, und Preise stammen teils aus Drittquellen (roksh), die vom Filialpreis abweichen können. |
| **Statistik Austria – Preisradar** | Zeigt Preisbänder (Quartile) und Indizes für Produkte/Produktgruppen, CSV-Download vorhanden. | **Ungeeignet** für den Vergleich, da nicht nach Kette oder Einzelartikel aufgeschlüsselt. |
| **Open Food Facts** (API) | API antwortet; ca. 24.000 Produkte mit Länder-Tag Österreich. Liefert EAN, Name, Marke, Menge – **keine Preise**. | Als **Ergänzung** für Produktstammdaten (EAN, Menge) denkbar. Lizenz (ODbL) verlangt Namensnennung und Share-Alike für die Datenbank – prüfen. |
| **Open Prices** (Open Food Facts, Crowdsourcing) | API antwortet; nur ca. **120 erfasste Standorte in Österreich**. | Für den Start zu dünn. |
| **Online-Shops der Ketten** | `shop.billa.at` und `penny.at` erreichbar; `spar.at` und `hofer.at` blockierten den automatisierten Abruf (HTTP 403). Robots.txt von spar.at verbietet allgemeine Crawler nicht. | Eigenes Scraping ist **technisch teilweise möglich, rechtlich und betrieblich riskant** (siehe 5.2). Undokumentierte Schnittstellen habe ich bewusst nicht aufgerufen. |

### 5.2 Noch zu prüfende Möglichkeiten

| Möglichkeit | Was zu klären ist |
|---|---|
| **Direkte Datenkooperation mit den Ketten** (REWE/Billa/Penny, Spar, Hofer, Lidl) | Ob sie Produkt-/Preisfeeds an Dritte geben. Realistisch eher schwierig, aber die einzige Quelle mit klarer Rechtslage und ggf. Filialbezug. |
| **Eigenes Scraping der Online-Shops** | AGB der Shops, EU-Datenbankrecht (in Österreich §§ 76c ff. UrhG), Bot-Schutz, Wartungsaufwand. Fachanwaltliche Prüfung nötig. Für Hofer und Lidl fehlt ohnehin ein vollständiger eigener Lebensmittel-Onlineshop mit allen Preisen (zu verifizieren). |
| **Kommerzielle Scraping-Dienste** (z. B. Apify-„Actors“ für Billa) | Per Websuche gefunden, nicht geprüft. Verlagert nur die Technik, nicht das rechtliche Risiko. |
| **Weitere Vergleichsanbieter** (z. B. pricy.at) | Pricy vergleicht laut eigener Website acht Märkte und ganze Einkaufslisten; eine öffentliche Datenschnittstelle habe ich nicht gefunden. Anfrage möglich. |
| **Prospekt-/Aktionsdienste** (z. B. Marktguru, Aktionsfinder) | Nicht geprüft. Liefern vermutlich nur Aktionen, keine Normalpreise. |
| **Crowdsourcing durch Nutzer** (Preis melden, Bon fotografieren) | Wäre eine zusätzliche Funktion – nur auf deinen Wunsch. Löst Filialbezug, braucht aber viele Nutzer. |

### 5.3 Empfehlung zur Datenstrategie

1. **Daten-Spike vor jeder UI-Arbeit:** Mit dem Preisrunter-Starter-Paket (oder vorab einer Anfrage) einen Testkorb aus ca. 40 typischen Produkten abfragen und messen: Abdeckung je Kette/Format, Aktualität, Vorhandensein von EAN/Menge/Grundpreis, Unterscheidung Billa vs. Billa Plus und der Spar-Formate.
2. **Quellen-unabhängige Architektur:** Jede Quelle wird über einen eigenen Adapter angebunden und in ein internes Datenmodell übersetzt. So kann man Quellen tauschen, ohne die App umzubauen.
3. **Eigenes Scraping nur nach rechtlicher Prüfung.**

---

## 6. „Identisches Produkt?“ – Vergleichslogik

Das ist der fachlich heikelste Teil. Vorschlag für drei klar gekennzeichnete Stufen:

| Status | Bedeutung | Darstellung | Zählt für Vorschlag? |
|---|---|---|---|
| ✅ **Identisch** | Gleiche EAN, oder gleiche Marke + Sorte + Packungsgröße (manuell/regelbasiert bestätigt) | normal | Ja |
| ⚖️ **Gleiches Produkt, andere Packung** | z. B. 500 g vs. 1 kg derselben Marke | Grundpreis hervorgehoben, Hinweis | Ja, über Grundpreis – sichtbar markiert (siehe Frage F4) |
| 🔄 **Alternative** | Anderes Produkt derselben Kategorie, v. a. Eigenmarken (Clever, S-Budget, Milsani …) | deutlich gekennzeichnet, nie automatisch | Nur wenn der Nutzer es ausdrücklich erlaubt |

**Wichtige Konsequenz:** Bei Hofer und Lidl besteht das Sortiment überwiegend aus Eigenmarken. Ein *identischer* Vergleich mit Diskontern wird daher **seltener möglich** sein, als man intuitiv erwartet. Die App muss das offen zeigen, statt Eigenmarken stillschweigend gleichzusetzen.

**Technisch:** Abgleich primär über EAN (falls die Quelle sie liefert), sonst über normalisierte Marke + Name + Menge mit Ähnlichkeitsbewertung; unsichere Treffer werden nie als „identisch“ ausgegeben. Ein kleines internes Prüfwerkzeug zum Bestätigen von Zuordnungen ist für die Datenqualität vermutlich nötig (kein Nutzer-Feature).

---

## 7. Zeit, Filiale, Aktionen – Umgang mit Unsicherheit

Jeder gespeicherte Preis ist eine **Beobachtung**, kein fester Wert:

| Feld | Beispiel |
|---|---|
| Kette / Format | Billa Plus |
| Preis & Grundpreis | 2,49 € · 4,98 €/kg |
| Erfasst am | 28.12.2026, 05:07 |
| Quelle & Kanal | Preisrunter · Online-Shop |
| Region / Filiale | unbekannt (oder Bundesland, falls geliefert) |
| Preisart | Normalpreis / Aktion / Aktion mit Bedingung |
| Gültigkeit | Aktion bis 3.1.2027 |
| Bedingung | z. B. nur mit Kundenkarte/App (jö, Lidl Plus), „ab 2 Stück“, Pfand exkl./inkl. |

**Sichtbare Status in der App (Vorschlag, Schwellen anpassbar):**

| Status | Regel | Darstellung |
|---|---|---|
| Aktuell | ≤ 48 h alt | normal |
| Älter | 2–7 Tage | Hinweis „Stand: …“ |
| Veraltet | > 7 Tage oder Aktion abgelaufen | ausgegraut, **nicht** für Vorschlag verwendet (oder nur mit Warnung) |
| Fehlend | kein Preis bei diesem Markt | „kein Preis“ – nie als 0 € oder „nicht verfügbar“ interpretiert |
| Bedingt | Preis nur mit Karte/Mehrkauf | Symbol + Erklärung; Normalpreis daneben |

Zusätzlich: Einheitliche Behandlung des Einwegpfands (seit 2025 in Österreich) – entweder überall inkl. oder überall exkl., klar beschriftet.

**Aufteilungsregel im MVP:** Pro Produkt der niedrigste *gültige* Preis unter den gewählten Märkten. Gleichstand → Hinweis, Nutzer entscheidet. Kein gültiger Preis → Block „Nicht zuordenbar“.

---

## 8. Technische Grundlage

```mermaid
flowchart TB
    subgraph Daten["Datenpipeline (Server)"]
        Q1["Adapter: Preisrunter API"] --> N["Normalisierung & Produktabgleich"]
        Q2["weitere Adapter (später)"] --> N
        N --> DB[("PostgreSQL: Produkte, Preisbeobachtungen, Listen")]
    end
    DB --> API["API (TypeScript)"]
    API --> Shared["Gemeinsames TS-Paket: Datenmodell, Vergleichs- & Aufteilungslogik, API-Client"]
    Shared --> Web["Webapp"]
    Shared --> Mobile["iOS / Android (später)"]
```

**Vorschlag:** Durchgehend **TypeScript** in einem Monorepo.

| Baustein | Vorschlag | Später für iOS/Android wiederverwendbar? |
|---|---|---|
| Datenbank | PostgreSQL (selbst oder gehostet, z. B. Supabase) | ✅ vollständig |
| Import-Jobs | Node/TypeScript-Worker, zeitgesteuert | ✅ vollständig |
| API | TypeScript (z. B. Hono oder Next.js-Route-Handlers) | ✅ vollständig |
| Domänenlogik | Eigenes Paket: Datenmodell, Vergleichsstatus, Aktualitätsregeln, Aufteilung, Validierung (z. B. Zod) | ✅ vollständig |
| Oberfläche | **Option A:** Expo (React Native + Web) – eine Codebasis für Web, iOS, Android | ✅ weitgehend (UI inklusive) |
| | **Option B:** Next.js (React) für Web, später Expo für Mobile | ⚠️ Logik ja, UI-Komponenten müssen neu gebaut werden |

**Meine Einschätzung:** Die Oberfläche besteht im Kern aus Listen, Checkboxen und Tabellen – das spricht für **Option A**, wenn die Mobile-Apps absehbar kommen sollen. Option B liefert die ausgereiftere Web-Erfahrung (Suchmaschinen, Browser-Features), kostet aber später mehr Aufwand. Die Entscheidung hängt von Frage F7 ab.

---

## 9. Risiken

| Risiko | Bewertung | Gegenmaßnahme |
|---|---|---|
| Datenzugang bricht weg / wird teurer | **hoch** (Heisse Preise belegt es) | Adapter-Architektur, Vertrag mit Datenanbieter, frühzeitige Gespräche mit Ketten |
| Rechtliche Angreifbarkeit (AGB, Datenbankrecht, Marken/Bilder) | **hoch** bei eigenem Scraping | Lizenzierte Quelle, Rechtsberatung vor Launch, keine Produktbilder ohne Erlaubnis |
| Online-Preis ≠ Filialpreis | mittel | Kennzeichnung „Online-Preis“, Info-Seite |
| Wenige identische Produkte zwischen Ketten | mittel | Transparente Status, Alternativen nur mit Zustimmung |
| Billa vs. Billa Plus, Spar-Formate nicht getrennt in den Daten | unklar | Im Daten-Spike klären; ggf. Formate zusammenfassen und kennzeichnen |
| Bestehende Anbieter mit ähnlicher Funktion (Preisrunter, Pricy) | relevant für Positionierung | Frage F9 |
| Laufende Datenkosten (z. B. ab 49 €/Monat) | mittel | Caching (erlaubt), Abfragen nur für Produkte auf Listen |

---

## 10. Offene Fragen vor der Umsetzung

**Daten & Recht**
- **F1** – Bist du bereit, für Daten zu zahlen (z. B. Preisrunter ab 49 €/Monat), oder soll zuerst ein kostenloser, nicht-kommerzieller Prototyp entstehen?
- **F2** – Ist eine kommerzielle Nutzung geplant (Werbung, Abo, Firma)? Das bestimmt Lizenzen und Rechtsprüfung.
- **F3** – Kommt eigenes Scraping für dich grundsätzlich in Frage, oder nur lizenzierte Quellen?

**Vergleich**
- **F4** – Soll „gleiches Produkt, andere Packungsgröße“ in den Vorschlag einfließen (über den Grundpreis), oder nur exakt identische Artikel?
- **F5** – Sollen Nutzer Oberbegriffe („Milch 1 l, egal welche“) auf die Liste setzen können, mit Eigenmarken als markierte Alternativen? Das ändert den Vergleich grundlegend.
- **F6** – Wie mit Kundenkarten-/App-Preisen umgehen: ignorieren, anzeigen, oder pro Nutzer einstellbar („ich habe jö“)?

**Produkt & Technik**
- **F7** – Wie bald sollen iOS/Android folgen? (entscheidet Option A vs. B)
- **F8** – Gespeicherte Listen nur auf dem Gerät (ohne Konto) oder geräteübergreifend mit Login?
- **F9** – Was soll „Was und Wo“ von Preisrunter und Pricy unterscheiden, die bereits Einkaufslisten-Vergleiche anbieten? (Keine Erweiterung gemeint – nur damit wir den Fokus bewusst setzen.)
- **F10** – Welche Märkte sind für dich Pflicht im MVP? Reichen z. B. Billa + Spar + eine Diskont-Kette, falls die Daten nicht überall vorliegen?

---

## 11. Vorgeschlagene nächste Schritte

1. Deine Antworten auf F1–F10.
2. **Daten-Spike** (ca. 1–2 Tage): Testkorb über die gewählte Quelle abfragen, Ergebnis-Bericht zu Abdeckung, Aktualität und Identifizierbarkeit.
3. Danach: Datenmodell und Wireframes der vier Ansichten, dann Umsetzung des MVP.
