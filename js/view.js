/* =====================================================================
   VIEW: everything that draws to the screen. No app logic lives here;
   the Controller tells the View what to show.
   ===================================================================== */

const View = {

  reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,

  els: {
    screens:    {},   // filled in init()
    menuItems:  [],
    wipe:       document.getElementById("wipe"),
    featGrid:   document.getElementById("feat-grid"),
    essayGrid:  document.getElementById("essay-grid"),
    skillsBody: document.getElementById("skills-body"),
    reader:     document.getElementById("reader"),
    sfx:        document.getElementById("sfx-select"),
    cursor:     document.getElementById("cursor"),
    clock:      document.getElementById("clock"),
  },

  init() {
    document.querySelectorAll(".screen").forEach(s => {
      this.els.screens[s.id.replace("screen-", "")] = s;
    });
    this.els.menuItems = [...document.querySelectorAll(".menu-item")];
    document.querySelectorAll("[data-ransom]").forEach(el => this.ransomize(el));
    this.els.sfx.volume = 0.45;
    this.startClock();
    this.startParallax();
    this.startCursor();
    document.body.classList.add("loaded");
  },

  // Deterministic pseudo-random hash (so letters look the same every visit)
  hash(str) {
    let h = 9;
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 387420489);
    return (h ^ h >>> 9) >>> 0;
  },

  escape(s) {
    return String(s).replace(/[&<>"']/g, c =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  },

  /* ---------- Ransom-note lettering ---------- */
  ransomize(el) {
    const text = el.dataset.ransom || el.textContent;
    el.textContent = "";
    [...text].forEach((c, i) => {
      const span = document.createElement("span");
      span.className = "ch display";
      span.textContent = c;
      const h = this.hash(text + i);
      const rot = (h % 17) - 8;                   // -8..8 degrees
      const scale = 0.86 + ((h >> 3) % 30) / 100; // 0.86..1.15
      const dy = ((h >> 5) % 9) - 4;              // -4..4 px
      const t = `rotate(${rot}deg) scale(${scale}) translateY(${dy}px)`;
      span.style.setProperty("--t", t);
      span.style.transform = t;
      // Optional data-style="b.rw" picks each letter's look by hand:
      // b = black box, w = white box, r = accent colour, . = plain
      const forced = el.dataset.style && el.dataset.style[i];
      const variant = forced ? { b: 0, w: 1, r: 2 }[forced] ?? 9 : (h >> 7) % 10;
      if (c !== " ") {
        if (variant === 0) span.classList.add("box");
        else if (variant === 1) span.classList.add("boxw");
        else if (variant === 2) span.classList.add("red");
      }
      el.appendChild(span);
    });
  },

  /* ---------- Screens & menu ---------- */
  showScreen(name) {
    const s = this.els.screens;
    Object.values(s).forEach(sc => sc.classList.remove("active"));
    s[name].classList.add("active");
    s[name].scrollTop = 0;
    document.body.dataset.screen = name;
  },

  setMenuSelection(index) {
    this.els.menuItems.forEach((m, j) => m.classList.toggle("sel", j === index));
  },

  // Diagonal wipe; calls swap() mid-way while the screen is covered
  wipe(swap, done) {
    if (this.reducedMotion) { swap(); done(); return; }
    const w = this.els.wipe;
    w.classList.remove("go"); void w.offsetWidth;  // restart animation
    w.classList.add("go");
    setTimeout(swap, 340);
    setTimeout(done, 720);
  },

  /* ---------- Sound ---------- */
  playSelect() {
    try {
      this.els.sfx.currentTime = 0;
      const p = this.els.sfx.play();
      if (p && p.catch) p.catch(() => {});
    } catch {}
  },

  /* ---------- Essay cards ---------- */
  // First word of the title renders in the accent colour
  splitTitle(title) {
    const safe = this.escape(title);
    const first = safe.split(" ")[0];
    return `<em>${first}</em>${safe.slice(first.length)}`;
  },

  renderEssays(essays, onOpen) {
    const featured = essays.filter(e => e.featured);
    const rest = essays.filter(e => !e.featured);
    const build = (e, i, isFeat) => {
      const a = document.createElement("a");
      a.className = "card" + (isFeat ? " feat" : "") + (e.comingSoon ? " soon" : "");
      a.href = "#" + e.id;
      a.style.setProperty("--tilt", ((this.hash(e.title) % 5) - 2) * 0.8 + "deg");
      a.style.setProperty("--d", i * 70 + "ms");
      a.style.setProperty("--lc", e.color || "var(--red)");
      a.innerHTML = `
        <span class="lang">${this.escape(e.tag)}</span>
        <h3>${this.splitTitle(e.title)}</h3>
        <p>${this.escape(e.blurb)}</p>
        <div class="meta">
          <span>${[e.course, e.words && e.words.toLocaleString() + " words"].filter(Boolean).map(x => this.escape(x)).join(" · ")}</span>
          <span class="go">${e.comingSoon ? "Coming soon" : "Read →"}</span>
        </div>`;
      a.addEventListener("click", ev => { ev.preventDefault(); if (!e.comingSoon) onOpen(e.id); });
      return a;
    };
    featured.forEach((e, i) => this.els.featGrid.appendChild(build(e, i, true)));
    rest.forEach((e, i) => this.els.essayGrid.appendChild(build(e, i, false)));
    document.getElementById("feat-label").hidden = !featured.length;
    document.getElementById("all-label").hidden = !rest.length;
  },

  /* ---------- Reading view ---------- */
  // Turns plain text into paragraphs: blank line = new paragraph,
  // "## " = heading, *text* = italics
  formatEssay(text) {
    let cited = false;
    return text.replace(/\r\n/g, "\n").trim().split(/\n\s*\n/).map(block => {
      const safe = this.escape(block.trim()).replace(/\*(.+?)\*/g, "<em>$1</em>");
      if (safe.startsWith("## ")) {
        cited = /works cited|bibliography|references/i.test(safe);
        return `<h4>${safe.slice(3)}</h4>`;
      }
      if (safe.startsWith("&gt; ")) return `<blockquote class="epigraph">${safe.slice(5)}</blockquote>`;
      if (/^\[[\s\S]*\]$/.test(safe)) return `<p class="note">${safe.slice(1, -1)}</p>`;
      if (cited) return `<p class="cite">${safe}</p>`;
      return `<p>${safe.replace(/\n/g, "<br>")}</p>`;
    }).join("").replace(/<p>/, '<p class="lead">');   // drop cap on first real paragraph
  },

  renderReader(essay, text, hasPdf) {
    const body = text
      ? this.formatEssay(text)
      : `<p class="missing">The text for this essay hasn't been added yet. Put it in
         <code>essays/${this.escape(essay.id)}.txt</code>.</p>`;
    this.els.reader.innerHTML = `
      <div class="reader-meta">
        <span class="lang-pill" style="--lc:${essay.color || "var(--red)"}">${this.escape(essay.tag)}</span>
        <span>${this.escape(essay.course)}</span><span>${this.escape(essay.date)}</span>
        ${essay.words ? `<span>${essay.words.toLocaleString()} words</span>` : ""}
      </div>
      <h2 class="reader-title">${this.escape(essay.title)}</h2>
      <article class="reader-body">${body}</article>
      <div class="reader-actions">
        ${hasPdf ? `<a class="cv-btn reader-pdf" href="essays/${this.escape(essay.id)}.pdf"
            download><span>⬇ Download PDF</span></a>` : ""}
        ${essay.link ? `<a class="cv-btn reader-pdf alt" href="${this.escape(essay.link)}"
            target="_blank" rel="noopener"><span>Google Doc ↗</span></a>` : ""}
      </div>`;
  },

  /* ---------- Skills ---------- */
  renderSkills(groups) {
    groups.forEach(g => {
      const div = document.createElement("div");
      div.className = "skill-group";
      div.innerHTML = `<h3>${this.escape(g.group)}</h3>`;
      g.items.forEach(([name, value]) => {
        const row = document.createElement("div");
        row.className = "skill-row";
        row.innerHTML = `
          <span class="name">${this.escape(name)}</span>
          <div class="skill-bar"><div class="fill" data-v="${value}"></div></div>
          <span class="lv">${value}</span>`;
        div.appendChild(row);
      });
      this.els.skillsBody.appendChild(div);
    });
  },

  animateSkillBars() {
    const fills = this.els.skillsBody.querySelectorAll(".fill");
    fills.forEach(f => { f.style.width = "0"; });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      fills.forEach((f, i) => setTimeout(() => { f.style.width = f.dataset.v + "%"; }, i * 60));
    }));
  },

  /* ---------- Ambient: clock, parallax, animated cursor ---------- */
  startClock() {
    const tick = () => {
      this.els.clock.textContent =
        new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    };
    tick();
    setInterval(tick, 1000);
  },

  startParallax() {
    if (this.reducedMotion) return;
    const stripes = document.getElementById("bg-stripes");
    const halftone = document.getElementById("bg-halftone");
    const arts = [...document.querySelectorAll(".menu-art")];
    let tx = 0, ty = 0, cx = 0, cy = 0;
    addEventListener("mousemove", e => {
      tx = e.clientX / innerWidth - 0.5;
      ty = e.clientY / innerHeight - 0.5;
    }, { passive: true });
    const loop = () => {
      cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06;
      stripes.style.transform = `translate(${cx * 22}px, ${cy * 14}px)`;
      halftone.style.transform = `translate(${cx * -34}px, ${cy * -22}px)`;
      arts.forEach(a => {
        if (a.isConnected)
          a.style.transform = `translate(${cx * 14}px, ${cy * 9}px) scale(1.04)`;
      });
      requestAnimationFrame(loop);
    };
    loop();
  },

  // 30-frame sprite-strip animated cursor
  startCursor() {
    if (!matchMedia("(pointer:fine)").matches || this.reducedMotion) return;
    const cur = this.els.cursor;
    document.body.classList.add("cursor-on");
    let x = -100, y = -100, frame = 0, last = 0, visible = false;

    addEventListener("mousemove", e => {
      x = e.clientX; y = e.clientY;
      if (!visible) { cur.style.display = "block"; visible = true; }
      const t = e.target;
      const overLink = t.closest &&
        t.closest("a,button,.card,.menu-item,.back-hint,.contact-chip,#big-name");
      cur.classList.toggle("link", !!overLink);
    }, { passive: true });

    document.documentElement.addEventListener("mouseleave", () => {
      cur.style.display = "none"; visible = false;
    });

    const tick = ts => {
      if (ts - last >= 50) {
        frame = (frame + 1) % 30; last = ts;
        cur.style.backgroundPosition = -frame * 48 + "px 0";
      }
      cur.style.transform = `translate(${x}px, ${y}px)`;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  },
};
