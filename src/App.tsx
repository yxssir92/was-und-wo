import { useEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { createViewNavigation, particleFeedback, setupScrollFeedback, type View } from "./ui/motion";
import { productAttributeTags } from "./lib/categories";
import { analyzeSingleMarketOptions, compareItem, priceValid, splitList, STATUS_LABEL, type Offer } from "./lib/compare";
import { countDropPercent, indexHasValidPrices, loadStore, loadStoreIndex } from "./lib/data";
import { baseLabel, euro, formatAmount, purchaseQuantityLabel, quantityLabel, unitPriceLabel } from "./lib/format";
import { formatDateTime, freshness, usableForSuggestion } from "./lib/freshness";
import { MARKETS, missingOfferMessage, offerPriceMessage } from "./lib/markets";
import { emptyList, loadState, newId, saveState } from "./lib/storage";
import { parseDesiredQuery } from "./lib/text";
import type { DesiredQuantity, ListItem, Market, StoreData, StoreIndex } from "./lib/types";

const steps: { id: View; label: string; short: string; symbol: string }[] = [
  { id: "markets", label: "Märkte auswählen", short: "Märkte", symbol: "01" },
  { id: "list", label: "Einkaufsliste", short: "Liste", symbol: "02" },
  { id: "compare", label: "Preise vergleichen", short: "Vergleich", symbol: "03" },
  { id: "split", label: "Dein Einkauf", short: "Einkauf", symbol: "04" },
];
const titles = {
  markets: ["Wo kaufst du heute ein?", "Wähle die Märkte, die auf deinem Weg liegen."],
  list: ["Was darf’s heute sein?", "Schreib auf, was du brauchst – gern auch mit Menge oder Sorte, z. B. „500 g Butter“ oder „Bio Frischmilch 3,5%“."],
  compare: ["Ein guter Preis. Eine klare Wahl.", "Alle gewählten Märkte im Vergleich. Du entscheidest, wo du kaufst."],
  split: ["Alles auf deiner Liste. Gut verteilt.", "Dein Einkauf, sortiert nach Markt. Einfach mitnehmen und abhaken."],
};

function MarketName({ market }: { market: Market }) {
  return <span className="market-name" data-market={market.id}>{market.name}</span>;
}

function ProductTags({ tags }: { tags: string[] }) {
  if (!tags.length) return null;
  return <span className="attr-tags">{tags.map((t) => <span className="attr-tag" key={t}>{t}</span>)}</span>;
}

function OfferDetails({ offer, desired }: { offer: Offer; desired: DesiredQuantity | null }) {
  return <div className="offer-details">
    <span>{STATUS_LABEL[offer.status]} · {quantityLabel(offer.product)}{desired && !offer.product.soldByWeight ? ` · benötigt: ${offer.packsNeeded} × (${formatAmount(offer.boughtQuantity, offer.product.unit)})` : ""}</span>
    <span>Erfasst: {formatDateTime(offer.fetchedAt)}</span>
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
  const [storeIndex, setStoreIndex] = useState<StoreIndex | null>(null);
  const [indexLoaded, setIndexLoaded] = useState(false);
  const [data, setData] = useState(new Map<string, StoreData>());
  const [loadingKeys, setLoadingKeys] = useState<Set<string>>(new Set());
  const [term, setTerm] = useState("");
  const productInput = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState("");
  const [storageError, setStorageError] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const list = state.lists.find((l) => l.id === state.activeListId) ?? state.lists[0];
  const selected = useMemo(() => MARKETS.filter((m) => state.selectedMarkets.includes(m.id)), [state.selectedMarkets]);
  const selectedKeys = useMemo(() => [...new Set(selected.flatMap((m) => m.dataKey ? [m.dataKey] : []))], [selected]);
  const comparisons = useMemo(() => list.items.map((item) => compareItem(item, selected, data, now)), [list.items, selected, data, now]);
  const split = useMemo(() => splitList(comparisons, selected), [comparisons, selected]);
  const singleMarket = useMemo(() => analyzeSingleMarketOptions(comparisons, selected, split, now), [comparisons, selected, split, now]);
  const checked = list.items.filter((item) => item.checked).length;
  const hasManualOverrides = list.items.some((item) => item.marketOverride);
  const loading = !indexLoaded || selectedKeys.some((k) => loadingKeys.has(k));

  // Kompakten Datenindex sofort laden (~3 KB); Fallback auf Vollabruf falls index.json fehlt.
  useEffect(() => {
    let live = true;
    loadStoreIndex().then((idx) => {
      if (!live) return;
      setStoreIndex(idx);
      setIndexLoaded(true);
      if (!idx) {
        const allKeys = [...new Set(MARKETS.flatMap((m) => m.dataKey ? [m.dataKey] : []))];
        setLoadingKeys(new Set(allKeys));
        Promise.all(allKeys.map(async (key) => [key, await loadStore(key)] as const)).then((results) => {
          if (!live) return;
          setData(new Map(results.filter((entry): entry is readonly [string, StoreData] => entry[1] !== null)));
          setLoadingKeys(new Set());
        });
      }
    });
    const timer = window.setInterval(() => setNow(new Date()), 60000);
    return () => { live = false; window.clearInterval(timer); };
  }, []);

  // Produktdateien gezielt nur für ausgewählte Märkte nachladen (spart mobile Daten & Ladezeit).
  useEffect(() => {
    if (!indexLoaded) return;
    const missing = selectedKeys.filter((key) => !data.has(key));
    if (!missing.length) return;
    let live = true;
    setLoadingKeys((prev) => new Set([...prev, ...missing]));
    Promise.all(missing.map(async (key) => [key, await loadStore(key)] as const)).then((results) => {
      if (!live) return;
      setData((prev) => {
        const next = new Map(prev);
        for (const [key, store] of results) if (store) next.set(key, store);
        return next.size === prev.size ? prev : next;
      });
      setLoadingKeys((prev) => {
        const next = new Set(prev);
        for (const key of missing) next.delete(key);
        return next;
      });
    });
    return () => { live = false; };
  }, [indexLoaded, selectedKeys, data]);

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

  const monitoringWarnings = useMemo(() => {
    let count = 0;
    for (const m of MARKETS) {
      if (!m.dataKey) continue;
      const entry = storeIndex?.stores.get(m.dataKey);
      const store = data.get(m.dataKey);
      if (entry) {
        const fresh = usableForSuggestion(freshness(entry.fetchedAt, now));
        const hasValid = indexHasValidPrices(entry, now);
        if (entry.lastError || countDropPercent(entry) !== null || !fresh || !hasValid) count++;
      } else if (store) {
        if (!usableForSuggestion(freshness(store.fetchedAt, now)) || !store.products.some((p) => priceValid(p, now))) count++;
      }
    }
    return count;
  }, [storeIndex, data, now]);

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
  function marketMeta(market: Market) {
    if (!market.dataKey) return null;
    const store = data.get(market.dataKey);
    const entry = storeIndex?.stores.get(market.dataKey);
    if (store) {
      return {
        count: store.products.length,
        fetchedAt: store.fetchedAt,
        hasValid: store.products.some((p) => priceValid(p, now)),
        lastError: entry?.lastError ?? "",
        drop: entry ? countDropPercent(entry) : null,
      };
    }
    if (entry) {
      return {
        count: entry.count,
        fetchedAt: entry.fetchedAt,
        hasValid: indexHasValidPrices(entry, now),
        lastError: entry.lastError ?? "",
        drop: countDropPercent(entry),
      };
    }
    return null;
  }
  function marketLoadFailed(market: Market) {
    return !!market.dataKey && indexLoaded && state.selectedMarkets.includes(market.id) &&
      !loadingKeys.has(market.dataKey) && !data.has(market.dataKey);
  }
  function marketStatus(market: Market) {
    if (!market.dataKey) return "Keine Preisdaten";
    if (!indexLoaded || loadingKeys.has(market.dataKey)) return "Wird geladen …";
    if (marketLoadFailed(market)) return "Preisdaten konnten nicht geladen werden";
    const meta = marketMeta(market);
    if (!meta) return !indexLoaded ? "Wird geladen …" : "Keine Preisdaten";
    if ((market.dataKey.endsWith("catalog") || market.dataKey === "hofer" || market.dataKey === "lidl") && !meta.hasValid) {
      return `${meta.count.toLocaleString("de-AT")} Artikel · Keine derzeit gültigen Preise`;
    }
    return `${meta.count.toLocaleString("de-AT")} Artikel · ${usableForSuggestion(freshness(meta.fetchedAt, now)) ? "Preisstand aktuell" : "Preisstand nicht aktuell"}`;
  }
  function changeView(next: View, nextItemCount = list.items.length) {
    // shortcut: skip large snapshots above 30 rows; tune after real-device profiling.
    navigation.current!.navigate(next, Math.max(list.items.length, nextItemCount) <= 30);
  }
  function checkItem(id: string, event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const wasChecked = !!list.items.find((item) => item.id === id)?.checked;
    updateItem(id, { checked: input.checked });
    if (input.checked && !wasChecked) particleFeedback(input);
    if (!input.checked) input.closest(".check-target")?.querySelector(".check-burst")?.remove();
  }
  function chooseSingleMarket(marketId: string) {
    const validIds = new Set(
      comparisons
        .filter((c) => {
          const o = c.offers.get(marketId);
          return o && usableForSuggestion(o.freshness) && priceValid(o.product, now);
        })
        .map((c) => c.item.id),
    );
    updateList((items) => items.map((item) => validIds.has(item.id) ? { ...item, marketOverride: marketId } : item));
    setNotice("Alle verfügbaren Einträge auf einen Markt gelegt.");
  }
  function resetOverrides() {
    updateList((items) => items.map((item) => item.marketOverride ? { ...item, marketOverride: undefined } : item));
    setNotice("Automatische Aufteilung wiederhergestellt.");
  }
  function resetChecks() {
    updateList((items) => items.map((item) => item.checked ? { ...item, checked: false } : item));
    setNotice("Alle Haken zurückgesetzt.");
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
          <select id="saved-list" value={list.id} onChange={(event) => { setState((s) => ({ ...s, activeListId: event.target.value })); changeView("list", state.lists.find((l) => l.id === event.target.value)?.items.length); }}>
            {state.lists.map((l) => <option value={l.id} key={l.id}>{l.name}</option>)}
          </select>
          <button className="text-button" onClick={newList}>＋ Neue Liste</button>
        </div>
        <div className="local-note"><span className="local-icon" aria-hidden="true">⌂</span><strong>Bleibt auf deinem Gerät.</strong><p>Deine Listen werden in diesem Browser gespeichert. Ganz ohne Konto.</p></div>
      </div>
      <button className="info-button" aria-expanded={showInfo} aria-controls="data-info" onClick={() => setShowInfo(!showInfo)}>
        ⓘ Daten & Status{monitoringWarnings > 0 && <span className="status-pill warning" title={`${monitoringWarnings} Hinweis(e) zur Preisaktualisierung`}>{monitoringWarnings}</span>}
      </button>
    </aside>

    <div className="workspace">
      <header className="topbar"><span>Bewusst einkaufen. Einfach planen.</span><span className="country">Österreich <span aria-hidden="true">↗</span></span></header>
      <main id="content" className="work-area">
        <div className="page-heading"><p className="eyebrow">DEIN ALLTAG, EIN BISSCHEN EINFACHER</p><h1 tabIndex={-1}>{titles[view][0]}</h1><p>{titles[view][1]}</p></div>
        {storageError && <p className="alert" role="alert">Dein Browser kann die Liste gerade nicht speichern. Änderungen gehen beim Schließen möglicherweise verloren.</p>}
        <p className="sr-only" role="status">{notice}</p>
        {loading && <p className="loading" role="status">Preisdaten deiner Märkte werden geladen …</p>}

        {view === "markets" && <>
          <section className="panel market-panel" aria-labelledby="markets-title">
            <div className="section-heading"><h2 id="markets-title">Deine Märkte</h2><span className="muted">{selected.length} ausgewählt</span></div>
            <div className="market-grid">{MARKETS.map((market) => {
              const meta = marketMeta(market);
              const current = meta && usableForSuggestion(freshness(meta.fetchedAt, now)) && meta.hasValid && !marketLoadFailed(market);
              return <label className={`market-choice ${state.selectedMarkets.includes(market.id) ? "selected" : ""}`} key={market.id}>
                <div className="market-choice-top"><MarketName market={market} /><input type="checkbox" checked={state.selectedMarkets.includes(market.id)} onChange={(event) => {
                  const isChecked = event.target.checked;
                  setState((s) => ({ ...s, selectedMarkets: isChecked ? [...s.selectedMarkets, market.id] : s.selectedMarkets.filter((id) => id !== market.id) }));
                }} /></div>
                <span className={`data-status ${current ? "available" : ""}`}>{marketStatus(market)}</span>
                {market.priceScope && <span className="price-scope">{market.priceScope}</span>}
                <small>{market.note}</small>
                {meta && <small>Erfasst: {formatDateTime(meta.fetchedAt)}</small>}
                {meta?.lastError && <small className="monitor-error">Letzte Preisaktualisierung fehlgeschlagen. Angezeigt wird der letzte gespeicherte Stand.</small>}
                {meta?.drop !== null && meta?.drop !== undefined && <small className="monitor-error">Auffällig: {meta.drop} % weniger Artikel im erfassten Datenbestand</small>}
              </label>;
            })}</div>
          </section>
          <div className="bottom-action"><p className="muted">Du kannst die Auswahl jederzeit ändern. Es werden nur die Daten deiner gewählten Märkte geladen.</p><button className="primary" disabled={!selected.length} onClick={() => changeView("list")}>Zur Einkaufsliste <span aria-hidden="true">→</span></button></div>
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
            <form className="add-form" onSubmit={submit}><label className="sr-only" htmlFor="add-product">Produkt hinzufügen</label><span aria-hidden="true" className="add-symbol">＋</span><input id="add-product" ref={productInput} onFocus={(event) => event.currentTarget.form?.scrollIntoView({ block: "nearest", behavior: "instant" })} placeholder="z. B. Milch, Bio Frischmilch 3,5%, 500 g Butter" value={term} maxLength={120} onChange={(event) => setTerm(event.target.value)} autoComplete="off" enterKeyHint="enter" /><button className="primary" disabled={!term.trim()}>Hinzufügen</button></form>
            {list.items.length === 0 ? <div className="empty-state"><span className="empty-mark" aria-hidden="true">✓</span><h3>Platz für deinen nächsten Einkauf.</h3><p>Einfach Produkte eintragen – mit gewünschter Menge oder Sorte (z. B. „500 g Butter“, „Haltbarmilch 1,5%“).</p><div className="quick-add">{["1 l Vollmilch 3,5%", "500 g Butter", "Bananen", "Eier"].map((name) => <button key={name} onClick={() => addItem(name)}>＋ {name}</button>)}</div></div> : <ul className="shopping-items">{list.items.map((item, index) => {
              const comparison = comparisons[index];
              const product = (comparison.chosen ? comparison.offers.get(comparison.chosen)?.product : undefined) ?? comparison.offers.values().next().value?.product;
              return <li key={item.id} className={`item${item.checked ? " checked" : ""}${item.term.length > 28 ? " long-name" : ""}`}>
              <label className="check-target"><input aria-label={`${item.term} abhaken`} type="checkbox" checked={!!item.checked} onChange={(event) => checkItem(item.id, event)} /></label>
              <span className="item-name">{item.term}</span><div className="quantity-control"><button className="icon-button" aria-label={`Weniger ${item.term}`} disabled={item.count <= 1} onClick={() => updateItem(item.id, { count: item.count - 1 })}>−</button><span aria-label={`${item.count} ${comparison.desiredQuantity ? formatAmount(comparison.desiredQuantity.quantity, comparison.desiredQuantity.unit) : product?.soldByWeight ? "kg geschätzte Einkaufsmenge" : product ? "Packungen" : "Einheiten"}`}>{comparison.desiredQuantity ? formatAmount(comparison.desiredQuantity.quantity, comparison.desiredQuantity.unit) : `${item.count}${product?.soldByWeight ? " kg" : ""}`}</span><button className="icon-button" aria-label={`Mehr ${item.term}`} disabled={item.count >= 999} onClick={() => updateItem(item.id, { count: item.count + 1 })}>＋</button></div><button className="icon-button remove-item" aria-label={`${item.term} entfernen`} onClick={() => updateList((items) => items.filter((i) => i.id !== item.id))}>×</button>
            </li>; })}</ul>}
            <p className="inline-note">Mit Mengenangabe (z. B. „500 g Butter“ oder „1 l Milch“) vergleicht die App den tatsächlichen Einkaufspreis statt nur den Kilopreis. Ohne Angabe zählt die Menge Packungen (lose Ware in kg).</p>
          </section>
          <aside className="summary-panel"><span className="summary-icon" aria-hidden="true">↗</span><h2>Dein Einkauf.<br />Deine Auswahl.</h2><p>Wir suchen passende Produkte in deinen Märkten – inkl. Merkmalen wie Bio, Frisch-/Haltbarmilch, Fettgehalt und gewünschter Einkaufsmenge.</p><div className="summary-row"><span>Auf deiner Liste</span><strong>{list.items.length} Einträge</strong></div><div className="summary-row"><span>Ausgewählte Märkte</span><strong>{selected.length}</strong></div><button className="primary wide" disabled={!list.items.length || !selected.length || loading} onClick={() => changeView("compare")}>Preise vergleichen <span aria-hidden="true">→</span></button><p className="summary-footnote">Verschiedene Marken und Sorten sind als ähnliche Produkte gekennzeichnet.</p></aside>
        </div>}

        {view === "compare" && <>
          {!list.items.length ? <div className="panel empty-state"><h2>Deine Liste ist noch leer.</h2><p>Trage zuerst ein, was du einkaufen möchtest.</p><button className="primary" onClick={() => changeView("list")}>Zur Einkaufsliste →</button></div> : <>
            <div className="comparison-note">Bei gewünschter Menge (z. B. „500 g Butter“) zählt der <strong>günstigste tatsächliche Einkauf</strong>, sonst der niedrigste <strong>Grundpreis</strong>. Direkt beim Preis steht, ob er allgemein online oder für eine Wiener Referenzfiliale gilt. Fehlende Treffer bedeuten nicht, dass das Produkt im Markt nicht erhältlich ist.</div>
            <div className="comparison-list">{comparisons.map((comparison) => {
              const chosen = comparison.chosen ? comparison.offers.get(comparison.chosen) : undefined;
              const desired = comparison.desiredQuantity;
              const chosenTags = chosen ? productAttributeTags(chosen.product) : [];
              return <article className="panel comparison-card" key={comparison.item.id}>
                <div className="comparison-heading">
                  <div>
                    <span className="item-quantity">{purchaseQuantityLabel(chosen?.product ?? comparison.offers.values().next().value?.product, comparison.item.count, desired)}</span>
                    <h2>{desired ? parseDesiredQuery(comparison.item.term).searchTerm : comparison.item.term}</h2>
                  </div>
                  {chosen ? <div className="chosen-summary">
                    <span>{comparison.item.marketOverride === comparison.chosen ? "Deine Wahl" : desired ? "Günstigster Einkauf" : "Niedrigster Grundpreis"}</span>
                    <div className="chosen-price-row">
                      <strong>
                        {euro(desired ? chosen.purchaseTotal : chosen.product.price)}
                        <small>{desired ? `für ${formatAmount(desired.quantity, desired.unit)}` : chosen.product.soldByWeight ? "pro kg" : "pro Packung"}</small>
                      </strong>
                      <MarketName market={chosen.market} />
                    </div>
                    {chosen.market.priceScope && <span className="price-scope">{chosen.market.priceScope}</span>}
                  </div> : <span className="badge warning">Kein aktueller Preisvorschlag</span>}
                </div>
                {chosen && <div className="chosen-product">
                  <span className="product-description">
                    <strong className="actual-product-name">{chosen.product.brand && !chosen.product.name.toLowerCase().includes(chosen.product.brand.toLowerCase()) ? `${chosen.product.brand} · ` : ""}{chosen.product.name}</strong>
                    <span className="comparison-status">
                      {STATUS_LABEL[chosen.status]} · {chosen.product.soldByWeight
                        ? `Lose Ware · geschätzt für ${purchaseQuantityLabel(chosen.product, comparison.item.count, desired)}`
                        : desired
                          ? `${chosen.packsNeeded} × ${quantityLabel(chosen.product)} (${euro(chosen.product.price)}/Packung)`
                          : quantityLabel(chosen.product)}
                    </span>
                    <ProductTags tags={chosenTags} />
                  </span>
                  <strong>{unitPriceLabel(chosen.product)}</strong>
                </div>}
                {chosen?.lowerUnitPriceAlternative && desired && <p className="inline-note">
                  Günstiger für {formatAmount(desired.quantity, desired.unit)}: Eine größere Packung ({quantityLabel(chosen.lowerUnitPriceAlternative)}, {unitPriceLabel(chosen.lowerUnitPriceAlternative)}) wäre pro {baseLabel(chosen.lowerUnitPriceAlternative.unit)} billiger, kostet für diese Menge aber mehr.
                </p>}
                {comparison.tiedWith.length > 0 && <p className="inline-note">Gleicher {desired ? "Einkaufspreis" : "Grundpreis"} auch bei {comparison.tiedWith.map((id) => selected.find((m) => m.id === id)?.name).join(", ")}.</p>}
                <details><summary>Alle {selected.length} Märkte & Produktdetails <span aria-hidden="true">＋</span></summary><div className="offers">{selected.map((market) => {
                  const offer = comparison.offers.get(market.id);
                  const valid = offer && usableForSuggestion(offer.freshness) && priceValid(offer.product, now);
                  const explanation = offer ? offerPriceMessage(offer.product, offer.freshness, now) : null;
                  return <div className={`offer ${chosen?.market.id === market.id ? "is-chosen" : ""}`} key={market.id}>
                    <div className="offer-market">
                      <MarketName market={market} />
                      {chosen?.market.id === market.id && <span className="badge">Ausgewählt</span>}
                      {market.priceScope && <span className="price-scope">{market.priceScope}</span>}
                    </div>
                    {offer ? <>
                      <div className="offer-product">
                        <strong>{offer.product.brand && !offer.product.name.toLowerCase().includes(offer.product.brand.toLowerCase()) ? `${offer.product.brand} · ` : ""}{offer.product.name}</strong>
                        <ProductTags tags={productAttributeTags(offer.product)} />
                      </div>
                      <div className="offer-price">
                        <strong>{euro(desired ? offer.purchaseTotal : offer.product.price)}</strong>
                        {desired && !offer.product.soldByWeight && <span>{offer.packsNeeded} × {euro(offer.product.price)}</span>}
                        <span>{unitPriceLabel(offer.product)}</span>
                        <button className="small-button" disabled={!valid || comparison.chosen === market.id} onClick={() => updateItem(comparison.item.id, { marketOverride: market.id })}>{!valid ? "Nicht empfohlen" : comparison.chosen === market.id ? "Gewählt" : "Hier kaufen"}</button>
                      </div>
                      <div className="offer-information">
                        <OfferDetails offer={offer} desired={desired} />
                        {explanation && <p className="price-explanation">{explanation}</p>}
                        {marketMeta(market)?.lastError && <p className="price-explanation">Die letzte Preisaktualisierung ist fehlgeschlagen. Hier steht der zuletzt gespeicherte Preis; seine Gültigkeit wird weiterhin geprüft.</p>}
                      </div>
                    </> : <p className="price-explanation missing-gap">{missingOfferMessage(market, comparison.missing.get(market.id), { ...marketMeta(market), now, loading: !indexLoaded || !!market.dataKey && loadingKeys.has(market.dataKey), loadFailed: marketLoadFailed(market) })}</p>}
                  </div>;
                })}</div></details>
                {comparison.item.marketOverride && <button className="text-button reset-choice" onClick={() => updateItem(comparison.item.id, { marketOverride: undefined })}>Automatisch auswählen</button>}
              </article>;
            })}</div>
            <div className="bottom-action"><p className="muted">{split.unassigned.length ? `${split.unassigned.length} ${split.unassigned.length === 1 ? "Eintrag" : "Einträge"} ohne aktuellen Preisvorschlag.` : "Für alle Einträge gibt es einen Vorschlag."}</p><button className="primary" disabled={loading || !selected.length} onClick={() => changeView("split")}>Einkauf aufteilen →</button></div>
          </>}
        </>}

        {view === "split" && <div className="content-grid">
          <div className="split-groups">{split.groups.map((group) => <section className="panel split-panel" key={group.market.id} aria-label={`Einkauf bei ${group.market.name}`}>
            <div className="section-heading">
              <div className="split-market-head">
                <MarketName market={group.market} />
                {group.market.priceScope && <span className="price-scope">{group.market.priceScope}</span>}
              </div>
              <strong>{euro(group.total)}</strong>
            </div>
            <ul className="split-items">{group.entries.map(({ comparison, offer, total }) => <li key={comparison.item.id} className={comparison.item.checked ? "checked" : ""}><label className="check-target"><input type="checkbox" aria-label={`${comparison.item.term} bei ${group.market.name} abhaken`} checked={!!comparison.item.checked} onChange={(event) => checkItem(comparison.item.id, event)} /></label><div><strong>{purchaseQuantityLabel(offer.product, comparison.item.count, comparison.desiredQuantity)} {comparison.desiredQuantity ? parseDesiredQuery(comparison.item.term).searchTerm : comparison.item.term}</strong><span>{offer.product.brand && !offer.product.name.toLowerCase().includes(offer.product.brand.toLowerCase()) ? `${offer.product.brand} · ` : ""}{offer.product.name} · {offer.product.soldByWeight ? `Lose Ware · geschätzt für ${purchaseQuantityLabel(offer.product, comparison.item.count, comparison.desiredQuantity)}` : comparison.desiredQuantity ? `${offer.packsNeeded} × ${quantityLabel(offer.product)}` : quantityLabel(offer.product)}</span><span>Erfasst: {formatDateTime(offer.fetchedAt)}</span></div><strong>{euro(total)}</strong></li>)}</ul>
          </section>)}
          {split.unassigned.length > 0 && <section className="panel unassigned"><h2>Noch offen – ohne aktuellen Preisvorschlag</h2><p>Ein Preis fehlt, ist nicht mehr gültig oder passt nicht zum gewünschten Produkt. Die Gründe je Markt stehen im Preisvergleich. Die Einträge bleiben auf deiner Liste; die Produkte können vor Ort trotzdem erhältlich sein.</p><ul>{split.unassigned.map((c) => <li key={c.item.id}><label className="check-target"><input type="checkbox" checked={!!c.item.checked} aria-label={`${c.item.term} abhaken`} onChange={(event) => checkItem(c.item.id, event)} /></label><span>{purchaseQuantityLabel(c.offers.values().next().value?.product, c.item.count, c.desiredQuantity)} {c.desiredQuantity ? parseDesiredQuery(c.item.term).searchTerm : c.item.term}</span></li>)}</ul></section>}
          {!list.items.length && <div className="panel empty-state"><h2>Noch nichts zum Aufteilen.</h2><button className="primary" onClick={() => changeView("list")}>Liste erstellen →</button></div>}
          </div>
          <aside className="summary-panel">
            <span className="summary-icon" aria-hidden="true">✓</span>
            <h2>Bereit für<br />deinen Einkauf.</h2>
            <div className="summary-row"><span>Zugeordnete Märkte</span><strong>{split.groups.length}</strong></div>
            <div className="summary-row"><span>Erledigt</span><strong>{checked} von {list.items.length}</strong></div>
            <div className="total-row"><span>Geschätzte {split.unassigned.length ? "Teilsumme" : "Summe"}</span><strong>{euro(split.total)}</strong></div>

            {split.groups.length > 1 && singleMarket.bestFull && <div className="tradeoff-box">
              {singleMarket.bestFull.extraCost > 0 ? <>
                <strong>Alles bei {singleMarket.bestFull.market.name} kostet nur {euro(singleMarket.bestFull.extraCost)} mehr</strong>
                <p>{euro(singleMarket.bestFull.total)} statt {euro(split.total)} – du sparst dir {split.groups.length - 1} {split.groups.length - 1 === 1 ? "weiteren Markt" : "weitere Märkte"}.</p>
              </> : <>
                <strong>Alles bei {singleMarket.bestFull.market.name} ist genauso günstig</strong>
                <p>{euro(singleMarket.bestFull.total)} – kein zweiter Weg nötig.</p>
              </>}
              <button className="small-button" aria-label={`Diesen Markt wählen: alle Produkte bei ${singleMarket.bestFull.market.name} kaufen`} onClick={() => chooseSingleMarket(singleMarket.bestFull!.market.id)}>Diesen Markt wählen</button>
            </div>}
            {split.groups.length > 1 && !singleMarket.bestFull && singleMarket.bestPartial && <div className="tradeoff-box">
              <strong>Kein einzelner Markt deckt alle {singleMarket.assignedCount} Artikel ab</strong>
              <p>Höchste Abdeckung in den Daten: {singleMarket.bestPartial.market.name} mit {singleMarket.bestPartial.coveredCount} von {singleMarket.assignedCount} Artikeln ({euro(singleMarket.bestPartial.total)}).</p>
            </div>}
            {hasManualOverrides && <button className="text-button" onClick={resetOverrides}>Automatisch aufteilen</button>}

            <p className="summary-footnote">{split.unassigned.length > 0 && `${split.unassigned.length} ${split.unassigned.length === 1 ? "Eintrag ohne aktuellen Preisvorschlag ist" : "Einträge ohne aktuellen Preisvorschlag sind"} nicht enthalten. `}Ganze Packungen; lose Ware mit geschätztem Gewicht. Der tatsächliche Preis richtet sich nach dem gewogenen Gewicht. Unterschiedliche Produkte. Online-Preise können vom Filialpreis abweichen. Pfand ist nicht vereinheitlicht und kann hinzukommen.</p>
            {checked > 0 && <button className="text-button" onClick={resetChecks}>Alle Haken zurücksetzen</button>}
            <button className="secondary wide" onClick={() => changeView("compare")}>Vergleich ansehen</button>
          </aside>
        </div>}

        {showInfo && <section className="panel data-info" id="data-info" aria-labelledby="data-title">
          <div className="section-heading"><h2 id="data-title">Daten, Überwachung & Hinweise</h2><button className="icon-button" aria-label="Datenhinweise schließen" onClick={() => setShowInfo(false)}>×</button></div>
          <p>Dies ist ein Prototyp mit öffentlich abrufbaren Online-Preisen. Ein Filialbezug ist nur bei ausdrücklich benannten Wiener Referenzfilialen geprüft. Preise und Verfügbarkeit sind Momentaufnahmen und können vor Ort abweichen. Fehlende Treffer bedeuten <strong>nicht</strong>, dass ein Produkt im Markt nicht erhältlich ist.</p>
          <p>Preise bis 48 Stunden gelten als aktuell, bis sieben Tage als älter. Nur aktuelle Preise innerhalb ihres Gültigkeitszeitraums werden im Vergleich und in der Einkaufssumme verwendet.</p>

          <h3 className="monitor-heading">Preisaktualisierung & Überwachung</h3>
          {storeIndex && <p className="muted monitor-sub">Indexstand: {formatDateTime(storeIndex.generatedAt)}</p>}
          <div className="source-list">{MARKETS.filter((m) => m.dataKey).map((m) => {
            const entry = storeIndex?.stores.get(m.dataKey!);
            const store = data.get(m.dataKey!);
            const fetchedAt = store?.fetchedAt ?? entry?.fetchedAt;
            const count = store?.products.length ?? entry?.count ?? 0;
            const hasValid = store ? store.products.some((p) => priceValid(p, now)) : entry ? indexHasValidPrices(entry, now) : false;
            const fresh = fetchedAt ? freshness(fetchedAt, now) : "veraltet";
            const drop = entry ? countDropPercent(entry) : null;
            const fileFailed = marketLoadFailed(m);
            const ok = fetchedAt && usableForSuggestion(fresh) && hasValid && !entry?.lastError && drop === null && !fileFailed;
            return <div key={m.id} className={`monitor-card ${ok ? "" : "has-warning"}`}>
              <div className="monitor-top">
                <strong><MarketName market={m} /></strong>
                <span className={`badge ${ok ? "" : "warning"}`}>
                  {fileFailed ? "Preisdatei nicht geladen" : !fetchedAt ? "Keine Daten" : entry?.lastError ? "Aktualisierung fehlgeschlagen" : !usableForSuggestion(fresh) ? "Preisstand nicht aktuell" : !hasValid ? "Keine derzeit gültigen Preise" : drop !== null ? `Weniger Preisdaten (${drop} %)` : "Aktuell"}
                </span>
              </div>
              {m.priceScope && <span className="price-scope">{m.priceScope}</span>}
              <p>{store?.source ?? entry?.source ?? "Keine Daten geladen."}</p>
              {fileFailed && <p className="price-explanation">{missingOfferMessage(m, "keine-daten", { loadFailed: true })}</p>}
              {fetchedAt && <small>
                Letzter erfolgreicher Abruf: <strong>{formatDateTime(fetchedAt)}</strong> · {count.toLocaleString("de-AT")} gespeicherte Artikel
                {entry?.previousCount !== undefined && entry.previousCount !== count ? ` (vorher ${entry.previousCount.toLocaleString("de-AT")})` : ""}
              </small>}
              {entry?.lastError && <><p className="price-explanation">Die letzte Preisaktualisierung ist fehlgeschlagen. Der letzte gespeicherte Stand bleibt sichtbar; empfohlen werden weiterhin nur aktuelle, gültige Preise.</p><details><summary>Fehlerdetails anzeigen</summary><small className="monitor-error">Letzter Versuch ({entry.lastAttemptAt ? formatDateTime(entry.lastAttemptAt) : "zuletzt"}): {entry.lastError}</small></details></>}
            </div>;
          })}</div>

          <p>SPAR-Produktweltpreise werden lokal abgerufen und gelten laut Quelle nur bis zum Tagesende; zusätzlich prüfen wir das Importdatum des Quellpreises. HOFER-, LIDL- und BILLA-PLUS-Abholpreise sind für den Vergleich ebenfalls nur für den geprüften Tag freigegeben. Ohne erneute Prüfung bleiben die Artikel auf deiner Liste, erhalten aber keinen Preisvorschlag.</p>
          <p><a href="https://shop.billa.at" target="_blank" rel="noreferrer">BILLA Online-Shop ↗</a> · <a href="https://www.penny.at" target="_blank" rel="noreferrer">PENNY Website ↗</a> · <a href="https://www.hofer.at/produkte" target="_blank" rel="noreferrer">HOFER Produkte ↗</a> · <a href="https://www.lidl.at/c/essen-trinken/s10068374" target="_blank" rel="noreferrer">LIDL Lebensmittel ↗</a> · <a href="https://www.dm.at/ernaehrung" target="_blank" rel="noreferrer">dm Österreich ↗</a> · <a href="https://www.bipa.at/c/ernaehrung" target="_blank" rel="noreferrer">BIPA Österreich ↗</a> · <a href="https://www.spar.at/service/produktwelt-faq" target="_blank" rel="noreferrer">SPAR Produktwelt & Hinweise ↗</a> · <a href="https://heisse-preise.io" target="_blank" rel="noreferrer">Heisse Preise ↗</a></p>
          <p>Die Daten werden als Dateien mit der Webapp ausgeliefert. Im Browser werden keine Livepreise aus den Shops abgefragt. Für die Weiterveröffentlichung der Preisdaten ist keine Lizenz bestätigt. Listen und Marktauswahl bleiben in diesem Browser.</p>
          {!loading && selectedKeys.some((k) => !data.has(k)) && <button className="secondary" onClick={() => window.location.reload()}>Preisdaten erneut laden</button>}
        </section>}
        <footer className="page-footer"><span>Ein bisschen Planung. Ein besserer Einkauf.</span><button className="text-button" onClick={() => { setShowInfo(true); window.setTimeout(() => document.getElementById("data-info")?.scrollIntoView({ behavior: "instant", block: "start" }), 0); }}>Preisstand & Überwachung ↗</button></footer>
      </main>
    </div>
  </div>;
}
