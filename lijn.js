(() => {
  "use strict";
  const H = 180, MIDDEN = 90, MODI = 9;
  const minderBeweging = matchMedia("(prefers-reduced-motion: reduce)");
  const liggend = matchMedia("(min-width: 40rem) and (orientation: landscape)");
  const staand = matchMedia("(orientation: portrait)");
  const toeval = (zaad) => () => {
    zaad = (zaad + 0x6d2b79f5) | 0;
    let t = Math.imul(zaad ^ (zaad >>> 15), 1 | zaad);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const klok = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2831853 * r());
  const doek = (b, h, s) => {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(b * s));
    c.height = Math.max(1, Math.round(h * s));
    const x = c.getContext("2d");
    x.scale(s, s);
    return [c, x];
  };
  const stempel = (x, r, px, py, dik, vol = 3) => {
    for (let i = 0; i < vol; i++) {
      const g = 0.45 + r() * 0.95;
      x.globalAlpha = 0.2 + r() * 0.55;
      x.fillRect(px + (r() - 0.5) * 1.6, py + klok(r) * dik, g, g);
    }
    if (r() < 0.16) {
      const g = 0.4 + r() * 0.9;
      x.globalAlpha = 0.07 + r() * 0.22;
      x.fillRect(px + (r() - 0.5) * 6, py + klok(r) * dik * 4.2, g, g);
    }
  };
  class Lijn {
    constructor(el, nr) {
      this.el = el;
      this.nr = nr;
      this.canvas = document.createElement("canvas");
      this.canvas.setAttribute("aria-hidden", "true");
      this.x = this.canvas.getContext("2d");
      const stijl = getComputedStyle(el);
      this.krijt = `rgb(${stijl.getPropertyValue("--krijtkleur").trim()})`;
      this.koord = stijl.getPropertyValue("--koordkleur").trim();
      this.overFilm = el.hasAttribute("data-knal");
      this.stof = [];
      this.begin = 0;
      this.klaar = !el.hasAttribute("data-knal") || minderBeweging.matches;
      el.append(this.canvas);
      this.meet();
      el.classList.add("getrokken");
    }
    meet() {
      const b = this.el.clientWidth;
      if (!b || b === this.b) return;
      this.b = b;
      this.s = Math.min(2, devicePixelRatio || 1);
      this.canvas.width = Math.round(b * this.s);
      this.canvas.height = Math.round(H * this.s);
      const [laag, x] = doek(b, H, this.s);
      const r = toeval(97 + this.nr * 31);
      x.fillStyle = this.krijt;
      let druk = 1;
      for (let p = 0; p < b; p += 0.62) {
        if (r() < 0.012) druk = 0.5 + r() * 0.6;
        if (r() < druk) stempel(x, r, p, MIDDEN, 1.75, 5);
      }
      this.laag = laag;
      if (!this.begin) this.teken(performance.now());
    }
    ruk(waar, kracht, optrekken) {
      if (minderBeweging.matches) return;
      this.waar = Math.min(0.92, Math.max(0.08, waar));
      this.kracht = kracht;
      this.trek = optrekken ? 520 : 0;
      this.begin = performance.now();
      this.los = false;
      if (!this.loopt) {
        this.loopt = true;
        requestAnimationFrame((t) => this.beeld(t));
      }
    }
    hoogte(u, t) {
      const p = this.waar;
      if (t < 0) {
        const k = 1 + t / this.trek;
        const zacht = k * k * (3 - 2 * k);
        const v = u < p ? u / p : (1 - u) / (1 - p);
        return -this.kracht * zacht * Math.pow(v, 1.12);
      }
      let y = 0;
      for (let n = 1; n <= MODI; n++) {
        const a = (2 * Math.sin(n * Math.PI * p)) / (n * n * Math.PI * Math.PI * p * (1 - p));
        y += a * Math.sin(n * Math.PI * u) * Math.cos(n * 0.0365 * t) * Math.exp(-(0.0036 + n * 0.0007) * t);
      }
      return -this.kracht * y;
    }
    knal() {
      this.los = true;
      this.klaar = true;
      const n = Math.round(26 + Math.abs(this.kracht) * 1.5);
      for (let i = 0; i < n; i++) {
        const v = (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
        this.stof.push({
          x: (this.waar + v * 0.46) * this.b,
          y: MIDDEN,
          vx: (Math.random() - 0.5) * 0.07,
          vy: -(0.02 + Math.random() * 0.0035 * Math.abs(this.kracht)),
          g: 0.6 + Math.random() * 1.5,
          leven: 380 + Math.random() * 720,
          oud: 0,
        });
      }
    }
    beeld(nu) {
      const t = nu - this.begin - this.trek;
      if (t >= 0 && !this.los) this.knal();
      this.teken(nu);
      if (t < 1500 || this.stof.length) requestAnimationFrame((n) => this.beeld(n));
      else this.loopt = false;
    }
    teken(nu) {
      const { x, b, s } = this;
      const t = this.begin ? nu - this.begin - this.trek : 9999;
      x.setTransform(s, 0, 0, s, 0, 0);
      x.clearRect(0, 0, b, H);
      if (this.klaar) {
        const ver = this.trek && t < 200 ? t * 16 : Infinity;
        const van = Math.max(0, (this.waar || 0) * b - ver), tot = Math.min(b, (this.waar || 0) * b + ver);
        if (ver === Infinity) x.drawImage(this.laag, 0, 0, b, H);
        else if (tot > van) x.drawImage(this.laag, van * s, 0, (tot - van) * s, H * s, van, 0, tot - van, H);
      }
      if (this.begin && t < 1500) {
        const zicht = t < 700 ? 1 : Math.max(0, 1 - (t - 700) / 650);
        const pad = new Path2D(), stap = Math.max(6, b / 220);
        for (let p = 0; p <= b + stap; p += stap) {
          const u = Math.min(1, p / b);
          pad.lineTo(u * b, MIDDEN + this.hoogte(u, t));
        }
        x.lineWidth = 1.8;
        const licht = this.overFilm && liggend.matches;
        for (const [top, kleur] of [[0, licht ? "247 238 222" : this.koord], [MIDDEN, this.koord]]) {
          x.save();
          x.beginPath();
          x.rect(0, top, b, MIDDEN);
          x.clip();
          x.strokeStyle = `rgb(${kleur} / ${0.92 * zicht})`;
          x.stroke(pad);
          x.restore();
        }
      }
      if (this.stof.length) {
        const dt = Math.min(34, nu - (this.vorig || nu));
        const licht = this.overFilm && liggend.matches;
        this.stof = this.stof.filter((d) => (d.oud += dt) < d.leven);
        for (const d of this.stof) {
          x.fillStyle = licht && d.y < MIDDEN - 3 ? "#cfe0f7" : this.krijt;
          d.vy += 0.00036 * dt;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          x.globalAlpha = 0.6 * (1 - d.oud / d.leven);
          x.fillRect(d.x, d.y, d.g, d.g);
        }
        x.globalAlpha = 1;
      }
      this.vorig = nu;
    }
  }
  const omtrek = (vak, nr) => {
    const svg = vak.querySelector("svg");
    const b = svg.clientWidth;
    if (!b || b === vak._b) return;
    vak._b = b;
    const kader = svg.viewBox.baseVal, maat = b / kader.width, hoog = kader.height * maat, rand = 14;
    const s = Math.min(2, devicePixelRatio || 1);
    const [c, x] = doek(b + rand * 2, hoog + rand * 2, s);
    const r = toeval(500 + nr * 77);
    x.fillStyle = getComputedStyle(vak).color;
    for (const pad of svg.querySelectorAll("path, line, rect, circle, polyline")) {
      const lang = pad.getTotalLength(), stap = 1.25 / maat;
      const streep = pad.dataset.streep !== undefined;
      for (let p = 0; p < lang; p += stap) {
        if (streep && (p * maat) % 22 > 13) continue;
        const q = pad.getPointAtLength(p);
        stempel(x, r, q.x * maat + rand, q.y * maat + rand, 0.95);
      }
    }
    c.style.cssText = `left:${-rand}px;top:${-rand}px;width:${b + rand * 2}px;height:${hoog + rand * 2}px`;
    c.setAttribute("aria-hidden", "true");
    vak.querySelector("canvas")?.remove();
    vak.append(c);
    vak.classList.add("getekend");
  };
  const start = () => {
    const lijnen = [...document.querySelectorAll(".lijn")].map((el, i) => new Lijn(el, i));
    const vakken = [...document.querySelectorAll(".omtrek")];
    const kijker = new IntersectionObserver((rij) => {
      for (const r of rij) if (r.isIntersecting) {
        kijker.unobserve(r.target);
        omtrek(r.target, vakken.indexOf(r.target));
      }
    }, { rootMargin: "400px" });
    vakken.forEach((v) => kijker.observe(v));
    let wacht;
    addEventListener("resize", () => {
      clearTimeout(wacht);
      wacht = setTimeout(() => {
        lijnen.forEach((l) => l.meet());
        vakken.forEach((v, i) => v._b && omtrek(v, i));
      }, 140);
    });
    const eerste = lijnen.find((l) => l.el.hasAttribute("data-knal"));
    if (eerste && !minderBeweging.matches) {
      const ga = () => setTimeout(() => eerste.ruk(0.3, liggend.matches ? 70 : 44, true), 2850);
      document.visibilityState === "visible" ? ga() : document.addEventListener("visibilitychange", ga, { once: true });
    }
    document.documentElement.classList.add("klaar");
    let vy = null, vt = 0;
    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      if (vy !== null && e.timeStamp - vt < 120) {
        for (const l of lijnen) {
          const k = l.el.getBoundingClientRect(), y = k.top;
          if (y < -20 || y > innerHeight + 20 || (vy - y) * (e.clientY - y) >= 0) continue;
          if (performance.now() - l.begin < l.trek + 160) continue;
          const snel = (e.clientY - vy) / Math.max(1, e.timeStamp - vt);
          l.ruk((e.clientX - k.left) / l.b, Math.max(-38, Math.min(38, -snel * 22 || 8)), false);
        }
      }
      vy = e.clientY;
      vt = e.timeStamp;
    }, { passive: true });
    addEventListener("click", (e) => {
      if (e.target.closest("a, button")) return;
      for (const l of lijnen) {
        const k = l.el.getBoundingClientRect();
        if (Math.abs(e.clientY - k.top) < 30) l.ruk((e.clientX - k.left) / l.b, 26, false);
      }
    });
  };
  const films = () => {
    if (minderBeweging.matches || navigator.connection?.saveData) return;
    const alle = [...document.querySelectorAll(".film video")];
    const dichtbij = new Set();
    let stil = false;
    const knoppen = alle.map((v) => {
      const k = document.createElement("button");
      k.type = "button";
      k.className = "pauze";
      k.hidden = true;
      k.innerHTML = '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path fill="currentColor"/></svg>';
      k.addEventListener("click", () => {
        stil = !stil;
        toon();
        for (const w of alle) stil ? w.pause() : dichtbij.has(w) && speel(w);
      });
      v.parentElement.append(k);
      return k;
    });
    const toon = () => knoppen.forEach((k) => {
      if (stil) k.hidden = false;
      const { pauze, speel: hervat } = k.parentElement.dataset;
      k.setAttribute("aria-label", stil ? hervat : pauze);
      k.querySelector("path").setAttribute("d", stil ? "M5 2.5v15L17.5 10z" : "M4 3h4.2v14H4zM11.8 3H16v14h-4.2z");
    });
    toon();
    const speel = (v) => {
      if (stil) return;
      const bron = staand.matches ? v.dataset.smal : v.dataset.breed;
      if (v.getAttribute("src") !== bron) {
        v.classList.remove("speelt");
        v.src = bron;
      }
      const k = v.parentElement.querySelector(".pauze");
      v.play().then(() => {
        v.classList.add("speelt");
        k.hidden = false;
      }, (fout) => {
        if (fout.name !== "NotAllowedError") return;
        stil = true;
        k.hidden = false;
        toon();
      });
    };
    const kijker = new IntersectionObserver((rij) => {
      for (const { target: v, isIntersecting } of rij) {
        isIntersecting ? dichtbij.add(v) : dichtbij.delete(v);
        isIntersecting ? speel(v) : v.pause();
      }
    }, { rootMargin: "50% 0px" });
    alle.forEach((v) => kijker.observe(v));
    staand.addEventListener("change", () => dichtbij.forEach(speel));
  };
  const letters = document.fonts?.ready ?? Promise.resolve();
  Promise.race([letters, new Promise((r) => setTimeout(r, 600))]).then(() => {
    start();
    films();
  });
})();
