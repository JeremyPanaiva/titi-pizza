// =========================================================
// Gabarit restaurant · interactions (sans dépendance)
// Ne pas modifier pour un restaurant précis : tout vient de restaurant.json
// =========================================================
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Données du restaurant (écrites par scripts/build.py) ----------
const DATA = JSON.parse(document.getElementById("resto-data").textContent);

// ---------- Carte : onglets ----------
(() => {
  const tabs = [...document.querySelectorAll("[data-tab]")];
  if (!tabs.length) return;
  const show = btn => {
    tabs.forEach(b => b.setAttribute("aria-selected", b === btn));
    document.querySelectorAll("[data-panel]").forEach(p => { p.hidden = p.dataset.panel !== btn.dataset.tab; });
  };
  tabs.forEach(btn => btn.addEventListener("click", () => show(btn)));
  // flèches gauche / droite entre les onglets
  document.querySelector(".tabs").addEventListener("keydown", e => {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
    next.focus(); next.click();
  });
})();

// ---------- Ouvert / fermé (heure de Paris) ----------
// jour (0 = dimanche) -> créneaux en minutes depuis minuit (fin > 1440 = après minuit)
const SLOTS = DATA.slots;
const fmt = m => `${Math.floor(m / 60) % 24}h${m % 60 ? String(m % 60).padStart(2, "0") : ""}`;
function parisNow() {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
  const get = t => p.find(x => x.type === t).value;
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { day, min: +get("hour") * 60 + +get("minute") };
}
function updateStatus() {
  const { day, min } = parisNow();
  const prev = (day + 6) % 7;
  const late = SLOTS[prev].find(([, b]) => b > 1440 && min + 1440 < b);   // créneau de la veille qui passe minuit
  const open = late ? [late[0], late[1] - 1440] : SLOTS[day].find(([a, b]) => min >= a && min < b);
  let text;
  if (open) {
    text = `Ouvert · jusqu'à ${fmt(open[1])}`;
  } else {
    const later = SLOTS[day].find(([a]) => a > min);
    if (later) text = `Ouvre à ${fmt(later[0])}`;
    else {
      let d = (day + 1) % 7, n = 1;
      while (!SLOTS[d].length && n < 8) { d = (d + 1) % 7; n++; }
      if (!SLOTS[d].length) return;
      const names = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
      text = `Ouvre ${n === 1 ? "demain" : names[d]} à ${fmt(SLOTS[d][0][0])}`;
    }
  }
  document.querySelectorAll("[data-status]").forEach(el => { el.textContent = text; el.classList.toggle("is-open", !!open); });
  document.querySelectorAll("[data-day]").forEach(tr => tr.classList.toggle("today", +tr.dataset.day === day));
}
updateStatus();
setInterval(updateStatus, 60000);

// ---------- Le geste : la photo suit l'étape lue ----------
(() => {
  const imgs = document.querySelectorAll(".geste-media img");
  const n = document.querySelector("[data-geste-n]");
  const steps = document.querySelectorAll(".geste-steps li");
  if (!("IntersectionObserver" in window) || !imgs.length) return;
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    const k = +e.target.dataset.step;
    imgs.forEach((img, i) => img.classList.toggle("is-active", i === k));
    n.textContent = String(k + 1).padStart(2, "0");
  }), { rootMargin: "-45% 0px -45% 0px" });
  steps.forEach(s => io.observe(s));
})();

// ---------- Rails horizontaux : boutons précédent / suivant ----------
document.querySelectorAll("[data-rail-nav]").forEach(nav => {
  const rail = document.getElementById(nav.dataset.railNav);
  nav.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
    const card = rail.firstElementChild;
    const step = card ? card.getBoundingClientRect().width + 20 : 300;
    rail.scrollBy({ left: step * +b.dataset.dir, behavior: reduceMotion ? "auto" : "smooth" });
  }));
});

// ---------- Galerie ----------
const lb = document.getElementById("lightbox");
if (lb) document.querySelectorAll(".gallery button").forEach(b => b.addEventListener("click", () => {
  const img = lb.querySelector("img");
  img.src = b.dataset.full;
  img.alt = b.querySelector("img").alt;
  lb.showModal();
}));
lb?.addEventListener("click", () => lb.close());

// ---------- Barre du haut et barre d'action ----------
(() => {
  const bar = document.querySelector(".topbar");
  const action = document.querySelector(".actionbar");
  const hero = document.querySelector(".hero");
  const update = () => {
    bar.classList.toggle("is-solid", scrollY > 8);
    // la barre d'action apparaît une fois le bouton du haut dépassé
    action?.classList.toggle("is-shown", scrollY > (hero ? hero.offsetHeight * 0.55 : 300));
  };
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();
})();

// ---------- Apparition douce au défilement ----------
(() => {
  const items = document.querySelectorAll(".reveal");
  document.querySelectorAll(".rail, .figures, .infos").forEach(group => {
    [...group.querySelectorAll(":scope > .reveal")].forEach((el, i) => el.style.setProperty("--d", `${Math.min(i, 4) * 0.08}s`));
  });
  document.querySelectorAll(".hero .reveal").forEach((el, i) => el.style.setProperty("--d", `${0.15 + i * 0.12}s`));
  requestAnimationFrame(() => setTimeout(() => document.querySelectorAll(".hero .reveal").forEach(el => el.classList.add("is-in")), 60));
  if (!("IntersectionObserver" in window)) { items.forEach(el => el.classList.add("is-in")); return; }
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add("is-in");
    io.unobserve(e.target);
  }), { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
  items.forEach(el => io.observe(el));
})();

// ---------- Thème clair / sombre ----------
(() => {
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="theme-color"]');
  const btn = document.querySelector("[data-theme-toggle]");
  const apply = t => {
    root.dataset.theme = t;
    if (meta) meta.content = t === "light" ? DATA.themeColor.light : DATA.themeColor.dark;
    if (btn) btn.setAttribute("aria-label", t === "light" ? "Passer en thème sombre" : "Passer en thème clair");
  };
  apply(root.dataset.theme || "dark");
  btn?.addEventListener("click", () => {
    const t = root.dataset.theme === "light" ? "dark" : "light";
    apply(t);
    try { localStorage.setItem(DATA.themeKey, t); } catch (e) {}
  });
})();

// ---------- Animations sobres ----------
// chiffres qui comptent jusqu'à leur valeur quand ils apparaissent (note, chiffres de l'histoire)
(() => {
  const els = document.querySelectorAll(".score-num, .figures strong");
  if (!("IntersectionObserver" in window)) return;
  els.forEach(el => {
    el.dataset.target = el.textContent;
    el.textContent = el.textContent.includes(",") ? "0,0" : "0";
  });
  const run = el => {
    const target = parseFloat(el.dataset.target.replace(",", "."));
    const dec = el.dataset.target.includes(",") ? 1 : 0;
    const t0 = performance.now(), dur = 1400;
    const tick = now => {
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * e).toFixed(dec).replace(".", ",");
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    run(e.target);
  }), { threshold: 0.6 });
  els.forEach(el => io.observe(el));
})();

// photos chargées plus bas : apparaissent en fondu au lieu de « clignoter »
document.querySelectorAll('img[loading="lazy"]').forEach(img => {
  if (img.closest(".geste-media")) return;
  if (img.complete && img.naturalWidth) return;
  img.classList.add("fade-in");
  const done = () => img.classList.add("is-loaded");
  img.addEventListener("load", done, { once: true });
  img.addEventListener("error", done, { once: true });
});

// menu du haut : souligne la section en cours de lecture
(() => {
  const links = [...document.querySelectorAll(".topnav a")];
  if (!links.length || !("IntersectionObserver" in window)) return;
  const byId = new Map(links.map(a => [a.getAttribute("href").slice(1), a]));
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    links.forEach(a => a.classList.toggle("is-active", a === byId.get(e.target.id)));
  }), { rootMargin: "-45% 0px -50% 0px" });
  byId.forEach((a, id) => { const sec = document.getElementById(id); if (sec) io.observe(sec); });
})();

// ---------- Petits effets « wouah » ----------
// titres : découpe en mots (le texte lu par les lecteurs d'écran ne change pas)
document.querySelectorAll(".h2").forEach(h => {
  let i = 0;
  const split = node => [...node.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.append(" "); return; }
        const w = document.createElement("span");
        w.className = "w";
        w.innerHTML = `<span style="--wi:${i++}"></span>`;
        w.firstChild.textContent = part;
        frag.append(w);
      });
      n.replaceWith(frag);
    } else if (n.nodeType === 1) split(n);
  });
  split(h);
});

{
  // barre de progression + léger parallaxe de la photo d'ouverture (parallaxe retirée si animations réduites)
  const bar = document.querySelector(".progress");
  const heroMedia = document.querySelector(".hero-media");
  let ticking = false;
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar?.style.setProperty("--p", max > 0 ? (scrollY / max).toFixed(4) : 0);
    if (!reduceMotion && heroMedia && scrollY < innerHeight * 1.2) heroMedia.style.transform = `translate3d(0, ${scrollY * 0.3}px, 0)`;
    ticking = false;
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // plats : inclinaison 3D à la souris (ordinateur seulement)
  if (!reduceMotion && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    document.querySelectorAll(".dish-card").forEach(card => {
      const ph = card.querySelector(".ph");
      ph.addEventListener("pointermove", e => {
        const r = ph.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.classList.add("is-tilting");
        ph.style.setProperty("--ry", `${(x - 0.5) * 10}deg`);
        ph.style.setProperty("--rx", `${(0.5 - y) * 8}deg`);
        ph.style.setProperty("--mx", `${x * 100}%`);
        ph.style.setProperty("--my", `${y * 100}%`);
      });
      ph.addEventListener("pointerleave", () => {
        card.classList.remove("is-tilting");
        ph.style.setProperty("--rx", "0deg");
        ph.style.setProperty("--ry", "0deg");
      });
    });
  }
}
