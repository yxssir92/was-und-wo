import { useEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { createViewNavigation, particleFeedback, setupScrollFeedback, type View } from "./ui/motion";
import { compareItem, priceValid, splitList, STATUS_LABEL, type Offer } from "./lib/compare";
import { loadStore } from "./lib/data";
import { euro, quantityLabel, unitPriceLabel, purchaseQuantityLabel } from "./lib/format";
import { formatDateTime, freshness, FRESHNESS_LABEL } from "./lib/freshness";
import { MARKETS } from "./lib/markets";
import { emptyList, loadState, newId, saveState } from "./lib/storage";
import type { ListItem, Market, StoreData } from "./lib/types";

const steps: { id: View; label: string; short: string; symbol: string }[] = [
  { id: "markets", label: "Märkte auswählen", short: "Märkte", symbol: "01" },
  { id: "list", label: "Einkaufsliste", short: "Liste", symbol: "02" },
  { id: "compare", label: "Preise vergleichen", short: "Vergleich", symbol: "03" },
  { id: "split", label: "Dein Einkauf", short: "Einkauf", symbol: "04" },
];
const titles = {
  markets: ["Wo kaufst du heute ein?", "Wähle die Märkte, die auf deinem Weg liegen."],
  list: ["Was darf’s heute sein?", "Schreib auf, was du brauchst. Wir schauen nach den Preisen."],
  compare: ["Ein guter Preis. Eine klare Wahl.", "Alle gewählten Märkte im Vergleich. Du entscheidest, wo du kaufst."],
  split: ["Alles auf deiner Liste. Gut verteilt.", "Dein Einkauf, sortiert nach Markt. Einfach mitnehmen und abhaken."],
};

function MarketName({ market }: { market: Market }) {
  return <span className="market-name" data-market={market.id}>{market.name}</span>;
}
function OfferDetails({ offer }: { offer: Offer }) {
  return <div className="offer-details">
    <span>{STATUS_LABEL[offer.status]} · {quantityLabel(offer.product)}</span>
    <span>{FRESHNESS_LABEL[offer.freshness]} · {formatDateTime(offer.fetchedAt)}</span>
    {offer.market.note && <span>{offer.market.note}</span>}
    {offer.product.validFrom && <span>Gültig ab {offer.product.validFrom.split("-").reverse().join(".")}</span>}
    {offer.product.validUntil && <span>{offer.market.dataKey?.endsWith("catalog") ? "Für den Vergleich geprüft bis" : "Gültig bis"} {offer.product.validUntil.split("-").reverse().join(".")}</span>}
    {offer.product.condition && <span className="condition">Weiteres Angebot: {offer.product.condition}. Im Vergleich steht der {offer.product.soldByWeight ? "Kilopreis" : "Einzelpreis"}.</span>}
    {offer.product.cardHint && <span className="condition">{offer.product.cardHint}</span>}
    {offer.product.url && <a href={offer.product.url} target="_blank" rel="noreferrer">Beim Anbieter ansehen ↗</a>}
  </div>;
}

export default function App() {
  const [state, setState] = useState(loadState);
  const [view, setView] = useState<View>(() => state.selectedMarkets.length ? "list" : "markets");
  const navigation = useRef<ReturnType<typeof createViewNavigation> | null>(null);
  if (!navigation.current) navigation.current = createViewNavigation(view, (next) => {
    flushSync(() => setView(next));
    window.scrollTo({ top: 0 });
    document.querySelector<HTMLElement>(".page-heading h1")?.focus({ preventScroll: true });
  });
  const [data, setData] = useState(new Map<string, StoreData>());
  const [loading, setLoading] = useState(true);
  const [term, setTerm] = useState("");
  const productInput = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState("");
  const [storageError, setStorageError] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const list = state.lists.find((l) => l.id === state.activeListId) ?? state.lists[0];
  const selected = useMemo(() => MARKETS.filter((m) => state.selectedMarkets.includes(m.id)), [state.selectedMarkets]);
  const comparisons = useMemo(() => list.items.map((item) => compareItem(item, selected, data, now)), [list.items, selected, data, now]);
  const split = useMemo(() => splitList(comparisons, selected), [comparisons, selected]);
  const checked = list.items.filter((item) => item.checked).length;

  useEffect(() => {
    let live = true;
    const keys = [...new Set(MARKETS.flatMap((m) => m.dataKey ? [m.dataKey] : []))];
    Promise.all(keys.map(async (key) => [key, await loadStore(key)] as const)).then((results) => {
      if (!live) return;
      setData(new Map(results.filter((entry): entry is readonly [string, StoreData] => entry[1] !== null)));
      setLoading(false);
    });
    const timer = window.setInterval(() => setNow(new Date()), 60000);
    return () => { live = false; window.clearInterval(timer); };
  }, []);
  useEffect(() => { setStorageError(!saveState(state)); }, [state]);

  useEffect(() => {
    const cleanupEdge = setupScrollFeedback();
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stopMotion = () => {
      if (!preference.matches) return;
      navigation.current?.stopMotion();
      document.querySelectorAll(".check-burst").forEach((burst) => burst.remove());
      document.getElementById("scroll-edge")?.getAnimations().forEach((animation) => animation.cancel());
    };
    preference.addEventListener("change", stopMotion);
    return () => { cleanupEdge(); preference.removeEventListener("change", stopMotion); navigation.current?.dispose(); };
  }, []);

  function updateList(change: (items: ListItem[]) => ListItem[]) {
    setState((s) => ({ ...s, lists: s.lists.map((l) => l.id === list.id ? { ...l, items: change(l.items), updatedAt: new Date().toISOString() } : l) }));
  }
  function updateItem(id: string, patch: Partial<ListItem>) {
    updateList((items) => items.map((item) => item.id === id ? { ...item, ...patch } : item));
  }
  function addItem(value: string) {
    const name = value.trim().slice(0, 120);
    if (!name) return;
    updateList((items) => [...items, { id: newId(), term: name, count: 1 }]);
    setTerm("");
    setNotice(`${name} zur Liste hinzugefügt.`);
    productInput.current?.focus();
  }
  function submit(event: FormEvent) { event.preventDefault(); addItem(term); }
  function newList() {
    const created = emptyList(`Einkaufsliste ${state.lists.length + 1}`);
    setState((s) => ({ ...s, lists: [...s.lists, created], activeListId: created.id }));
    changeView("list");
    setNotice("Neue Liste erstellt.");
  }
  function deleteList() {
    if (!window.confirm(`„${list.name}“ mit ${list.items.length} Einträgen löschen?`)) return;
    setState((s) => {
      const remaining = s.lists.filter((l) => l.id !== list.id);
      if (!remaining.length) remaining.push(emptyList());
      return { ...s, lists: remaining, activeListId: remaining[0].id };
    });
    setNotice("Liste gelöscht.");
  }
  function marketStatus(market: Market) {
    if (!market.dataKey) return "Keine Preisdaten";
    if (loading) return "Wird geladen …";
    const store = data.get(market.dataKey);
    if (!store) return "Keine Preisdaten";
    if ((market.dataKey.endsWith("catalog") || market.dataKey.endsWith("offers")) && !store.products.some((p) => priceValid(p, now))) return `${store.products.length.toLocaleString("de-AT")} Artikel · Kein gültiger Tagespreis`;
    return `${store.products.length.toLocaleString("de-AT")} Artikel · ${FRESHNESS_LABEL[freshness(store.fetchedAt, now)]}`;
  }
  function changeView(next: View) { navigation.current!.navigate(next); }
  function checkItem(id: string, event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const wasChecked = !!list.items.find((item) => item.id === id)?.checked;
    updateItem(id, { checked: input.checked });
    if (input.checked && !wasChecked) particleFeedback(input);
    if (!input.checked) input.closest(".check-target")?.querySelector(".check-burst")?.remove();
  }

  return <div className="app-shell">
    <div id="scroll-edge" aria-hidden="true" />
    <a className="skip-link" href="#content">Zum Inhalt</a>
    <aside className="sidebar">
      <a className="brand" href="#" onClick={(event) => { event.preventDefault(); changeView("list"); }} aria-label="Was und Wo, zur Einkaufsliste">
        <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width="40" height="40" /><span>was<span className="brand-and"> & </span>wo<span className="brand-sub">Dein Einkauf. Gut geplant.</span></span>
      </a>
      <div className="sidebar-body">
        <p className="nav-caption">DEIN EINKAUF</p>
        <nav className="navigation" aria-label="Einkauf planen" style={{ "--progress": steps.findIndex((step) => step.id === view) / (steps.length - 1) } as CSSProperties}>
          {steps.map((step) => <button key={step.id} className={view === step.id ? "nav-item active" : "nav-item"} aria-current={view === step.id ? "step" : undefined} onClick={() => changeView(step.id)}>
            <span className="step-number">{step.symbol}</span><span className="nav-long">{step.label}</span><span className="nav-short">{step.short}</span>{step.id === "list" && <span className="nav-count">{list.items.length}</span>}
          </button>)}
        </nav>
        <div className="saved-lists">
          <label className="nav-caption" htmlFor="saved-list">DEINE LISTEN</label>
          <select id="saved-list" value={list.id} onChange={(event) => { setState((s) => ({ ...s, activeListId: event.target.value })); changeView("list"); }}>
            {state.lists.map((l) => <option value={l.id} key={l.id}>{l.name}</option>)}
          </select>
          <button className="text-button" onClick={newList}>＋ Neue Liste</button>
        </div>
        <div className="local-note"><span className="local-icon" aria-hidden="true">⌂</span><strong>Bleibt auf deinem Gerät.</strong><p>Deine Listen werden in diesem Browser gespeichert. Ganz ohne Konto.</p></div>
      </div>
      <button className="info-button" aria-expanded={showInfo} aria-controls="data-info" onClick={() => setShowInfo(!showInfo)}>ⓘ Daten & Hinweise</button>
    </aside>

    <div className="workspace">
      <header className="topbar"><span>Bewusst einkaufen. Einfach planen.</span><span className="country">Österreich <span aria-hidden="true">↗</span></span></header>
      <main id="content" className="work-area">
        <div className="page-heading"><p className="eyebrow">DEIN ALLTAG, EIN BISSCHEN EINFACHER</p><h1 tabIndex={-1}>{titles[view][0]}</h1><p>{titles[view][1]}</p></div>
        {storageError && <p className="alert" role="alert">Dein Browser kann die Liste gerade nicht speichern. Änderungen gehen beim Schließen möglicherweise verloren.</p>}
        <p className="sr-only" role="status">{notice}</p>
        {loading && <p className="loading" role="status">Preisdaten werden geladen …</p>}

        {view === "markets" && <>
          <section className="panel market-panel" aria-labelledby="markets-title">
            <div className="section-heading"><h2 id="markets-title">Deine Märkte</h2><span className="muted">{selected.length} ausgewählt</span></div>
            <div className="market-grid">{MARKETS.map((market) => {
              const store = market.dataKey ? data.get(market.dataKey) : undefined;
              const current = store && freshness(store.fetchedAt, now) !== "veraltet" && store.products.some((p) => priceValid(p, now));
              return <label className={`market-choice ${state.selectedMarkets.includes(market.id) ? "selected" : ""}`} key={market.id}>
                <div className="market-choice-top"><MarketName market={market} /><input type="checkbox" checked={state.selectedMarkets.includes(market.id)} onChange={(event) => {
                  const checked = event.target.checked;
                  setState((s) => ({ ...s, selectedMarkets: checked ? [...s.selectedMarkets, market.id] : s.selectedMarkets.filter((id) => id !== market.id) }));
                }} /></div>
                <span className={`data-status ${current ? "available" : ""}`}>{marketStatus(market)}</span>
                <small>{market.note}</small>
                {store && <small>Erfasst: {formatDateTime(store.fetchedAt)}</small>}
              </label>;
            })}</div>
          </section>
          <div className="bottom-action"><p className="muted">Du kannst die Auswahl jederzeit ändern.</p><button className="primary" disabled={!selected.length} onClick={() => changeView("list")}>Zur Einkaufsliste <span aria-hidden="true">→</span></button></div>
        </>}

        {view !== "markets" && !selected.length && <div className="alert"><span>Wähle Märkte aus, um Preise zu vergleichen.</span><button className="text-button" onClick={() => changeView("markets")}>Märkte auswählen →</button></div>}
        {view !== "markets" && selected.length > 0 && <div className="selected-strip"><div><span className="muted">Deine Märkte</span>{selected.map((m) => <span className="market-chip" key={m.id}><MarketName market={m} /></span>)}</div><button className="text-button" onClick={() => changeView("markets")}>Ändern</button></div>}

        {view !== "markets" && selected.some((m) => ["spar", "eurospar", "interspar"].includes(m.id)) && <p className="comparison-note">SPAR-Formate: lokal abgerufene Tagespreise der angegebenen Wiener Referenzfilialen. Geprüftes Teilsortiment; andere Filialen können abweichen.</p>}
        {view !== "markets" && selected.some((m) => m.id === "billaplus") && <p className="comparison-note">BILLA PLUS: Tagespreise des Abholshops Hütteldorfer Straße 112, 1140 Wien. Keine Zusage für Regal-, Liefer- oder andere Filialpreise.</p>}

        {view === "list" && <div className="content-grid">
          <section className="panel list-panel" aria-labelledby="list-title">
            <div className="section-heading"><h2 id="list-title">Deine Einkaufsliste</h2><span className="muted">{list.items.length} {list.items.length === 1 ? "Eintrag" : "Einträge"}</span></div>
            <label className="sr-only" htmlFor="list-name">Name der Einkaufsliste</label>
            <div className="list-name-row"><input id="list-name" className="list-name" maxLength={80} value={list.name} onChange={(event) => {
              const name = event.target.value;
              setState((s) => ({ ...s, lists: s.lists.map((l) => l.id === list.id ? { ...l, name, updatedAt: new Date().toISOString() } : l) }));
            }} /><button className="icon-button delete-list" aria-label="Diese Einkaufsliste löschen" title="Liste löschen" onClick={deleteList}>×</button></div>
            <form className="add-form" onSubmit={submit}><label className="sr-only" htmlFor="add-product">Produkt hinzufügen</label><span aria-hidden="true" className="add-symbol">＋</span><input id="add-product" ref={productInput} onFocus={(event) => event.currentTarget.form?.scrollIntoView({ block: "nearest", behavior: "instant" })} placeholder="Was brauchst du? z. B. Milch" value={term} maxLength={120} onChange={(event) => setTerm(event.target.value)} autoComplete="off" enterKeyHint="enter" /><button className="primary" disabled={!term.trim()}>Hinzufügen</button></form>
            {list.items.length === 0 ? <div className="empty-state"><span className="empty-mark" aria-hidden="true">✓</span><h3>Platz für deinen nächsten Einkauf.</h3><p>Einfach Produkte eintragen. Du musst noch keine Marke wählen.</p><div className="quick-add">{["Milch", "Butter", "Bananen", "Eier"].map((name) => <button key={name} onClick={() => addItem(name)}>＋ {name}</button>)}</div></div> : <ul className="shopping-items">{list.items.map((item, index) => {
              const comparison = comparisons[index];
              const product = (comparison.chosen ? comparison.offers.get(comparison.chosen)?.product : undefined) ?? comparison.offers.values().next().value?.product;
              return <li key={item.id} className={`item${item.checked ? " checked" : ""}${item.term.length > 28 ? " long-name" : ""}`}>
              <label className="check-target"><input aria-label={`${item.term} abhaken`} type="checkbox" checked={!!item.checked} onChange={(event) => checkItem(item.id, event)} /></label>
              <span className="item-name">{item.term}</span><div className="quantity-control"><button className="icon-button" aria-label={`Weniger ${item.term}`} disabled={item.count <= 1} onClick={() => updateItem(item.id, { count: item.count - 1 })}>−</button><span aria-label={`${item.count} ${product?.soldByWeight ? "kg geschätzte Einkaufsmenge" : product ? "Packungen" : "Einheiten"}`}>{item.count}{product?.soldByWeight ? " kg" : ""}</span><button className="icon-button" aria-label={`Mehr ${item.term}`} disabled={item.count >= 999} onClick={() => updateItem(item.id, { count: item.count + 1 })}>＋</button></div><button className="icon-button remove-item" aria-label={`${item.term} entfernen`} onClick={() => updateList((items) => items.filter((i) => i.id !== item.id))}>×</button>
            </li>; })}</ul>}
            <p className="inline-note">Die Menge zählt Packungen; bei loser Ware steht sie in kg. Einträge bleiben automatisch gespeichert.</p>
          </section>
          <aside className="summary-panel"><span className="summary-icon" aria-hidden="true">↗</span><h2>Dein Einkauf.<br />Deine Auswahl.</h2><p>Wir suchen zu jedem Begriff passende Produkte in deinen Märkten und vergleichen den Preis pro kg, Liter oder Stück.</p><div className="summary-row"><span>Auf deiner Liste</span><strong>{list.items.length} Einträge</strong></div><div className="summary-row"><span>Ausgewählte Märkte</span><strong>{selected.length}</strong></div><button className="primary wide" disabled={!list.items.length || !selected.length || loading} onClick={() => changeView("compare")}>Preise vergleichen <span aria-hidden="true">→</span></button><p className="summary-footnote">Verschiedene Marken und Sorten sind als ähnliche Produkte gekennzeichnet.</p></aside>
        </div>}

        {view === "compare" && <>
          {!list.items.length ? <div className="panel empty-state"><h2>Deine Liste ist noch leer.</h2><p>Trage zuerst ein, was du einkaufen möchtest.</p><button className="primary" onClick={() => changeView("list")}>Zur Einkaufsliste →</button></div> : <>
            <div className="comparison-note">Verglichen wird der <strong>Grundpreis</strong>, auch bei unterschiedlichen Packungsgrößen und Marken. Die Summe rechnet mit ganzen Packungen; lose Ware wird je angezeigtem kg geschätzt. Die Zuordnung ist regelbasiert; prüfe den konkreten Artikel.</div>
            <div className="comparison-list">{comparisons.map((comparison) => {
              const chosen = comparison.chosen ? comparison.offers.get(comparison.chosen) : undefined;
              return <article className="panel comparison-card" key={comparison.item.id}>
                <div className="comparison-heading"><div><span className="item-quantity">{purchaseQuantityLabel(chosen?.product ?? comparison.offers.values().next().value?.product, comparison.item.count)}</span><h2>{comparison.item.term}</h2></div>{chosen ? <div className="chosen-summary"><span>{comparison.item.marketOverride === comparison.chosen ? "Deine Wahl" : "Niedrigster Grundpreis"}</span><MarketName market={chosen.market} /><strong>{euro(chosen.product.price)} <small>{chosen.product.soldByWeight ? "/ kg" : "/ Packung"}</small></strong></div> : <span className="badge warning">Kein gültiger Vorschlag</span>}</div>
                {chosen && <div className="chosen-product"><span className="product-description"><span className="comparison-status">{STATUS_LABEL[chosen.status]} · {chosen.product.soldByWeight ? `Lose Ware · geschätzt für ${purchaseQuantityLabel(chosen.product, comparison.item.count)}` : quantityLabel(chosen.product)}</span><span>{chosen.product.brand && !chosen.product.name.toLowerCase().includes(chosen.product.brand.toLowerCase()) ? `${chosen.product.brand} · ` : ""}{chosen.product.name}</span></span><strong>{unitPriceLabel(chosen.product)}</strong></div>}
                {comparison.tiedWith.length > 0 && <p className="inline-note">Gleicher Grundpreis auch bei {comparison.tiedWith.map((id) => selected.find((m) => m.id === id)?.name).join(", ")}.</p>}
                <details><summary>Alle {selected.length} Märkte & Produktdetails <span aria-hidden="true">＋</span></summary><div className="offers">{selected.map((market) => {
                  const offer = comparison.offers.get(market.id);
                  const valid = offer && offer.freshness !== "veraltet" && priceValid(offer.product, now);
                  return <div className={`offer ${chosen?.market.id === market.id ? "is-chosen" : ""}`} key={market.id}>
                    <div className="offer-market"><MarketName market={market} />{chosen?.market.id === market.id && <span className="badge">Ausgewählt</span>}</div>
                    {offer ? <><div className="offer-product"><strong>{offer.product.brand && !offer.product.name.toLowerCase().includes(offer.product.brand.toLowerCase()) ? `${offer.product.brand} · ` : ""}{offer.product.name}</strong><OfferDetails offer={offer} />{!priceValid(offer.product, now) && <span className="badge warning">{market.dataKey?.endsWith("catalog") ? "Kein freigegebener Tagespreis" : "Außerhalb des Preiszeitraums"}</span>}</div><div className="offer-price"><strong>{euro(offer.product.price)}</strong><span>{unitPriceLabel(offer.product)}</span><button className="small-button" disabled={!valid || comparison.chosen === market.id} onClick={() => updateItem(comparison.item.id, { marketOverride: market.id })}>{!valid ? "Nicht empfohlen" : comparison.chosen === market.id ? "Gewählt" : "Hier kaufen"}</button></div></> : <p className="muted">{comparison.missing.get(market.id) === "keine-daten" ? "Keine Preisdaten" : "Kein passendes Produkt gefunden"}</p>}
                  </div>;
                })}</div></details>
                {comparison.item.marketOverride && <button className="text-button reset-choice" onClick={() => updateItem(comparison.item.id, { marketOverride: undefined })}>Automatischen Vorschlag verwenden</button>}
              </article>;
            })}</div>
            <div className="bottom-action"><p className="muted">{split.unassigned.length ? `${split.unassigned.length} ${split.unassigned.length === 1 ? "Eintrag" : "Einträge"} ohne gültigen Preis.` : "Für alle Einträge gibt es einen Vorschlag."}</p><button className="primary" disabled={loading || !selected.length} onClick={() => changeView("split")}>Einkauf aufteilen →</button></div>
          </>}
        </>}

        {view === "split" && <div className="content-grid">
          <div className="split-groups">{split.groups.map((group) => <section className="panel split-panel" key={group.market.id} aria-label={`Einkauf bei ${group.market.name}`}>
            <div className="section-heading"><MarketName market={group.market} /><strong>{euro(group.total)}</strong></div><ul className="split-items">{group.entries.map(({ comparison, offer, total }) => <li key={comparison.item.id} className={comparison.item.checked ? "checked" : ""}><label className="check-target"><input type="checkbox" aria-label={`${comparison.item.term} bei ${group.market.name} abhaken`} checked={!!comparison.item.checked} onChange={(event) => checkItem(comparison.item.id, event)} /></label><div><strong>{purchaseQuantityLabel(offer.product, comparison.item.count)} {comparison.item.term}</strong><span>{offer.product.brand && !offer.product.name.toLowerCase().includes(offer.product.brand.toLowerCase()) ? `${offer.product.brand} · ` : ""}{offer.product.name} · {offer.product.soldByWeight ? `Lose Ware · geschätzt für ${purchaseQuantityLabel(offer.product, comparison.item.count)}` : quantityLabel(offer.product)}</span><span>{FRESHNESS_LABEL[offer.freshness]} · {formatDateTime(offer.fetchedAt)}</span></div><strong>{euro(total)}</strong></li>)}</ul>
          </section>)}
          {split.unassigned.length > 0 && <section className="panel unassigned"><h2>Noch offen</h2><p>Für diese Einträge gibt es bei deinen Märkten keinen gültigen Preis. Sie bleiben auf deiner Liste.</p><ul>{split.unassigned.map((c) => <li key={c.item.id}><label className="check-target"><input type="checkbox" checked={!!c.item.checked} aria-label={`${c.item.term} abhaken`} onChange={(event) => checkItem(c.item.id, event)} /></label><span>{purchaseQuantityLabel(c.offers.values().next().value?.product, c.item.count)} {c.item.term}</span></li>)}</ul></section>}
          {!list.items.length && <div className="panel empty-state"><h2>Noch nichts zum Aufteilen.</h2><button className="primary" onClick={() => changeView("list")}>Liste erstellen →</button></div>}
          </div>
          <aside className="summary-panel"><span className="summary-icon" aria-hidden="true">✓</span><h2>Bereit für<br />deinen Einkauf.</h2><div className="summary-row"><span>Zugeordnete Märkte</span><strong>{split.groups.length}</strong></div><div className="summary-row"><span>Erledigt</span><strong>{checked} von {list.items.length}</strong></div><div className="total-row"><span>Geschätzte {split.unassigned.length ? "Teilsumme" : "Summe"}</span><strong>{euro(split.total)}</strong></div><p className="summary-footnote">{split.unassigned.length > 0 && `${split.unassigned.length} ${split.unassigned.length === 1 ? "Eintrag ohne Preis ist" : "Einträge ohne Preis sind"} nicht enthalten. `}Ganze Packungen; lose Ware mit geschätztem Gewicht. Der tatsächliche Preis richtet sich nach dem gewogenen Gewicht. Unterschiedliche Produkte. Online-Preise können vom Filialpreis abweichen. Pfand ist nicht vereinheitlicht und kann hinzukommen.</p><button className="secondary wide" onClick={() => changeView("compare")}>Vergleich ansehen</button></aside>
        </div>}

        {showInfo && <section className="panel data-info" id="data-info" aria-labelledby="data-title"><div className="section-heading"><h2 id="data-title">Daten & Hinweise</h2><button className="icon-button" aria-label="Datenhinweise schließen" onClick={() => setShowInfo(false)}>×</button></div><p>Dies ist ein Prototyp mit öffentlich abrufbaren Online-Preisen. Ein Filialbezug ist nur bei ausdrücklich benannten Referenzfilialen geprüft. Preise und Verfügbarkeit sind Momentaufnahmen und können vor Ort abweichen.</p><p>Preise bis 48 Stunden gelten als aktuell, bis sieben Tage als älter. Veraltete Preise und Angebote außerhalb ihres Zeitraums werden nicht automatisch vorgeschlagen. Fehlende Treffer bedeuten nicht, dass der Markt das Produkt nicht führt.</p><p>SPAR-Produktweltpreise werden lokal abgerufen und gelten laut Quelle nur bis zum Tagesende; zusätzlich prüfen wir das Importdatum des Quellpreises. BILLA-PLUS-Abholpreise sind für den Vergleich ebenfalls nur für den geprüften Tag freigegeben. Angebote können im Original einen längeren Zeitraum haben. Ohne erneute Prüfung bleiben die Artikel auf deiner Liste, erhalten aber keinen Preisvorschlag.</p><p>Ähnliche Produkte sind keine bestätigten identischen Artikel. Der Vorschlag verwendet den niedrigsten Grundpreis innerhalb einer Einheit, die Summe dagegen ganze Packungen oder bei loser Ware die angezeigte kg-Menge. Für lose Ware entspricht die Listenmenge zunächst 1 kg; Plus und Minus ändern sie in ganzen kg. Der endgültige Preis hängt vom gewogenen Gewicht ab. Gängige Begriffe werden zusätzlich über Shopkategorien gefiltert. Für andere Begriffe gibt es nur eine Wortsuche. Einträge wie „Bio Milch“ werden mit allen Suchwörtern gesucht.</p><div className="source-list">{MARKETS.filter((m) => m.dataKey).map((m) => { const store = data.get(m.dataKey!); return <div key={m.id}><strong><MarketName market={m} /></strong><p>{store ? store.source : "Keine Daten geladen."}</p>{store && <small>{store.products.length.toLocaleString("de-AT")} Produkte · erfasst {formatDateTime(store.fetchedAt)}</small>}</div>; })}</div><p><a href="https://shop.billa.at" target="_blank" rel="noreferrer">BILLA Online-Shop ↗</a> · <a href="https://www.penny.at" target="_blank" rel="noreferrer">PENNY Website ↗</a> · <a href="https://www.hofer.at/produkte" target="_blank" rel="noreferrer">HOFER Produkte ↗</a> · <a href="https://www.lidl.at/c/essen-trinken/s10068374" target="_blank" rel="noreferrer">LIDL Lebensmittel ↗</a> · <a href="https://www.mpreis.at" target="_blank" rel="noreferrer">MPREIS ↗</a> · <a href="https://www.dm.at/ernaehrung" target="_blank" rel="noreferrer">dm Ernährung ↗</a> · <a href="https://www.bipa.at/c/ernaehrung" target="_blank" rel="noreferrer">BIPA Ernährung ↗</a> · <a href="https://www.spar.at/service/produktwelt-faq" target="_blank" rel="noreferrer">SPAR Produktwelt & Hinweise ↗</a> · <a href="https://heisse-preise.io" target="_blank" rel="noreferrer">Heisse Preise ↗</a></p><p>HOFER und LIDL liefern hier nur öffentlich gelistete Teilsortimente. Fehlende Packungsgrößen, uneinheitliche Regionalpreise und reine Kartenpreise werden nicht zum normalen Einzelpreis umgedeutet. Zukünftige Angebote gelten erst im angegebenen Zeitraum.</p><p>MPREIS zeigt hier reguläre Standardpreise ohne gewählte Filiale. dm und BIPA ergänzen Ernährungspreise; BIPA ausschließlich reguläre Einzelpreise ohne reine Online-Angebote. Diese Bestände bestätigen keine Filialverfügbarkeit und decken nicht das gesamte Sortiment ab.</p><p>Die Daten werden als Dateien mit der Webapp ausgeliefert. Im Browser werden keine Livepreise aus den Shops abgefragt. Für die Weiterveröffentlichung der Preisdaten ist keine Lizenz bestätigt.</p><p>Listen und Marktauswahl bleiben in diesem Browser. Beim Löschen der Browserdaten gehen sie verloren. Auf einem anderen Gerät erscheinen sie nicht automatisch.</p>{!loading && data.size < new Set(MARKETS.flatMap((m) => m.dataKey ? [m.dataKey] : [])).size && <button className="secondary" onClick={() => window.location.reload()}>Preisdaten erneut laden</button>}</section>}
        <footer className="page-footer"><span>Ein bisschen Planung. Ein besserer Einkauf.</span><button className="text-button" onClick={() => { setShowInfo(true); window.setTimeout(() => document.getElementById("data-info")?.scrollIntoView({ behavior: "instant", block: "start" }), 0); }}>Preisstand & Datenquellen ↗</button></footer>
      </main>
    </div>
  </div>;
}
