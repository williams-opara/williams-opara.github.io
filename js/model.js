/* =====================================================================
   MODEL: the content and state of the app. Never touches the DOM.
   Almost everything you'll want to change lives in this file.
   ===================================================================== */

const Model = {

  // Where the contact form delivers (via the free formsubmit.co relay).
  // Put your real email here. The first message ever sent will email you
  // a one-time "activate" link; click it and the form works from then on.
  contactEmail: "williamsuopara@gmail.com",

  // App state (read/written by the Controller, displayed by the View)
  state: {
    screen: "home",
    menuIndex: 0,
    essaysBuilt: false,
    skillsBuilt: false,
    currentEssay: null,
  },

  /* ---------------------------------------------------------------
     ESSAYS
     For each essay, add two files to the essays/ folder, named after its id:
       essays/<id>.txt   the essay text, shown on the site
       essays/<id>.pdf   the downloadable copy (optional; button hides if missing)

     Writing the .txt file:
       - Leave a blank line between paragraphs
       - Start a line with "## " for a heading (e.g. "## Works Cited")
       - Wrap text in *asterisks* for italics (book titles, etc.)
     --------------------------------------------------------------- */
  essays: [
    {
      id: "mp1",
      title: "What Happens When You Vote a Racist for President",
      tag: "Persuasive Narrative",
      color: "#00a5e6",
      course: "ENGW 103 · MP1",
      date: "September 16, 2026",
      words: 989,
      featured: true,
      link: "https://docs.google.com/document/d/1p6kxMNqIxtevMsPl6QsqzsYa1r0KCVTAplycaIL7yTE/edit?usp=sharing",
      blurb: "A full scholarship to Howard, then a visa ban. On the struggles of an F-1 student trying to reach the U.S.",
    },
    {
      id: "mp2",
      title: "This Action Will Have Consequences: Intimacy and Queer Representation in Life is Strange",
      tag: "ARTISTIC ARGUMENT",
      color: "#f1e05a",
      course: "ENGW 103 · MP2",
      date: "October 12, 2026",
      words: 992,
      featured: true,
      link: "https://docs.google.com/document/d/13SAW_FmWX7blIxtt10IDYSZyiOsYQM6SnKKrlC_gItQ/edit?usp=sharing",
      blurb: "How Life is Strange put a queer relationship at the heart of a blockbuster game, and what it meant for the queer community.",
    },
    {
      id: "mp3",
      title: "Yes, I am African. Yes, I can say it",
      tag: "ACTIVIST INTERVENTION",
      color: "#e8473f",
      course: "ENGW 103 · MP3",
      date: "November 20, 2026",
      words: 974,
      featured: true,
      link: "https://docs.google.com/document/d/1qsBQ8LRcdmIPb3GYC55okm5vCtAbpemF_xTK6dFmq9s/edit?usp=sharing",
      blurb: "What does Blackness mean at Howard? A story on the African and African American divide, the n-word, and standing together.",
    },
  ],

  /* ---------------------------------------------------------------
     SKILLS: [name, level 0–100]
     --------------------------------------------------------------- */
  skills: [
    { group: "AI · ML", items: [
      ["Python · Java · C++", 50], ["Chat GPT", 88],
      ["Gemini", 86], ["Meshy AI", 85],
      ["NLP & Transformers", 82], ["MediaPipe", 86],
    ]},
    { group: "Cloud & Engineering", items: [
      ["Git & GitHub", 88], ["Azure", 74],
      ["Multisim", 76], ["LT Spice", 80],
      ["Raspberry", 90], ["Bash · PowerShell", 67],
      ["Proteus · Blender", 60],
    ]},
    { group: "Spoken Languages", items: [
      ["English", 100], ["Igbo", 65],
    ]},
  ],

  /* ---------- Loading an essay's text ---------- */
  async fetchEssayText(id) {
    try {
      const res = await fetch(`essays/${id}.txt`);
      if (!res.ok) throw new Error(res.status);
      return await res.text();
    } catch {
      return null;
    }
  },

  async pdfExists(id) {
    try {
      const res = await fetch(`essays/${id}.pdf`, { method: "HEAD" });
      return res.ok;
    } catch {
      return false;
    }
  },
};
