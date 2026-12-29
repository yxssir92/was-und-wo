# Datenstatus des Prototyps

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

Dies sind **Suchergebnisse, keine manuell bestätigten Gleichheiten**. Auch diese Liste kann falsche oder unvollständige Treffer enthalten. Aktuell gültige Treffer: BILLA 26/30, PENNY 11/30. Ein Treffer außerhalb seines Zeitraums wird angezeigt, aber nicht vorgeschlagen.

| Begriff | BILLA | PENNY |
|---|---|---|
| Milch | Schärdinger Bergbauern Milch | Bergbauern-Vollmilch |
| Butter | BILLA Irische Butter | Rama mit Butter ungesalzen (außerhalb Aktionszeitraum) |
| Bananen | Kein Treffer | Kein Treffer |
| Eier | Clever Eier aus Bodenhaltung M | 15 frische Eier aus Bodenhaltung (außerhalb Aktionszeitraum) |
| Brot | BILLA Pita Brot | Steinofenbrot od. Vital+Fit Brot (außerhalb Aktionszeitraum) |
| Toast | Clever Vollkorn Toast | Butter Toast |
| Reis | Clever Jasmin Reis | Kein Treffer |
| Nudeln | Clever Fusilli | Kein Treffer |
| Mehl | Clever Mehl Griffig | Kein Treffer |
| Zucker | Wiener Zucker Würfelzucker | Kein Treffer |
| Salz | Pink Yeti Himalaya-Salz Fein | Kein Treffer |
| Haferflocken | Clever Haferflocken Zart | Kein Treffer |
| Joghurt | Clever Joghurt Natur 0.1% | Froop Joghurt |
| Käse | Clever Cheddar Käse gerieben | Cremiger Weichkäse |
| Gouda | Clever Gouda Scheiben | Gouda* |
| Mozzarella | Clever Mozzarella | Kein Treffer |
| Äpfel | Wunderlinge Äpfel | Äpfel |
| Tomaten | Clever Tomaten | Rispentomaten |
| Kartoffeln | Kein Treffer | Kein Treffer |
| Zwiebeln | Clever Zwiebel Gelb | Zwiebeln gelb (außerhalb Aktionszeitraum) |
| Karotten | Wunderlinge Karotten | Karotten* |
| Gurke | BILLA Bio Gurken | Gurke |
| Paprika | Clever Paprika Tricolore/Bicolore | Kein Treffer |
| Hühnerbrust | Kein Treffer | Kein Treffer |
| Rindfleisch | Kein Treffer | Kein Treffer |
| Mineralwasser | Clever Mineralwasser Still | Mineralwasser spritzig |
| Kaffee | Ja! Natürlich Kaffee Crema Ganze Bohne | Kaffee* |
| Tee | English Tea Shop Grüner Tee lose | Kein Treffer |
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
