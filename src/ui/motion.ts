export type View = "markets" | "list" | "compare" | "split";
export const MOTION_MS = 380;
const EASE_OUT = "cubic-bezier(.22, 1, .36, 1)";
export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A skipped browser transition still invokes its update callback: only the latest request may commit. */
export function createViewNavigation(initial: View, commit: (next: View) => void) {
  let shown = initial;
  let target = initial;
  let request = 0;
  let active: ViewTransition | undefined;
  let entrance: Animation | undefined;
  function stopMotion() {
    active?.skipTransition();
    entrance?.cancel();
  }
  return {
    navigate(next: View, withMotion = true) {
      if (next === target) return;
      target = next;
      const id = ++request;
      stopMotion();
      const update = () => {
        if (id !== request || next === shown) return;
        shown = next;
        commit(next);
      };
      if (next === shown || reducedMotion() || !withMotion) { update(); return; }
      if (typeof document.startViewTransition === "function") {
        try {
          const transition = document.startViewTransition(update);
          active = transition;
          void transition.ready.catch(() => undefined);
          void transition.finished.catch(update).finally(() => { if (active === transition) active = undefined; });
          return;
        } catch { /* Animation failure must not block navigation. */ }
      }
      update();
      entrance = document.getElementById("content")?.animate?.(
        [{ opacity: 0, transform: "translateY(3px) scale(.98)" }, { opacity: 1, transform: "translateY(0) scale(1)" }],
        { duration: MOTION_MS, easing: EASE_OUT },
      );
      void entrance?.finished.catch(() => undefined);
    },
    stopMotion,
    dispose() { ++request; stopMotion(); },
  };
}

export function particleFeedback(input: HTMLInputElement) {
  if (reducedMotion() || !input.animate) return;
  const host = input.closest(".check-target");
  if (!host) return;
  host.querySelector(".check-burst")?.remove();
  const burst = document.createElement("span");
  burst.className = "check-burst";
  burst.setAttribute("aria-hidden", "true");
  const offsets = [[0, -20], [17, -10], [17, 10], [0, 20], [-17, 10], [-17, -10]];
  const animations = offsets.map(([x, y], i) => {
    const dot = document.createElement("i");
    dot.style.backgroundColor = i % 2 ? "#6c9579" : "#1f6f50";
    burst.append(dot);
    return { dot, x, y };
  });
  host.append(burst);
  void Promise.allSettled(animations.map(({ dot, x, y }) => dot.animate([
    { opacity: 0, transform: "translate(-50%, -50%) scale(.6)" },
    { opacity: 1, offset: .15 },
    { opacity: 0, transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(.2)` },
  ], { duration: 420, easing: EASE_OUT }).finished)).then(() => burst.remove());
}

export function scrollBoundary(top: number, height: number, viewport: number, delta: number): "top" | "bottom" | null {
  if (height <= viewport + 1 || !delta) return null;
  if (delta < 0 && top <= 1) return "top";
  if (delta > 0 && top + viewport >= height - 1) return "bottom";
  return null;
}

/** Native touch/Apple overscroll is left alone. Other mouse-wheel desktops get a stationary edge light. */
export function setupScrollFeedback() {
  if (/Mac|iPhone|iPad|iPod/.test(navigator.platform) || navigator.maxTouchPoints > 0) return () => {};
  let animation: Animation | undefined;
  let last = -Infinity;
  const onWheel = (event: WheelEvent) => {
    if (reducedMotion() || event.ctrlKey || event.metaKey || performance.now() - last < 350) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest("input, textarea, select, [contenteditable]")) return;
    if (window.getSelection()?.isCollapsed === false) return;
    for (let node = target; node && node !== document.body; node = node.parentElement) {
      if (/(auto|scroll)/.test(getComputedStyle(node).overflowY) && node.scrollHeight > node.clientHeight + 1) return;
    }
    const root = document.scrollingElement;
    if (!root) return;
    const edge = scrollBoundary(root.scrollTop, root.scrollHeight, root.clientHeight, event.deltaY);
    const element = document.getElementById("scroll-edge");
    if (!edge || !element?.animate) return;
    last = performance.now();
    element.dataset.edge = edge;
    animation?.cancel();
    animation = element.animate([{ opacity: 0 }, { opacity: .5, offset: .2 }, { opacity: 0 }], { duration: 280, easing: EASE_OUT });
    void animation.finished.catch(() => undefined);
  };
  window.addEventListener("wheel", onWheel, { passive: true });
  return () => { window.removeEventListener("wheel", onWheel); animation?.cancel(); };
}
