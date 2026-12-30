**Aktuell: SPAR-Produktwelt und PLUS-Abholshop vom 30.12.2026:** [Getrennte Wiener Referenzfilialen, Tagespreise und Prüfungen](PRODUKTWELT_2026-12-30.md). Die älteren Flugblatt-/Shopberichte bleiben als historische Prüfstände erhalten.

**Aktueller Shopimport vom 30.12.2026:** [MPREIS, dm und BIPA direkt angebunden; täglicher Ablauf und Grenzen](DIREKTIMPORT_2026-12-30.md). Die nachfolgenden Abschnitte dokumentieren frühere Prüfstände.

**Neuer Prüfstand vom 30.12.2026:** Vier automatische Wiener Flugblatt-Teilimporte stehen in [Automatische Preise](AUTOMATISCHE_PREISE.md). Der [GitHub-Quellenabgleich](GITHUB_DATENPRUEFUNG.md) dokumentiert die zusätzlich aufgenommenen Händler und die Grenzen der Heiße-Preise-Daten. Dieser ältere Bericht bleibt als historischer Prüfstand erhalten.

# Datenstatus des Prototyps

**Aktuelle Ergänzung:** HOFER und LIDL sind jetzt mit kostenlosen, öffentlich gelisteten Teilsortimenten lokal angebunden. Siehe [neue Datenprüfung](DATENPRUEFUNG_2026-12-29.md). Die folgende Bestandsaufnahme dokumentiert den früheren Stand vor dieser Erweiterung.

Geprüft am 29.12.2026 durch direkte Abrufe und einen Testkorb mit 30 Begriffen. Keine Aussage über Filialverfügbarkeit oder vollständige Sortimente.

## Tatsächlich abgerufene Bestände

| Markt | Verwendbare Produkte | Erfasst am (UTC) | Grundlage |
|---|---:|---|---|
| billa | 11378 | 2026-12-29T16:09:13.099Z | BILLA Online-Shop (shop.billa.at) |
| penny | 291 | 2026-12-29T16:09:13.953Z | PENNY Website (penny.at) – nur online gelistetes Teilsortiment |
| spar | 32438 | 2026-09-27T12:00:00.000Z | Heisse Preise (heisse-preise.io), ursprünglich INTERSPAR Online-Shop – wird seit 27.09.2026 nicht mehr aktualisiert |

BILLA und PENNY: Abruf über die öffentlich erreichbare, aber undokumentierte Shop-Schnittstelle `/api/product-discovery/products`. Damit ist kein stabiler oder lizenzierter API-Zugang bestätigt. Die Produktkategorien und Aktionszeiträume wurden bei beiden Quellen direkt geprüft. Gewichtsartikel mit unklarer Mengenberechnung und unbekannte Einheiten werden ausgelassen. Grundpreise werden aus Packungspreis und Packungsmenge berechnet.

LIDL: vorhandener Abrufversuch antwortete mit HTTP 401; keine Schutzumgehung, keine Quelle angebunden. HOFER wurde nicht erneut auf einen eigenen Feed geprüft. BILLA PLUS, SPAR und EUROSPAR haben keine separat angebundene Quelle. INTERSPAR: historischer vorhandener Heisse-Preise-Bestand, kein neuer Abruf; der angegebene historische Stichtag ist nicht unabhängig bestätigt und wird ausdrücklich nicht als aktuelle Beobachtung verwendet. Eine letzte Preisänderung beweist nicht, wann ein Preis zuletzt überprüft wurde.

## Testkorb: automatisch zugeordnete Produkte

Dies sind **Suchergebnisse, keine manuell bestätigten Gleichheiten**. Auch diese Liste kann falsche oder unvollständige Treffer enthalten. Aktuell gültige Treffer: BILLA 27/30, PENNY 11/30. Ein Treffer außerhalb seines Zeitraums wird angezeigt, aber nicht vorgeschlagen.

| Begriff | BILLA | PENNY |
|---|---|---|
| Milch | Clever Haltbarmilch 0.5% | Bergbauern-Vollmilch |
| Butter | Clever Österreichische Teebutter | Rama mit Butter ungesalzen (außerhalb Aktionszeitraum) |
| Bananen | Kein Treffer | Kein Treffer |
| Eier | Clever Eier aus Bodenhaltung M | 15 frische Eier aus Bodenhaltung (außerhalb Aktionszeitraum) |
| Brot | Clever Mischbrot 45% | Landbrot nach Tiroler Art (außerhalb Aktionszeitraum) |
| Toast | Clever Weizentoast | Butter Toast |
| Reis | Clever Langkornreis | Kein Treffer |
| Nudeln | Clever Fusilli | Kein Treffer |
| Mehl | Clever Weizenmehl Glatt | Kein Treffer |
| Zucker | Clever Feinkristallzucker | Kein Treffer |
| Salz | Clever Kristallsalz | Kein Treffer |
| Haferflocken | Clever Haferflocken Zart | Kein Treffer |
| Joghurt | Clever Joghurt Natur 0.1% | Froop Joghurt |
| Käse | Clever Frischkäse Natur | Cremiger Weichkäse |
| Gouda | Clever Gouda Scheiben | Gouda* |
| Mozzarella | Clever Mozzarella | Kein Treffer |
| Äpfel | Wunderlinge Äpfel | Äpfel |
| Tomaten | Clever Tomaten | Rispentomaten |
| Kartoffeln | Wunderlinge Erdäpfel | Kein Treffer |
| Zwiebeln | Clever Zwiebel Gelb | Zwiebeln gelb (außerhalb Aktionszeitraum) |
| Karotten | Wunderlinge Karotten | Karotten* |
| Gurke | Feldgurken | Gurke |
| Paprika | Clever Paprika Tricolore/Bicolore | Kein Treffer |
| Hühnerbrust | Kein Treffer | Kein Treffer |
| Rindfleisch | Kein Treffer | Kein Treffer |
| Mineralwasser | Clever Mineralwasser Still | Mineralwasser spritzig |
| Kaffee | Clever Röstkaffee gemahlen | Kaffee* |
| Tee | J. Hornig Grüntee Jasmin Mit Blüten | Kein Treffer |
| Olivenöl | Clever Raffiniertes Olivenöl | Kein Treffer |
| Schokolade | Clever Alpenvollmilch Schokolade | Kein Treffer |

## Bekannte Grenzen

- Für gängige Einkaufsbegriffe gibt es feste Kategorie-Regeln; neue oder zusammengesetzte Begriffe können weiterhin falsche Treffer liefern. Die historischen INTERSPAR-Daten haben keine Kategorien und werden bei diesen Begriffen konservativ ausgelassen.
- Keine verlässlichen EANs im aktuellen Import. Verschiedene Marken oder Packungsgrößen werden niemals als bestätigte identische Produkte ausgegeben.
- PENNY liefert nur ein wechselndes, aktionsgeprägtes Teilsortiment. Fehlender Preis bedeutet nicht fehlende Ware.
- Unterschiedliche Packungsgrößen: Vorschlag nach Grundpreis, Summe nach Packungspreis und Anzahl. Keine Optimierung auf dieselbe gewünschte Gesamtmenge.
- Aktionen gelten nach Wiener Kalendertag. Keine Garantie für kurzfristige Änderungen zwischen Import und Einkauf.
- Kundenkarten- und Mehrkaufpreise sind Hinweise, keine bedingungslos angesetzten Vergleichspreise. Pfand ist nicht vereinheitlicht.
- Wiederverwendungsrechte der Daten sind ungeklärt; keine Rechtsprüfung oder Bestätigung für einen kommerziellen Start.
