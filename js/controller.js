/* =====================================================================
   CONTROLLER: listens to the user, updates the Model, tells the View.
   ===================================================================== */

const Controller = {

  transitioning: false,
  audioUnlocked: false,
  soundOn: true,

  init() {
    View.init();
    this.bindMenu();
    this.bindKeyboard();
    this.bindAudio();
    this.bindContactForm();
    this.openFromHash();
  },

  /* ---------- Navigation ---------- */
  goTo(screen, after) {
    if (this.transitioning || screen === Model.state.screen) return;
    this.transitioning = true;
    this.play();
    View.wipe(
      () => {                       // mid-wipe: swap screens while covered
        Model.state.screen = screen;
        if (screen === "essays") this.loadEssays();
        if (screen === "skills") this.loadSkills();
        if (after) after();
        View.showScreen(screen);
      },
      () => { this.transitioning = false; }
    );
  },

  // Esc / back button: from an essay go back to the list, otherwise home
  back() {
    if (Model.state.screen === "reader") {
      history.replaceState(null, "", location.pathname);
      this.goTo("essays");
    } else {
      this.goTo("home");
    }
  },

  select(index) {
    const n = View.els.menuItems.length;
    const next = (index + n) % n;
    if (next !== Model.state.menuIndex) this.play();
    Model.state.menuIndex = next;
    View.setMenuSelection(next);
  },

  /* ---------- Essays ---------- */
  loadEssays() {
    if (Model.state.essaysBuilt) return;
    View.renderEssays(Model.essays, id => this.openEssay(id));
    Model.state.essaysBuilt = true;
  },

  async openEssay(id) {
    const essay = Model.essays.find(e => e.id === id);
    if (!essay || essay.comingSoon) return;
    const [text, hasPdf] = await Promise.all([Model.fetchEssayText(id), Model.pdfExists(id)]);
    Model.state.currentEssay = id;
    history.replaceState(null, "", "#" + id);   // so each essay has its own link
    this.goTo("reader", () => View.renderReader(essay, text, hasPdf));
  },

  // Visiting yoursite/#gatsby opens that essay directly
  openFromHash() {
    const id = location.hash.slice(1);
    if (id && Model.essays.some(e => e.id === id && !e.comingSoon)) this.openEssay(id);
  },

  loadSkills() {
    if (!Model.state.skillsBuilt) {
      View.renderSkills(Model.skills);
      Model.state.skillsBuilt = true;
    }
    View.animateSkillBars();
  },

  /* ---------- Contact form (relayed via formsubmit.co, mailto fallback) ---------- */
  bindContactForm() {
    const form = document.getElementById("contact-form");
    if (!form) return;
    const status = document.getElementById("form-status");
    const btn = form.querySelector(".form-send");

    form.addEventListener("submit", async e => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      if (data._honey) return;  // honeypot caught a bot
      if (!data.name.trim() || !data.email.trim() || !data.message.trim()) {
        status.textContent = "Fill in all three fields first.";
        return;
      }
      btn.disabled = true;
      status.textContent = "Sending…";
      try {
        const res = await fetch(`https://formsubmit.co/ajax/${Model.contactEmail}`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify({
            name: data.name,
            email: data.email,
            message: data.message,
            _subject: `Portfolio message from ${data.name}`,
          }),
        });
        if (!res.ok) throw new Error(res.status);
        status.textContent = "Sent! I'll get back to you soon.";
        form.reset();
        this.play();
      } catch {
        status.textContent = "Couldn't reach the relay, opening your email app instead…";
        const subject = encodeURIComponent(`Portfolio message from ${data.name}`);
        const body = encodeURIComponent(`${data.message}\n\nReply to: ${data.email}`);
        location.href = `mailto:${Model.contactEmail}?subject=${subject}&body=${body}`;
      } finally {
        btn.disabled = false;
      }
    });
  },

  /* ---------- Sound (browsers block audio until first user gesture) ---------- */
  play() {
    if (this.audioUnlocked && this.soundOn) View.playSelect();
  },

  bindAudio() {
    const music = document.getElementById("bg-music");
    const button = document.getElementById("audio-toggle");
    const label = document.getElementById("now-playing");
    music.volume = 0.35;

    // remember mute choice between visits
    try { this.soundOn = localStorage.getItem("soundOn") !== "0"; } catch {}

    const refresh = () => {
      button.textContent = this.soundOn ? "🔊" : "🔇";
      button.setAttribute("aria-label", this.soundOn ? "Mute sound" : "Turn sound on");
      label.classList.toggle("off", !this.soundOn || music.paused);
      label.textContent = !this.soundOn ? "♪ Music off"
        : music.paused ? "♪ Click anywhere to start the music"
        : "♪ Now playing: Color Your Night";
    };
    const startMusic = () => {
      if (!this.soundOn) return;
      const p = music.play();
      if (p && p.then) p.then(refresh).catch(refresh);
    };

    // Browsers only allow sound after the visitor clicks or presses a key
    const unlock = e => {
      if (this.audioUnlocked) return;
      this.audioUnlocked = true;
      if (e.target !== button) startMusic();   // the button handles itself
    };
    addEventListener("pointerdown", unlock, { capture: true });
    addEventListener("keydown", unlock, { capture: true });
    music.addEventListener("play", refresh);
    music.addEventListener("pause", refresh);

    button.addEventListener("click", e => {
      e.stopPropagation();
      this.soundOn = !this.soundOn;
      try { localStorage.setItem("soundOn", this.soundOn ? "1" : "0"); } catch {}
      if (this.soundOn) { this.audioUnlocked = true; startMusic(); this.play(); }
      else music.pause();
      refresh();
    });
    refresh();
  },

  /* ---------- Input bindings ---------- */
  bindMenu() {
    View.els.menuItems.forEach((item, i) => {
      item.addEventListener("mouseenter", () => this.select(i));
      item.addEventListener("click", () => this.goTo(item.dataset.target));
    });

    document.querySelectorAll("[data-back]").forEach(b =>
      b.addEventListener("click", () => this.back()));

    // Clicking the name always takes you home
    document.getElementById("big-name").addEventListener("click", () => {
      if (Model.state.screen !== "home") this.goTo("home");
      else this.play();
    });
  },

  bindKeyboard() {
    addEventListener("keydown", e => {
      const typing = e.target.closest && e.target.closest("input,textarea");
      if (Model.state.screen === "home") {
        if (e.key === "ArrowDown") { this.select(Model.state.menuIndex + 1); e.preventDefault(); }
        else if (e.key === "ArrowUp") { this.select(Model.state.menuIndex - 1); e.preventDefault(); }
        else if (e.key === "Enter") {
          this.goTo(View.els.menuItems[Model.state.menuIndex].dataset.target);
        }
      } else if (e.key === "Escape" && !typing) {
        this.back();
      }
    });
  },
};

Controller.init();
