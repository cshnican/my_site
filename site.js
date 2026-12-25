const root = document.documentElement;
const themeBtn = document.getElementById("theme-toggle");
const darkLabel = themeBtn.dataset.dark || "Dark";
const lightLabel = themeBtn.dataset.light || "Light";
if (localStorage.getItem("preview-theme") === "ink") {
  root.setAttribute("data-theme", "ink");
  themeBtn.textContent = lightLabel;
  themeBtn.setAttribute("aria-pressed", "true");
}
themeBtn.addEventListener("click", () => {
  const ink = root.getAttribute("data-theme") === "ink";
  root.setAttribute("data-theme", ink ? "paper" : "ink");
  themeBtn.textContent = ink ? darkLabel : lightLabel;
  themeBtn.setAttribute("aria-pressed", String(!ink));
  localStorage.setItem("preview-theme", ink ? "paper" : "ink");
  root.dispatchEvent(new Event("themechange"));
});

const langBtn = document.querySelector(".lang-toggle");
const langMenu = document.getElementById("lang-menu");
function closeLang() {
  langMenu.hidden = true;
  langBtn.setAttribute("aria-expanded", "false");
}
function placeLang() {
  langMenu.hidden = false;
  langMenu.style.left = "";
  langMenu.style.right = "";
  if (langMenu.getBoundingClientRect().left < 8) {
    langMenu.style.left = "0";
    langMenu.style.right = "auto";
  }
}
langBtn.addEventListener("click", () => {
  const willOpen = langMenu.hidden;
  if (willOpen) placeLang();
  else langMenu.hidden = true;
  langBtn.setAttribute("aria-expanded", String(willOpen));
});
document.addEventListener("click", (event) => {
  if (!event.target.closest(".lang")) closeLang();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeLang();
});

const menuBtn = document.getElementById("menu-toggle");
const drawer = document.getElementById("drawer");
menuBtn.addEventListener("click", () => {
  const open = drawer.classList.toggle("open");
  menuBtn.setAttribute("aria-expanded", String(open));
});
drawer.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    drawer.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
  });
});

// Email addresses are scrambled in the page. The first click fills in the real
// one, shows it, and lets the browser open it like any other email link.
document.querySelectorAll("a.mail").forEach((link) => {
  link.addEventListener("click", () => {
    if (!link.dataset.mail) return;
    const address = [...atob(link.dataset.mail)].reverse().join("");
    link.href = `mailto:${address}`;
    link.textContent = address;
    delete link.dataset.mail;
  });
});

const greeting = document.querySelector(".lede");
if (greeting && greeting.textContent.startsWith("Hi!")) {
  greeting.innerHTML = greeting.innerHTML.replace(
    "Hi!",
    '<span id="rotating-greeting">Hi!</span>'
  );
  const el = document.getElementById("rotating-greeting");
  const greetings = ["Hi", "你好", "Hola", "Γεια", "Ciao", "Halò", "Merhaba", "Salut", "Hei"];

  function lockGreetingWidth() {
    const probe = document.createElement("span");
    probe.style.visibility = "hidden";
    probe.style.position = "absolute";
    probe.style.whiteSpace = "nowrap";
    el.parentNode.insertBefore(probe, el);
    let maxWidth = 0;
    greetings.forEach((word) => {
      probe.textContent = `${word}!`;
      maxWidth = Math.max(maxWidth, probe.offsetWidth);
    });
    probe.remove();
    el.style.display = "inline-block";
    el.style.whiteSpace = "nowrap";
    el.style.width = `${maxWidth}px`;
  }

  lockGreetingWidth();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(lockGreetingWidth);
  }

  let greetingIndex = 0;
  setInterval(() => {
    greetingIndex = (greetingIndex + 1) % greetings.length;
    el.textContent = `${greetings[greetingIndex]}!`;
  }, 3000);
}

const lightbox = document.querySelector(".lightbox");
if (lightbox) {
  const preview = lightbox.querySelector("img");
  const captionBox = lightbox.querySelector(".lightbox-caption");
  const captionLabel = lightbox.querySelector(".lightbox-title");
  const placeLabel = lightbox.querySelector(".lightbox-place");
  let currentShot = null;

  function openShot(shot) {
    const image = shot.querySelector("img");
    preview.src = image.dataset.full || image.currentSrc || image.src;
    preview.alt = image.alt;
    const caption = shot.dataset.caption || "";
    const place = shot.dataset.place || "";
    captionLabel.textContent = caption;
    captionLabel.hidden = !caption;
    placeLabel.textContent = place;
    placeLabel.hidden = !place;
    captionBox.hidden = !caption && !place;
    captionBox.classList.toggle("place-only", !caption && !!place);
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    currentShot = shot;
    lightbox.querySelector("[data-close]").focus();
  }

  function closeShot() {
    if (lightbox.hidden) return;
    lightbox.hidden = true;
    preview.removeAttribute("src");
    document.body.style.overflow = "";
    if (currentShot) currentShot.focus();
    currentShot = null;
  }

  document.querySelectorAll(".shot").forEach((shot) => {
    shot.addEventListener("click", () => openShot(shot));
  });
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox || event.target.closest("[data-close]")) closeShot();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeShot();
  });
  document.querySelectorAll(".shot, .shot img, .lightbox, .lightbox img").forEach((node) => {
    node.addEventListener("contextmenu", (event) => event.preventDefault());
    node.addEventListener("dragstart", (event) => event.preventDefault());
  });
}

const mapEl = document.querySelector(".place-map");
const mapData = document.getElementById("place-map-data");
if (mapEl && mapData && window.L && window.WORLD_MAP) {
  const pins = JSON.parse(mapData.textContent);
  const map = L.map(mapEl, {
    scrollWheelZoom: false,
    minZoom: 0,
    maxZoom: 7,
    zoomSnap: 0.25,
    maxBounds: [[-75, -200], [86, 200]],
  });
  // The map is drawn from our own world-map.js, so no tile server can block it.
  // site.css colors it, which lets it follow the light and dark themes.
  const shapes = { interactive: false, renderer: L.svg({ padding: 0.5 }) };
  L.polygon(window.WORLD_MAP.land, {
    ...shapes,
    className: "map-land",
    attribution: '<a href="https://www.naturalearthdata.com">Natural Earth</a>',
  }).addTo(map);
  L.polyline(window.WORLD_MAP.borders, { ...shapes, className: "map-border" }).addTo(map);
  const markers = L.featureGroup();
  pins.forEach((pin) => {
    const marker = L.marker([pin.lat, pin.lon], {
      icon: L.divIcon({
        className: "pin",
        iconSize: [6, 6],
        iconAnchor: [3, 3],
        tooltipAnchor: [0, -4],
      }),
      alt: pin.name,
      keyboard: true,
    });
    const label = document.createElement("span");
    label.textContent = pin.name;
    marker.bindTooltip(label, { direction: "top", className: "pin-tip", opacity: 1 });
    marker.on("add", () => {
      const el = marker.getElement();
      if (el) el.setAttribute("aria-label", pin.name);
    });
    markers.addLayer(marker);
  });
  map.addLayer(markers);
  if (pins.length) map.fitBounds(markers.getBounds().pad(0.18), { padding: [24, 24] });
}

const papers = [...document.querySelectorAll(".paper[data-tags]")];
document.querySelectorAll("[data-filter]").forEach((button) => {
  button.addEventListener("click", () => {
    const filter = button.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach((other) => {
      other.setAttribute("aria-pressed", String(other === button));
    });
    papers.forEach((paper) => {
      const tags = (paper.dataset.tags || "").split(" ").filter(Boolean);
      paper.hidden = filter !== "all" && !tags.includes(filter);
    });
  });
});

function make(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

// The interactive language map on the Research page. Its data come from
// languages-map.js, which research_figures/make_figures.py writes. Without
// that file or without JavaScript, the page shows the static picture.
const languageFigure = document.querySelector("figure.languages-map");
if (languageFigure && window.LANGUAGE_MAP) startLanguageMap(languageFigure, window.LANGUAGE_MAP);

function startLanguageMap(figure, data) {
  const named = data.styles.length; // the largest families, each with its own color
  const MAX_ZOOM = 16;
  const languages = data.languages.map(([name, family, x, y, isolate]) => ({ name, family, x, y, isolate }));
  const total = languages.length;
  const land = new Path2D(data.land);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  const canvas = make("canvas", { tabIndex: 0 });
  canvas.setAttribute("role", "application");
  canvas.setAttribute(
    "aria-label",
    `Interactive world map of ${total} languages. Use the left and right arrow keys to move between languages, plus and minus to zoom.`
  );
  const tip = make("div", { className: "map-tip", hidden: true });
  const zoomIn = make("button", { type: "button", textContent: "+", ariaLabel: "Zoom in" });
  const zoomOut = make("button", { type: "button", textContent: "−", ariaLabel: "Zoom out" });
  const stage = make("div", { className: "map-stage" }, canvas, tip, make("div", { className: "map-zoom" }, zoomIn, zoomOut));
  const status = make("p", { className: "map-status" });
  status.setAttribute("aria-live", "polite");
  const spoken = make("p", { className: "map-spoken" });
  spoken.setAttribute("aria-live", "polite");
  const reset = make("button", { type: "button", className: "map-reset", textContent: "Show all", hidden: true });
  const key = make("div", { className: "map-key" });
  key.setAttribute("role", "group");
  key.setAttribute("aria-label", "Filter by language family");

  // --- The view: a language at (x, y) is drawn at (x * scale + left, y * scale + top)

  let width = 0;
  let height = 0;
  let fit = 1;
  let view = { zoom: 1, x: data.width / 2, y: data.height / 2 };
  let filter = null;
  let active = null;
  let frame = 0;
  let flight = 0;
  const shown = (language) => !filter || filter.test(language);
  const scale = () => fit * view.zoom;
  const toScreen = (p) => [(p.x - view.x) * scale() + width / 2, (p.y - view.y) * scale() + height / 2];

  function setView(next) {
    const zoom = Math.min(MAX_ZOOM, Math.max(1, next.zoom));
    const halfW = width / 2 / (fit * zoom);
    const halfH = height / 2 / (fit * zoom);
    const clamp = (value, half, size) => (half * 2 >= size ? size / 2 : Math.min(size - half, Math.max(half, value)));
    view = { zoom, x: clamp(next.x, halfW, data.width), y: clamp(next.y, halfH, data.height) };
    // At full size a finger scrolls the page; once zoomed in, it moves the map.
    canvas.style.touchAction = zoom > 1 ? "none" : "pan-y";
    canvas.classList.toggle("zoomed", zoom > 1);
    zoomOut.disabled = zoom <= 1;
    zoomIn.disabled = zoom >= MAX_ZOOM;
    updateReset();
    redraw();
  }

  function zoomAt(factor, px = width / 2, py = height / 2, from = view) {
    const zoom = Math.min(MAX_ZOOM, Math.max(1, from.zoom * factor));
    const shift = 1 / (fit * from.zoom) - 1 / (fit * zoom);
    return { zoom, x: from.x + (px - width / 2) * shift, y: from.y + (py - height / 2) * shift };
  }

  function fly(target) {
    cancelAnimationFrame(flight);
    if (calm.matches) return setView(target);
    const start = view;
    const began = performance.now();
    const step = (now) => {
      const t = Math.min(1, Math.max(0, (now - began) / 650));
      const ease = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
      const zoom = start.zoom * (target.zoom / start.zoom) ** ease;
      // Moving in step with the zoom keeps the flight straight on screen.
      const along = target.zoom === start.zoom ? ease : (1 / start.zoom - 1 / zoom) / (1 / start.zoom - 1 / target.zoom);
      setView({ zoom, x: start.x + (target.x - start.x) * along, y: start.y + (target.y - start.y) * along });
      if (t < 1) flight = requestAnimationFrame(step);
    };
    flight = requestAnimationFrame(step);
  }

  function flyToShown() {
    const group = languages.filter(shown);
    const xs = group.map((l) => l.x);
    const ys = group.map((l) => l.y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const room = 56; // pixels left free around the outermost dots
    const zoom = Math.min((width - room * 2) / (x1 - x0 || 1), (height - room * 2) / (y1 - y0 || 1)) / fit;
    fly({ zoom: Math.min(8, Math.max(1, zoom)), x: (x0 + x1) / 2, y: (y0 + y1) / 2 });
  }

  // --- Drawing

  function outline(ctx, shape, x, y, r) {
    ctx.beginPath();
    if (shape === "o") ctx.arc(x, y, r, 0, Math.PI * 2);
    else if (shape === "s") ctx.rect(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8);
    else {
      const points = shape === "^" ? [[0, -1.15], [1.1, 0.85], [-1.1, 0.85]] : [[0, -1.25], [1.25, 0], [0, 1.25], [-1.25, 0]];
      points.forEach(([dx, dy], i) => ctx[i ? "lineTo" : "moveTo"](x + dx * r, y + dy * r));
      ctx.closePath();
    }
  }

  const dark = () => root.getAttribute("data-theme") === "ink";
  const colorOf = (family) =>
    family < named ? data.styles[family][dark() ? "dark" : "light"] : data.themes[dark() ? "dark" : "light"].cloud;
  const shapeOf = (family) => (family < named ? data.styles[family].shape : "o");
  const radius = () => Math.min(7, (width < 560 ? 2.3 : 3.7) * view.zoom ** 0.3);

  function redraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function draw() {
    frame = 0;
    const ctx = canvas.getContext("2d");
    const ratio = canvas.width / width;
    const colors = data.themes[dark() ? "dark" : "light"];
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.translate(width / 2 - view.x * scale(), height / 2 - view.y * scale());
    ctx.scale(scale() / 10, scale() / 10); // the outline is in tenths of a unit
    ctx.fillStyle = colors.land;
    ctx.fill(land, "evenodd");
    ctx.restore();

    const r = radius();
    const dot = (language, size = r) => {
      const [x, y] = toScreen(language);
      if (x < -20 || y < -20 || x > width + 20 || y > height + 20) return;
      outline(ctx, shapeOf(language.family), x, y, language.family < named ? size : size * 0.87);
      ctx.fillStyle = colorOf(language.family);
      ctx.fill();
      ctx.stroke();
    };
    ctx.lineWidth = width < 560 ? 0.5 : 0.9;
    ctx.strokeStyle = colors.bg;
    if (filter) {
      ctx.globalAlpha = 0.16;
      drawOrder.filter((l) => !shown(l)).forEach((l) => dot(l));
      ctx.globalAlpha = 1;
    }
    drawOrder.filter(shown).forEach((l) => dot(l));
    if (active) {
      ctx.lineWidth = 2;
      ctx.strokeStyle = colors.ink;
      dot(active, r + 2.5);
    }
    placeTip();
  }
  // Grey dots go underneath, as in the static picture.
  const drawOrder = [...languages.filter((l) => l.family >= named), ...languages.filter((l) => l.family < named)];

  // --- Names

  function placeTip() {
    tip.hidden = !active;
    if (!active) return;
    const [x, y] = toScreen(active);
    const half = tip.offsetWidth / 2;
    const above = y - tip.offsetHeight - 14;
    tip.style.left = `${Math.min(width - half - 4, Math.max(half + 4, x))}px`;
    tip.style.top = `${above < 0 ? y + 14 : above}px`;
  }

  function setActive(language) {
    if (language === active) return;
    active = language;
    if (active) {
      const family = active.isolate ? "Language isolate" : data.families[active.family][0];
      tip.replaceChildren(make("strong", { textContent: active.name }), make("span", { textContent: family }));
    }
    redraw();
  }

  function nearest(px, py, reach) {
    let best = null;
    let bestDistance = reach ** 2;
    languages.forEach((language) => {
      if (!shown(language)) return;
      const [x, y] = toScreen(language);
      const distance = (x - px) ** 2 + (y - py) ** 2;
      if (distance <= bestDistance) [best, bestDistance] = [language, distance];
    });
    return best;
  }

  // --- Mouse, touch and keyboard

  const pointers = new Map();
  let gesture = null;
  const place = (event) => {
    const box = canvas.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  };
  function startGesture() {
    const points = [...pointers.values()];
    gesture = { view, points, moved: gesture ? gesture.moved || points.length > 1 : false };
  }
  canvas.addEventListener("pointerdown", (event) => {
    if (event.button) return;
    cancelAnimationFrame(flight);
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, place(event));
    if (pointers.size === 1) gesture = null;
    startGesture();
  });
  canvas.addEventListener("pointermove", (event) => {
    const at = place(event);
    if (!pointers.has(event.pointerId)) {
      if (event.pointerType === "mouse") setActive(nearest(...at, 12));
      return;
    }
    pointers.set(event.pointerId, at);
    const now = [...pointers.values()];
    const [a, b] = gesture.points;
    if (now.length > 1) {
      const gap = ([p, q]) => Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
      const middle = ([p, q]) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      const [from, to] = [middle([a, b]), middle(now)];
      const next = zoomAt(gap(now) / gap([a, b]), ...from, gesture.view);
      setView({ ...next, x: next.x - (to[0] - from[0]) / (fit * next.zoom), y: next.y - (to[1] - from[1]) / (fit * next.zoom) });
      return;
    }
    const [dx, dy] = [at[0] - a[0], at[1] - a[1]];
    if (!gesture.moved && Math.hypot(dx, dy) < 5) return;
    gesture.moved = true;
    canvas.classList.add("dragging");
    const from = gesture.view;
    setView({ zoom: from.zoom, x: from.x - dx / (fit * from.zoom), y: from.y - dy / (fit * from.zoom) });
  });
  function endGesture(event) {
    if (!pointers.delete(event.pointerId)) return;
    canvas.classList.remove("dragging");
    if (pointers.size) return startGesture();
    if (event.type === "pointerup" && !gesture.moved) {
      setActive(nearest(...place(event), event.pointerType === "mouse" ? 12 : 22));
    }
  }
  canvas.addEventListener("pointerup", endGesture);
  canvas.addEventListener("pointercancel", endGesture);
  canvas.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse" && !pointers.size) setActive(null);
  });
  canvas.addEventListener("dblclick", (event) => fly(zoomAt(2, ...place(event))));
  // Plain scrolling moves the page. A trackpad pinch arrives as Ctrl + wheel.
  canvas.addEventListener(
    "wheel",
    (event) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      cancelAnimationFrame(flight);
      const pixels = event.deltaMode ? event.deltaY * 16 : event.deltaY;
      setView(zoomAt(Math.exp(-Math.max(-60, Math.min(60, pixels)) * 0.01), ...place(event)));
    },
    { passive: false }
  );
  const westToEast = [...languages].sort((p, q) => p.x - q.x || p.y - q.y);
  canvas.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === "+" || event.key === "=") fly(zoomAt(2));
    else if (event.key === "-") fly(zoomAt(0.5));
    else if (event.key === "Escape") setActive(null);
    else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      const list = westToEast.filter(shown);
      const step = event.key === "ArrowRight" ? 1 : -1;
      const next = active ? list.indexOf(active) + step : step > 0 ? 0 : list.length - 1;
      setActive(list[(next + list.length) % list.length]);
      spoken.textContent = [...tip.children].map((part) => part.textContent).join(", ");
      const [x, y] = toScreen(active);
      if (x < 20 || y < 20 || x > width - 20 || y > height - 20) setView({ zoom: view.zoom, x: active.x, y: active.y });
    } else return;
    event.preventDefault();
  });
  canvas.addEventListener("blur", () => setActive(null));
  zoomIn.addEventListener("click", () => fly(zoomAt(2)));
  zoomOut.addEventListener("click", () => fly(zoomAt(0.5)));

  // --- The key, which is also the filter

  const count = (test) => languages.filter(test).length;
  const plural = (n) => (n === 1 ? "1 language" : `${n} languages`);
  const single = (family) => data.families[family][1] === 1;
  const buttons = [];

  function addButton(label, family, test) {
    const swatch = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    swatch.setAttribute("viewBox", "-7 -7 14 14");
    swatch.setAttribute("aria-hidden", "true");
    const marks = {
      o: '<circle r="4.6"/>',
      s: '<rect x="-4.4" y="-4.4" width="8.8" height="8.8"/>',
      "^": '<path d="M0-5.4 5.2 4.2H-5.2z"/>',
      D: '<path d="M0-6 6 0 0 6-6 0z"/>',
    };
    swatch.innerHTML = marks[shapeOf(family)];
    const button = make("button", { type: "button" }, swatch, make("span", { textContent: label }), make("small", { textContent: count(test) }));
    button.setAttribute("aria-pressed", "false");
    const own = { label, test, button };
    button.addEventListener("click", () => setFilter(filter === own ? null : own));
    buttons.push({ button, swatch, family });
    key.append(button);
  }
  data.families.slice(0, named).forEach(([name], family) => addButton(name, family, (l) => l.family === family));
  addButton("Other families and isolates", named, (l) => l.family >= named);

  const picker = make("select", {}, make("option", { value: "", textContent: "Pick another family…" }));
  picker.setAttribute("aria-label", "Pick another family");
  data.families
    .map(([name, size], family) => ({ name, size, family }))
    .filter((entry) => entry.family >= named && !single(entry.family))
    .sort((p, q) => p.name.localeCompare(q.name))
    .forEach(({ name, size, family }) => picker.append(make("option", { value: family, textContent: `${name} (${size})` })));
  const singles = count((l) => single(l.family));
  picker.append(make("option", { value: "single", textContent: `Families with one language here (${singles})` }));
  picker.addEventListener("change", () => {
    if (!picker.value) return setFilter(null);
    if (picker.value === "single") return setFilter({ label: "Families with one language here", test: (l) => single(l.family), picked: true });
    const family = Number(picker.value);
    setFilter({ label: data.families[family][0], test: (l) => l.family === family, picked: true });
  });
  key.append(picker);

  function updateReset() {
    reset.hidden = !filter && view.zoom <= 1;
  }

  function setFilter(next) {
    filter = next;
    setActive(null);
    buttons.forEach(({ button }) => button.setAttribute("aria-pressed", String(!!filter && filter.button === button)));
    if (!filter || !filter.picked) picker.value = "";
    key.classList.toggle("filtered", !!filter);
    status.textContent = filter
      ? `${filter.label}: ${plural(count(filter.test))}`
      : `Point at or tap a dot for its name, or pick a family below.`;
    updateReset();
    if (filter) flyToShown();
    else fly({ zoom: 1, x: data.width / 2, y: data.height / 2 });
    redraw();
  }
  reset.addEventListener("click", () => {
    setFilter(null);
    canvas.focus({ preventScroll: true });
  });

  function paintKey() {
    buttons.forEach(({ swatch, family }) => swatch.setAttribute("fill", colorOf(family)));
    redraw();
  }
  root.addEventListener("themechange", paintKey);

  // --- Put it on the page, in place of the static picture

  figure.querySelector(".map-static").hidden = true;
  figure.prepend(stage, make("div", { className: "map-bar" }, status, reset), key, spoken);
  new ResizeObserver(() => {
    if (!stage.clientWidth) return;
    width = stage.clientWidth;
    height = stage.clientHeight;
    fit = Math.min(width / data.width, height / data.height);
    const ratio = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    setView(view);
    cancelAnimationFrame(frame);
    draw();
  }).observe(stage);
  status.textContent = "Point at or tap a dot for its name, or pick a family below.";
  paintKey();
}

// The Finland names maps on the Research page: the same data as the still
// picture, one period at a time. The data come from finland-names.js.
const finlandFigure = document.querySelector("figure.finland-names");
if (finlandFigure && window.FINLAND_NAMES) startFinlandMaps(finlandFigure, window.FINLAND_NAMES);

function startFinlandMaps(figure, data) {
  const last = data.periods.length - 1;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const parishes = data.parishes.map(([x, y, byname, entropy, births]) => ({ x, y, byname, entropy, births }));
  const home = new Path2D(data.home);
  const around = new Path2D(data.around);
  const [low, middle, high] = data.entropy;
  // Both scales run from 0 to 1, with the pale color at 0.5.
  const maps = [
    { field: "byname", title: "Hereditary bynames", note: "share of births whose father had one", scale: (v) => v / 100, ends: ["0%", "50%", "100%"] },
    {
      field: "entropy",
      title: "Prefix-name entropy",
      note: "bits: higher means more varied first names",
      scale: (v) => Math.min(1, Math.max(0, (v - low) / (high - low))),
      ends: [low, middle, high].map((v) => v.toFixed(1)),
    },
  ];
  const theme = () => data.themes[root.getAttribute("data-theme") === "ink" ? "dark" : "light"];

  // --- The page elements

  const play = make("button", { type: "button", className: "btn time-play" });
  const slider = make("input", { type: "range", min: 0, max: last, step: 1, value: 0 });
  slider.setAttribute("aria-label", "Period of birth");
  const ticks = data.periods.map((label, period) => {
    const tick = make("button", { type: "button", textContent: label, tabIndex: -1 });
    tick.addEventListener("click", () => {
      stop();
      go(period);
    });
    return tick;
  });
  const track = make("div", { className: "time-track" }, slider, make("div", { className: "time-ticks" }, ...ticks));
  const panels = make("div", { className: "finland-panels" });
  maps.forEach((map) => {
    map.canvas = make("canvas");
    map.canvas.setAttribute("role", "img");
    map.canvas.setAttribute("aria-label", `Map of Finnish parishes. ${map.title}: ${map.note}.`);
    map.tip = make("div", { className: "map-tip", hidden: true });
    map.bar = make("div", { className: "scale-bar" });
    const ends = make("div", { className: "scale-ends" }, ...map.ends.map((end) => make("span", { textContent: end })));
    map.stage = make("div", { className: "finland-stage" }, map.canvas, map.tip);
    panels.append(
      make(
        "div",
        {},
        make("p", { className: "panel-title" }, make("strong", { textContent: map.title }), make("span", { textContent: map.note })),
        make("div", { className: "scale" }, map.bar, ends),
        map.stage
      )
    );
  });

  // --- Moving through time

  let period = 0;
  let from = 0; // the period being left
  let progress = 1; // how far the change from one to the other has got
  let moving = 0;
  let timer = 0;
  let playing = false;
  let active = null;

  function go(next) {
    cancelAnimationFrame(moving);
    from = period;
    period = next;
    slider.value = next;
    slider.setAttribute("aria-valuetext", data.periods[next]);
    ticks.forEach((tick, i) => tick.classList.toggle("now", i === next));
    if (active && active.births[period] === null) active = null;
    if (calm.matches || from === period) {
      progress = 1;
      return draw();
    }
    const began = performance.now();
    const step = (now) => {
      progress = Math.min(1, Math.max(0, (now - began) / 700));
      draw();
      if (progress < 1) moving = requestAnimationFrame(step);
    };
    moving = requestAnimationFrame(step);
  }

  function label() {
    play.textContent = playing ? "Pause" : "Play";
  }
  function stop() {
    clearTimeout(timer);
    playing = false;
    label();
  }
  function advance() {
    if (period === last) return stop();
    go(period + 1);
    timer = setTimeout(advance, 1900);
  }
  play.addEventListener("click", () => {
    if (playing) return stop();
    playing = true;
    label();
    if (period < last) return advance();
    go(0);
    timer = setTimeout(advance, 1900);
  });
  slider.addEventListener("input", () => {
    stop();
    go(Number(slider.value));
  });

  // --- Drawing

  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

  function draw() {
    const colors = theme();
    const stops = [rgb(colors.warm), rgb(colors.neutral), rgb(colors.accent)];
    const colorAt = (v) => (v < 0.5 ? mix(stops[0], stops[1], v * 2) : mix(stops[1], stops[2], v * 2 - 1));
    maps.forEach((map) => {
      const width = map.stage.clientWidth;
      const height = map.stage.clientHeight;
      if (!width) return;
      const ratio = Math.min(3, window.devicePixelRatio || 1);
      if (map.canvas.width !== Math.round(width * ratio)) {
        map.canvas.width = Math.round(width * ratio);
        map.canvas.height = Math.round(height * ratio);
      }
      const ctx = map.canvas.getContext("2d");
      const zoom = width / data.width;
      ctx.setTransform(ratio * zoom, 0, 0, ratio * zoom, 0, 0);
      ctx.clearRect(0, 0, data.width, data.height);
      ctx.fillStyle = colors.land;
      ctx.globalAlpha = 0.35;
      ctx.fill(around, "evenodd");
      ctx.globalAlpha = 1;
      ctx.fill(home, "evenodd");
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      const dots = [];
      parishes.forEach((parish) => {
        const before = parish[map.field][from];
        const after = parish[map.field][period];
        if (before === null && after === null) return;
        const [a, b] = [before ?? after, after ?? before].map(map.scale);
        const alpha = (before === null ? 0 : 1 - progress) + (after === null ? 0 : progress);
        dots.push({ parish, alpha, value: a + (b - a) * progress });
      });
      // The strongest colors go on top, as in the still picture.
      dots.sort((p, q) => Math.abs(p.value - 0.5) - Math.abs(q.value - 0.5));
      const radius = width < 240 ? 2.3 : 3.6;
      ctx.strokeStyle = colors.bg;
      ctx.lineWidth = width < 240 ? 0.4 : 0.7;
      dots.forEach(({ parish, alpha, value }) => {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = `rgb(${colorAt(value).map(Math.round)})`;
        ctx.beginPath();
        ctx.arc(parish.x * zoom, parish.y * zoom, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
      const marked = active && active[map.field][period] !== null;
      if (marked) {
        ctx.strokeStyle = colors.ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(active.x * zoom, active.y * zoom, radius + 2.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      map.tip.hidden = !marked;
      if (marked) {
        const value = active[map.field][period];
        const births = active.births[period].toLocaleString("en");
        map.tip.replaceChildren(
          make("strong", { textContent: map.field === "byname" ? `${value}%` : `${value.toFixed(2)} bits` }),
          make("span", { textContent: active.births[period] === 1 ? "1 birth" : `${births} births` })
        );
        const half = map.tip.offsetWidth / 2;
        const above = active.y * zoom - map.tip.offsetHeight - 12;
        map.tip.style.left = `${Math.min(width - half - 2, Math.max(half + 2, active.x * zoom))}px`;
        map.tip.style.top = `${above < 0 ? active.y * zoom + 12 : above}px`;
      }
      map.bar.style.background = `linear-gradient(90deg, ${colors.warm}, ${colors.neutral}, ${colors.accent})`;
    });
  }

  // Pointing at a parish on one map marks it on both.
  maps.forEach((map) => {
    const point = (event) => {
      const box = map.canvas.getBoundingClientRect();
      const zoom = box.width / data.width;
      const [px, py] = [(event.clientX - box.left) / zoom, (event.clientY - box.top) / zoom];
      let best = null;
      let bestDistance = ((event.pointerType === "mouse" ? 10 : 20) / zoom) ** 2;
      parishes.forEach((parish) => {
        if (parish[map.field][period] === null) return;
        const distance = (parish.x - px) ** 2 + (parish.y - py) ** 2;
        if (distance <= bestDistance) [best, bestDistance] = [parish, distance];
      });
      if (best === active) return;
      active = best;
      draw();
    };
    map.canvas.addEventListener("pointermove", (event) => event.pointerType === "mouse" && point(event));
    map.canvas.addEventListener("click", point);
    map.canvas.addEventListener("pointerleave", (event) => {
      if (event.pointerType !== "mouse" || !active) return;
      active = null;
      draw();
    });
  });
  root.addEventListener("themechange", draw);

  figure.querySelector(".map-static").hidden = true;
  figure.prepend(make("div", { className: "time" }, play, track), panels);
  label();
  go(0);
  new ResizeObserver(draw).observe(panels);
}

// The language map, faint and slowly drifting, behind the name on the homepage.
if (document.body.classList.contains("home") && window.LANGUAGE_MAP) startBackdrop(window.LANGUAGE_MAP);

function startBackdrop(data) {
  const canvas = make("canvas");
  const backdrop = make("div", { className: "backdrop" }, canvas);
  backdrop.setAttribute("aria-hidden", "true");
  document.querySelector("main").prepend(backdrop);
  const land = new Path2D(data.land);

  function draw() {
    const dark = root.getAttribute("data-theme") === "ink";
    const mode = dark ? "dark" : "light";
    const colors = data.themes[mode];
    const [shownWidth, height] = [backdrop.clientWidth, backdrop.clientHeight];
    // Wider than the window, so that there is something to drift to.
    const scale = Math.max(shownWidth * 1.25, height * 2.35) / data.width;
    const width = data.width * scale;
    const top = (height - data.height * scale) * 0.3;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    canvas.style.setProperty("--drift", `${shownWidth - width}px`);
    const ctx = canvas.getContext("2d");
    ctx.setTransform((ratio * scale) / 10, 0, 0, (ratio * scale) / 10, 0, ratio * top); // tenths of a unit
    ctx.globalAlpha = dark ? 0.75 : 0.6;
    ctx.fillStyle = colors.land;
    ctx.fill(land, "evenodd");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.globalAlpha = dark ? 0.42 : 0.34;
    data.languages.forEach(([, family, x, y]) => {
      ctx.fillStyle = family < data.styles.length ? data.styles[family][mode] : colors.cloud;
      ctx.beginPath();
      ctx.arc(x * scale, y * scale + top, shownWidth < 600 ? 2 : 2.8, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  root.addEventListener("themechange", draw);
  new ResizeObserver(draw).observe(backdrop);
}
