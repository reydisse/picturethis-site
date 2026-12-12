// Gallery page: category chips and the photo viewer. Without JavaScript every photo shows,
// the chips stay hidden and each tile is a plain button that does nothing.
const root = document.querySelector<HTMLElement>("[data-pt-gal]");

if (root) {
  const chipsBox = root.querySelector<HTMLElement>("[data-gal-chips]")!;
  const chips = [...root.querySelectorAll<HTMLButtonElement>(".pt-gal-chip")];
  const status = root.querySelector<HTMLElement>("[data-gal-status]")!;
  const grid = root.querySelector<HTMLElement>("[data-gal-grid]")!;
  const items = [...grid.querySelectorAll<HTMLLIElement>(".pt-gal-ph")];
  const empty = root.querySelector<HTMLElement>("[data-gal-empty]")!;
  const emptyName = root.querySelector<HTMLElement>("[data-gal-empty-name]")!;
  const lb = root.querySelector<HTMLDialogElement>("[data-gal-lb]")!;
  const lbImg = lb.querySelector<HTMLImageElement>("[data-lb-img]")!;
  const total = items.length;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const plural = (n: number) => `${n} photo${n === 1 ? "" : "s"}`;

  root.classList.add("is-js");
  chipsBox.hidden = false;

  // Tiles: shimmer until the photo arrives; a failed photo offers a retry instead of the viewer.
  for (const li of items) {
    const img = li.querySelector("img")!;
    const done = () => li.classList.toggle("is-loaded", img.naturalWidth > 0);
    if (img.complete) { done(); if (img.naturalWidth === 0 && img.currentSrc) li.classList.add("is-failed"); }
    img.addEventListener("load", () => { li.classList.remove("is-failed"); done(); });
    img.addEventListener("error", () => { li.classList.add("is-failed", "is-loaded"); });
  }

  // Filtering
  let current = "all";
  const visible = () => items.filter((li) => !li.hidden);

  function applyFilter(cat: string, opts: { animate?: boolean; url?: boolean } = {}) {
    if (!chips.some((c) => c.dataset.cat === cat)) cat = "all";
    current = cat;
    let shown = 0;
    for (const li of items) {
      li.hidden = cat !== "all" && li.dataset.cat !== cat;
      if (!li.hidden) shown++;
    }
    const chip = chips.find((c) => c.dataset.cat === cat)!;
    chips.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
    const label = chip.dataset.label || "";
    grid.classList.toggle("is-filtered", cat !== "all");
    grid.hidden = shown === 0;
    empty.hidden = shown !== 0;
    emptyName.textContent = label.toLowerCase().replace(/&/g, "and");
    status.textContent = cat === "all" ? plural(total) : shown === 0 ? `No photos in ${label}` : `Showing ${shown} of ${plural(total)} in ${label}`;
    if (opts.animate && !reduced.matches) {
      grid.classList.remove("is-fading");
      void grid.offsetWidth;
      grid.classList.add("is-fading");
    }
    if (opts.url) {
      const url = new URL(location.href);
      if (cat === "all") url.searchParams.delete("category"); else url.searchParams.set("category", cat);
      history.replaceState(history.state, "", url);
    }
  }

  chips.forEach((c) => c.addEventListener("click", () => applyFilter(c.dataset.cat || "all", { animate: true, url: true })));
  root.querySelector("[data-gal-reset]")!.addEventListener("click", () => {
    applyFilter("all", { animate: true, url: true });
    chips[0].focus();
  });
  applyFilter(new URLSearchParams(location.search).get("category") || "all");

  // Photo viewer
  let list: HTMLLIElement[] = [];
  let index = 0;
  let opener: HTMLElement | null = null;

  function tileOf(li: HTMLLIElement) { return li.querySelector<HTMLButtonElement>(".pt-gal-tile")!; }

  function show(i: number) {
    index = (i + list.length) % list.length;
    const d = tileOf(list[index]).dataset;
    lbImg.src = d.src || "";
    lbImg.alt = d.alt || "";
    lb.querySelector("[data-lb-i]")!.textContent = String(index + 1);
    lb.querySelector("[data-lb-n]")!.textContent = String(list.length);
    lb.querySelectorAll("[data-lb-cat]").forEach((el) => (el.textContent = d.catLabel || ""));
    lb.querySelector("[data-lb-cap]")!.textContent = d.caption || "";
    lb.querySelector("[data-lb-prov]")!.textContent = d.prov || "";
    for (const n of [index - 1, index + 1]) {
      const src = tileOf(list[(n + list.length) % list.length]).dataset.src;
      if (src) new Image().src = src;
    }
  }

  grid.addEventListener("click", (event) => {
    const tile = (event.target as Element).closest<HTMLButtonElement>(".pt-gal-tile");
    if (!tile) return;
    const li = tile.closest<HTMLLIElement>(".pt-gal-ph")!;
    if (li.classList.contains("is-failed")) {
      const img = li.querySelector("img")!;
      li.classList.remove("is-failed", "is-loaded");
      img.src = `${tile.dataset.src}?retry=${Date.now()}`;
      return;
    }
    if (typeof lb.showModal !== "function") return;
    list = visible();
    opener = tile;
    show(list.indexOf(li));
    lb.showModal();
    lb.querySelector<HTMLButtonElement>("[data-lb-close]")!.focus();
  });

  lb.querySelectorAll("[data-lb-prev]").forEach((b) => b.addEventListener("click", () => show(index - 1)));
  lb.querySelectorAll("[data-lb-next]").forEach((b) => b.addEventListener("click", () => show(index + 1)));
  lb.querySelector("[data-lb-close]")!.addEventListener("click", () => lb.close());
  lb.addEventListener("close", () => { opener?.focus(); opener = null; });
  lb.addEventListener("keydown", (event) => {
    const keys: Record<string, () => void> = {
      ArrowLeft: () => show(index - 1),
      ArrowRight: () => show(index + 1),
      Home: () => show(0),
      End: () => show(list.length - 1),
    };
    const action = keys[event.key];
    if (action) { event.preventDefault(); action(); }
  });

  // Swipe, with the same 40px threshold as the older slideshow.
  const stage = lb.querySelector<HTMLElement>("[data-lb-stage]")!;
  let startX = 0;
  stage.addEventListener("touchstart", (e) => { startX = e.changedTouches[0].clientX; }, { passive: true });
  stage.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 40) show(index + (dx < 0 ? 1 : -1));
  }, { passive: true });
}
