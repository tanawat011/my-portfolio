// Run: bun test   (bun's own runner; no extra packages)
// Checks that what the pages say is true and that every file they point at exists (owner, 7A: every figure checkable).
import { expect, test } from "bun:test";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { APPS, CASES, HOME_PAIRS } from "../content/apps";
import { CVS, FIRST_JOB, STORY, T, WEB, href, yearsSince } from "../content/site";
import { ANALYTICS, analyticsOn } from "../content/analytics";
import { csp } from "../config/security";
import { FUN } from "../content/home";

const pub = (p: string) => join(import.meta.dir, "..", "public", p);

test("the figures row is true", () => {
  expect(yearsSince(FIRST_JOB, Date.UTC(2026, 10, 19))).toBe(9);
  expect(yearsSince(FIRST_JOB, Date.UTC(2027, 6, 23))).toBe(9);
  expect(yearsSince(FIRST_JOB, Date.UTC(2027, 6, 25))).toBe(10);
  expect(APPS.length).toBe(11);
  expect(APPS.filter((a) => a.personal).map((a) => a.id)).toEqual(["cuprum", "lux", "mercurius", "crystallum"]);
  expect(WEB.map((w) => w.id)).toEqual(["labs", "craftcv", "studio", "mindloop", "files"]); // every live web (owner, 26 Nov 2026: only My Projects is picked)
  expect(T.proof.webs.en).toBe(`web apps live today: ${WEB.map((w) => w.name).join(", ")}`);
  // the third figure is Labs's tool count, for the whole family (lib/labs.ts), no longer Lapis's six engines
  expect(Object.keys(T.proof)).toEqual(["years", "apps", "tools", "webs"]);
  // "Six database engines, exactly" (What's inside): the six Lapis names, MySQL and MariaDB as one engine family
  const lapis = APPS.find((a) => a.id === "lapis")!.line.en;
  for (const e of ["PostgreSQL", "MySQL / MariaDB", "SQLite", "SQL Server", "MongoDB", "Redis"]) expect(lapis).toContain(e);
});

test("5A: four case pages, each with its screens, pair and icon on disk", () => {
  expect(CASES.map((c) => c.id)).toEqual(["fulmen", "lapis", "silva", "ignis"]);
  for (const c of CASES) {
    expect(c.shots.length).toBe(3);
    for (const k of [...c.shots.map((s) => s.k), c.pair.shot])
      for (const m of ["dark", "light"]) for (const w of [800, 1600]) expect(existsSync(pub(`apps/shots/${k}-${m}-${w}.webp`))).toBe(true);
    expect(existsSync(pub(`vtx/${c.id}.png`))).toBe(true);
  }
  for (const p of HOME_PAIRS) expect(existsSync(pub(`apps/shots/${p.shot}-dark-800.webp`))).toBe(true);
});

test("every app has its icons, and every web app its icon or its screenshot", () => {
  for (const id of [...APPS.map((a) => a.id), ...WEB.filter((w) => !w.shot).map((w) => w.id)]) {
    expect(existsSync(pub(`vtx/${id}.png`))).toBe(true);
    expect(existsSync(pub(`vtx/96/${id}.png`))).toBe(true);
  }
  for (const w of WEB.filter((x) => x.shot)) for (const m of ["dark", "light"]) for (const n of [800, 1600]) expect(existsSync(pub(`apps/shots/${w.shot}-${m}-${n}.webp`))).toBe(true);
  expect(existsSync(pub("images/me-round.jpg"))).toBe(true);
});

test("10A: the four CV PDFs exist", () => {
  expect(CVS.length).toBe(4);
  for (const c of CVS) expect(existsSync(pub(c.pdf.slice(1)))).toBe(true);
});

test("every text has both languages", () => {
  const walk = (v: unknown): void => {
    if (v && typeof v === "object" && "en" in v && "th" in v) {
      const t = v as Record<string, unknown>;
      expect(typeof t.en === "string" ? (t.en as string).length > 0 : true).toBe(true);
      return;
    }
    if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk(T);
  walk(STORY);
  walk(APPS);
  walk(CASES);
});

test("English at /, Thai at /th", () => {
  expect(href("en", "/")).toBe("/");
  expect(href("th", "/")).toBe("/th");
  expect(href("th", "/work/fulmen")).toBe("/th/work/fulmen");
});

test("8A: Umami on, family ID, tag portfolio, only tanawat.dev; CSP allows exactly Umami", () => {
  expect(analyticsOn).toBe(true);
  expect(ANALYTICS.tag).toBe("portfolio");
  expect(ANALYTICS.domains).toEqual(["tanawat.dev"]);
  const p = csp();
  expect(p).toContain("script-src 'self' 'unsafe-inline' https://cloud.umami.is");
  expect(p).toContain("connect-src 'self' https://gateway.umami.is");
  expect(p).toContain("frame-ancestors 'none'");
  expect(p).not.toContain("google");
});

test("8A: no Google Analytics left in the code, and no .env file", () => {
  const root = join(import.meta.dir, "..");
  const bad = /googletagmanager|gtag\(|GA_MEASUREMENT|third-parties|fonts\.googleapis/;
  const files: string[] = [];
  const walk = (d: string) => {
    for (const n of readdirSync(d)) {
      if (["node_modules", ".next", ".git", "docs", "public", "tests"].includes(n)) continue;
      const p = join(d, n);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(tsx?|css|mjs|json)$/.test(n)) files.push(p);
    }
  };
  walk(root);
  for (const f of files) expect([f, bad.test(readFileSync(f, "utf8"))]).toEqual([f, false]);
  expect(readdirSync(root).filter((n) => n.startsWith(".env"))).toEqual([]);
});

test("round 2: the jokes stay jokes, the real figures stay real, never mixed", () => {
  expect(FUN.items.length).toBe(6);
  const real = Object.values(T.proof).map((t) => t.en);
  for (const f of FUN.items) for (const r of real) expect(f.l.en).not.toBe(r);
  // the four real figures are computed from data, not typed in the jokes block
  expect(FUN.items.map((f) => f.v.en)).toEqual(["∞", "9,999+", "0", "AI-assisted", "Too many", "∞"]);
});

test("round 3a: the resume cards' facts and previews come from the PDFs as they are now", async () => {
  const meta = (await import("../content/cvs.json")).default as Record<string, { pdf: string; pages: number; bytes: number; sha256: string; thumb: string }>;
  const { createHash } = await import("node:crypto");
  expect(Object.keys(meta).sort()).toEqual(["Minimal-full", "Minimal-short", "Modern-full", "Modern-short"]);
  for (const m of Object.values(meta)) {
    const data = readFileSync(pub(m.pdf.slice(1)));
    expect([m.pdf, createHash("sha256").update(data).digest("hex")]).toEqual([m.pdf, m.sha256]); // re-run scripts/cv-meta.py
    expect(m.bytes).toBe(data.length);
    expect(existsSync(pub(m.thumb.slice(1)))).toBe(true);
    expect(m.pages).toBeGreaterThan(0);
  }
});

test("round 3a: the skills he asked for", async () => {
  const { WEAPONS } = await import("../content/home");
  const all = JSON.stringify(WEAPONS);
  expect(all).not.toContain("OpenClaw");
  for (const s of ["Java", "Kotlin", "VS Code", "IntelliJ IDEA"]) expect(all).toContain(s);
});

test("a reveal (.rv) element never gets a className that React changes later", () => {
  // The scroll effects (components/motion/run.ts) add classes to .rv boxes by hand while they come in; if React
  // rewrote that className (a state toggle), they'd be lost mid-entrance. Toggle state with a data attribute instead.
  const dir = join(import.meta.dir, "..", "components");
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".tsx"))) {
    const dynamicRv = [...readFileSync(join(dir, f), "utf8").matchAll(/className=\{`([^`]*)`\}/g)].filter((m) => /(^|\s)rv(\s|$|\$)/.test(m[1]) && /\$\{[^}]*\?/.test(m[1]));
    expect([f, dynamicRv.map((m) => m[1])]).toEqual([f, []]);
  }
});

test("round 3b: the AI card lists only what he really uses, with no Models label", async () => {
  const { WEAPONS } = await import("../content/home");
  const ai = WEAPONS[0];
  expect(ai.items.map((i) => i.v)).toEqual(["Claude Code, Copilot, Gemini, GPT"]);
  expect(JSON.stringify(WEAPONS)).not.toContain("Models");
  expect(JSON.stringify(ai)).not.toMatch(/Cursor|Antigravity|OpenClaw/);
  // and, his answer: "เอาออกด้วย": no Cursor or Antigravity anywhere, Dev Tools included
  const dev = WEAPONS.flatMap((w) => w.items).find((i) => i.k.en === "Dev Tools")!;
  expect(dev.v).toBe("VS Code, IntelliJ IDEA, Xcode");
  const dir = join(import.meta.dir, "..", "content");
  for (const f of readdirSync(dir)) expect([f, /\b(Cursor|Antigravity)\b/.test(readFileSync(join(dir, f), "utf8"))]).toEqual([f, false]);
});

test("round 3b: the true facts are measured, apart from the jokes, and publish only the aggregate", async () => {
  const { TRUE_FACTS } = await import("../content/home");
  const night = (await import("../content/night-commits.json")).default;
  expect(Object.keys(night).sort()).toEqual(["asOf", "commits", "pct", "window"]);
  expect(night.pct).toBeGreaterThan(0);
  expect(night.pct).toBeLessThan(100);
  expect(night.asOf).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(night.window).toBe("00:00-05:59");
  // the app count and the night share are computed on the page, never typed into the copy
  expect("v" in TRUE_FACTS.elements).toBe(false);
  expect("v" in TRUE_FACTS.night).toBe(false);
  expect(TRUE_FACTS.build.d.en).toContain("Measured once");
  const jokes = FUN.items.map((f) => f.l.en);
  for (const f of [TRUE_FACTS.build, TRUE_FACTS.white, TRUE_FACTS.elements, TRUE_FACTS.night]) expect(jokes).not.toContain(f.l.en);
});

test("round 3b: Now shipping reads labs.json and never guesses", async () => {
  const { parseLabs, newest } = await import("../lib/releases");
  const ok = { schema: 1, app: "lapis", version: "0.4.0", date: "2026-11-19", preview: true };
  expect(parseLabs(ok, "lapis")).toEqual({ id: "lapis", version: "0.4.0", date: "2026-11-19", preview: true });
  expect(parseLabs(ok, "fulmen")).toBeNull();
  expect(parseLabs({ ...ok, schema: 2 }, "lapis")).toBeNull();
  expect(parseLabs({ ...ok, version: "latest" }, "lapis")).toBeNull();
  expect(parseLabs({ ...ok, date: "19 Nov" }, "lapis")).toBeNull();
  expect(newest([])).toBeNull();
  const a = { id: "lapis", version: "0.4.0", date: "2026-11-19", preview: true };
  const b = { id: "fulmen", version: "0.58.0", date: "2026-11-19", preview: true };
  const c = { id: "silva", version: "1.0.0", date: "2026-11-02", preview: false };
  expect(newest([c, a, b])).toEqual([a, b]);
});

test("round 3b: the share images and icons are there, at their sizes", () => {
  const png = (p: string) => {
    const b = readFileSync(join(import.meta.dir, "..", p));
    expect(b.subarray(1, 4).toString()).toBe("PNG");
    return [b.readUInt32BE(16), b.readUInt32BE(20)];
  };
  // the share cards are JPEG since 3 Dec 2026: 1200×630 and under 300 KB (WhatsApp shows no preview above that)
  const jpg = (p: string) => {
    const b = readFileSync(join(import.meta.dir, "..", p));
    expect([b[0], b[1]]).toEqual([0xff, 0xd8]);
    for (let i = 2; i < b.length; ) {
      const marker = b[i + 1], len = b.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xc3) return { size: [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)], bytes: b.length };
      i += 2 + len;
    }
    throw new Error(`no frame header in ${p}`);
  };
  for (const l of ["en", "th"]) {
    const j = jpg(`public/images/share-${l}.jpg`);
    expect(j.size).toEqual([1200, 630]);
    expect(j.bytes).toBeLessThan(300 * 1024);
  }
  expect(png("app/icon.png")).toEqual([192, 192]);
  expect(png("app/apple-icon.png")).toEqual([180, 180]);
  expect(png("public/apple-touch-icon.png")).toEqual([180, 180]);
  const ico = readFileSync(join(import.meta.dir, "..", "app/favicon.ico"));
  expect(ico.readUInt16LE(4)).toBe(3);
  expect([0, 1, 2].map((i) => ico.readUInt8(6 + 16 * i))).toEqual([16, 32, 48]);
  const meta = readFileSync(join(import.meta.dir, "..", "lib/meta.ts"), "utf8");
  expect(meta).toContain("/images/share-${lang}.jpg");
  expect(meta).toContain('type: "image/jpeg"');
});

test("round 3b: one failed release read hides the whole strip; a 404 just means no release yet", async () => {
  const { nowShipping } = await import("../lib/releases");
  const real = globalThis.fetch;
  const lapis = { schema: 1, app: "lapis", version: "0.4.0", date: "2026-11-19", preview: true };
  const answer = (status: Record<string, number>) =>
    (async (url: string) => {
      const id = String(url).match(/vtx-(\w+)-release/)![1];
      const code = status[id] ?? 404;
      return new Response(code === 200 ? JSON.stringify(lapis) : "", { status: code });
    }) as unknown as typeof fetch;
  try {
    globalThis.fetch = answer({ lapis: 200 });
    expect(await nowShipping(["lapis", "fulmen", "silva"])).toEqual([{ id: "lapis", version: "0.4.0", date: "2026-11-19", preview: true }]);
    globalThis.fetch = answer({ lapis: 200, fulmen: 503 });
    expect(await nowShipping(["lapis", "fulmen", "silva"])).toBeNull();
    globalThis.fetch = answer({});
    expect(await nowShipping(["lapis", "fulmen"])).toBeNull();
  } finally {
    globalThis.fetch = real;
  }
});

test("X1: the six effects, what turns them off, and the head script that sets them before the first paint", async () => {
  const { effectsOn, parseMotion } = await import("../components/motion/config");
  const { themeScript } = await import("../components/theme-key");
  // effect 4 (the pinned story) is off here: "แม่งอารมเหมือนค้างเลื่อนไม่ไปอ่ะ"
  expect(effectsOn("", false)).toEqual([1, 2, 3, 5, 6]);
  expect(effectsOn("?motion=4", false)).toEqual([1, 2, 3, 5, 6]);
  expect(effectsOn("?motion=none", false)).toEqual([]);
  expect(effectsOn("?motion=1,5", false)).toEqual([1, 5]);
  expect(effectsOn("", true)).toEqual([]); // Reduce motion: none of it
  expect(parseMotion("banana")).toBeNull();
  // run the real head script against a pretend page
  const run = (search: string, media: Record<string, boolean>, live: boolean) => {
    const cls = new Set<string>();
    let later: (() => void) | null = null;
    const html = { dataset: {} as Record<string, string>, classList: { add: (c: string) => cls.add(c), remove: (c: string) => cls.delete(c) } };
    const win = { matchMedia: (q: string) => ({ matches: !!media[q] }), __mpLive: false };
    new Function("document", "localStorage", "location", "window", "matchMedia", "setTimeout", themeScript)(
      { documentElement: html },
      { getItem: () => null },
      { search },
      win,
      win.matchMedia,
      (f: () => void) => (later = f),
    );
    const first = [...cls].sort();
    win.__mpLive = live;
    (later as (() => void) | null)?.();
    return { first, after: [...cls].sort(), theme: html.dataset.theme };
  };
  const desk = run("", { "(min-width: 1100px) and (pointer: fine)": true }, true);
  expect(desk.first).toEqual(["js", "mp-1", "mp-2", "mp-3", "mp-5", "mp-6"]);
  expect(desk.after).toEqual(desk.first);
  expect(desk.theme).toBe("dark");
  expect(run("", { "(prefers-reduced-motion: reduce)": true }, true).first).toEqual(["js"]);
  expect(run("?motion=none", {}, true).first).toEqual(["js"]);
  // the runtime never started (its script failed): the classes go again, so nothing waits on it
  expect(run("", {}, false).after).toEqual(["js"]);
});

test("X1: the numbers behind the effects", async () => {
  const { countAt, splitWords, staggerDelays } = await import("../components/motion/math");
  expect(countAt(11, 0, 1100)).toBe(0);
  expect(countAt(11, 1100, 1100)).toBe(11);
  expect(countAt(9, 5000, 1100)).toBe(9);
  expect(staggerDelays(8, 70)).toEqual([0, 70, 140, 210, 280, 350, 420, 420]);
  expect(splitWords("Resume ของผม")).toEqual(["Resume", " ", "ของผม"]);
  expect(splitWords("ครอบครัวVTX")).toEqual(["ครอบครัวVTX"]);
});

test("X1: count-up runs on the four real figures only, never on the Fun Facts", () => {
  const src = readFileSync(join(import.meta.dir, "..", "components/motion/run.ts"), "utf8");
  const sel = src.match(/querySelectorAll<HTMLElement>\("([^"]+)"\)\]\.filter\(\(b\) => \/\^\\d\+\$\//)![1];
  expect(sel).toBe("main .p-proof b");
  expect(src.slice(src.indexOf("function counts()"))).not.toMatch(/o-fun|o-true/);
});

test("last notes: the third figure is VTX Labs's tool count, read from Labs, with the hand-checked count behind it", async () => {
  const { parseToolCount, labsToolCount } = await import("../lib/labs");
  const { LABS_TOOLS } = await import("../content/site");
  // what vtxlabs.app's home page says (its description and its badge), 19 Nov 2026
  expect(parseToolCount('<meta name="description" content="85 free tools that run in your browser: JSON, JWT, cURL, regex, colours, Thai text and more. No sign-up."/>')).toBe(85);
  expect(parseToolCount('<span class="g-badge">91 free tools · no sign-up · runs in your browser</span>')).toBe(91);
  expect(parseToolCount("<p>Free tools</p>")).toBeNull();
  expect(parseToolCount("0 free tools")).toBeNull();
  expect(LABS_TOOLS.n).toBe(85);
  expect(LABS_TOOLS.asOf).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  const real = globalThis.fetch;
  try {
    globalThis.fetch = (async () => new Response("<span>92 free tools · no sign-up</span>", { status: 200 })) as unknown as typeof fetch;
    expect(await labsToolCount()).toBe(92);
    globalThis.fetch = (async () => new Response("", { status: 503 })) as unknown as typeof fetch;
    expect(await labsToolCount()).toBe(LABS_TOOLS.n);
    globalThis.fetch = (async () => new Response("<h1>Labs</h1>", { status: 200 })) as unknown as typeof fetch;
    expect(await labsToolCount()).toBe(LABS_TOOLS.n);
    globalThis.fetch = (async () => {
      throw new Error("offline");
    }) as unknown as typeof fetch;
    expect(await labsToolCount()).toBe(LABS_TOOLS.n);
  } finally {
    globalThis.fetch = real;
  }
});

test("last notes: the family's honest lines stay true", async () => {
  const { VTX, FOOT } = await import("../content/home");
  // personal builds get his line; Labs says they're not for sale, "maybe not for a long time", hence "probably"
  expect(VTX.nope.en).toContain("probably");
  expect(VTX.nope.th).toContain("คง");
  // never "100% offline"; since kit 0.30 (releases from 19 Nov 2026) the apps ASK before an update check, so the line
  // says they go online only for what they are connected to or asked to do (25 Nov 2026)
  for (const t of [VTX.local.h, VTX.local.p]) for (const l of ["en", "th"] as const) expect(t[l]).not.toMatch(/100|offline|ออฟไลน์/i);
  expect(VTX.local.p.en).toContain("they go online only for what you connect them to or ask them to do");
  expect(VTX.local.p.th).toContain("ต่อเน็ตเฉพาะสิ่งที่คุณสั่งเชื่อมหรือสั่งให้ทำเท่านั้น");
  for (const l of ["en", "th"] as const) expect(VTX.local.p[l]).not.toMatch(/once a day|วันละครั้ง/);
  // a lot of AI help, said plainly, here and in the footer
  expect(VTX.ai.h.en).toContain("LOT");
  expect(FOOT.ai.en).toContain("a lot of help");
  expect(FOOT.ai.en).not.toContain("a little");
});

test("VTX Studio is live: a real card with its link, nothing left saying opening soon", async () => {
  // owner, 19 Nov 2026: "อย่าลืมเอา https://studio.vtxlabs.app/ ไปแปะใน port" (checked live first: 200, its own title)
  const { LIVE } = await import("../content/home");
  const studio = WEB.find((w) => w.id === "studio")!;
  expect(studio.url).toBe("https://studio.vtxlabs.app/");
  expect(studio.urlTh).toBe("https://studio.vtxlabs.app/th"); // English at /, Thai at /th (checked 3 Dec 2026)
  expect(studio.host).toBe("studio.vtxlabs.app");
  expect(studio.line.en).toContain("Back-office systems, web apps, mobile apps and LINE bots");
  expect(LIVE.tags.studio).toEqual(["Next.js", "React", "TypeScript", "three.js"]);
  const words = JSON.stringify([T, STORY, LIVE, WEB]);
  expect(words).not.toMatch(/opening soon|กำลังจะเปิด|\(and one opening/);
  // the footer links Studio through the family list now (content/family-webs.ts)
  const frame = readFileSync(join(import.meta.dir, "..", "components/Frame.tsx"), "utf8");
  expect(frame).toContain("FAMILY_WEBS.map");
});

test("last notes: links to a place on the page glide there, jump under Reduce motion, and move focus", () => {
  const src = readFileSync(join(import.meta.dir, "..", "components/Behaviours.tsx"), "utf8");
  expect(src).toContain('behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"');
  expect(src).toContain("to.focus({ preventScroll: true })");
  expect(readFileSync(join(import.meta.dir, "..", "app/globals.css"), "utf8")).toMatch(/html\{scroll-padding-top:96px/);
});

test("the hire card is for HR, recruiters and headhunters: plainly professional, real facts, real links", async () => {
  const { TERM } = await import("../content/home");
  // "ไม่ใช่ไปทำธุระกิจกับผม 555", then "เอาที่จริงจังแบบจริงเลยเถอะ ติดเล่นไปหน่อย"
  for (const l of ["en", "th"] as const) {
    const card = [T.hireK[l], T.hireH[l], T.hireP[l], T.hireFacts[l]].join(" ");
    expect(card).not.toMatch(/business|client|Studio|ธุรกิจ|ลูกค้า|คุยงาน/i);
    // no joke, no emoji, no "(seriously)"
    expect(card).not.toMatch(/\p{Extended_Pictographic}|seriously|joke|จริงจัง|มุก|555/u);
    // no preferences he hasn't stated
    expect(card).not.toMatch(/remote|onsite|on-site|notice|salary|open to work|ทำงานที่บ้าน|เงินเดือน/i);
    expect(T.hireK[l]).toMatch(/HR/);
    expect(T.hireP[l]).toContain("{y}");
  }
  expect(T.hireH.en).toBe("Hiring? Let's talk.");
  expect(T.hireH.th).toBe("สนใจร่วมงานกัน ติดต่อได้เลยครับ");
  const home = readFileSync(join(import.meta.dir, "..", "components/Home.tsx"), "utf8");
  const hire = home.slice(home.indexOf('id="hire"'));
  expect(hire).not.toMatch(/p-soon|VTX Studio|HireTerm|orbc/);
  for (const a of ["mailto:${LINKS.email}", "LINKS.linkedin", "HIRE_CV.pdf", "fill(T.hireP[lang], y)"]) expect(hire).toContain(a);
  expect(existsSync(pub("Modern.pdf"))).toBe(true);
  // the hero easter egg can joke, and its last link lands on this card
  expect(TERM.hire.en[0]).toContain("recruiter");
  expect(TERM.hireCard.en).toContain("recruiters");
  expect(JSON.stringify(TERM.hire)).not.toMatch(/จริงจัง|I'm serious/);
});

test("skills audit (S1–S12, his \"Skills OK\"): each skill in its right place, once where it should be", async () => {
  const { WEAPONS } = await import("../content/home");
  const card = (t: string) => WEAPONS.find((w) => w.t.en === t)!;
  const line = (t: string, k: string) => card(t).items.find((i) => i.k.en === k)?.v ?? "";
  const words = (v: string) => v.split(/,\s*|\s\+\s/).map((x) => x.trim());
  // S1, S2: a Backend & APIs card; NestJS, Node.js and GraphQL left Web
  expect(words(line("Backend & APIs", "Core"))).toEqual(["Node.js", "NestJS", "Express", "Go (Gin)"]);
  expect(words(line("Backend & APIs", "APIs & auth"))).toEqual(["REST", "GraphQL", "JWT"]);
  expect(JSON.stringify(card("Web Frameworks & UI"))).not.toMatch(/NestJS|Node\.js|GraphQL/);
  // S3, S4, S5, S6
  expect(JSON.stringify(WEAPONS).match(/Nginx/g)?.length).toBe(1);
  expect(line("Cloud & Platforms", "Infra")).toBe("Nginx");
  expect(line("Cloud & Platforms", "CMS")).toBe("WordPress");
  expect(line("DevOps & Tools", "Version control & CI")).toBe("Git, GitHub Actions");
  expect(JSON.stringify(WEAPONS)).not.toContain("Line OA");
  // S7, then folded: the core stack above the cards replaced the Current Stack card ("ในเมื่อมี stack --core แล้ว"),
  // and what only it named lives on in the cards (Tauri 2, SQLite, Bun were already there; shadcn/ui joined Styling)
  expect(WEAPONS.find((w) => w.t.en === "Current Stack")).toBeUndefined();
  const all = WEAPONS.flatMap((w) => w.items.flatMap((i) => words(i.v)));
  for (const x of ["Tauri 2", "SQLite", "Bun", "shadcn/ui"]) expect([x, all.includes(x)]).toEqual([x, true]);
  // S8: RDP stays (Crystallum implements it); S9: no App Store claim
  expect(line("Desktop", "Native bits")).toContain("RDP");
  expect(JSON.stringify(card("Mobile"))).not.toMatch(/App Store|Play Store/);
  // S10, S11, S12
  expect(line("DevOps & Tools", "Testing")).toBe("Vitest, cargo test");
  expect(words(line("Languages", "Also speak"))).toContain("SQL");
  expect(words(line("DevOps & Tools", "Package & Runtime"))).toContain("cargo");
  // nine cards: three by three on wide screens; with two columns the AI card runs across the row
  expect(WEAPONS.length).toBe(9);
  expect(WEAPONS.filter((w) => w.wide).map((w) => w.t.en)).toEqual(["AI — Always On"]);
});

test("core stack: exactly his 21, each with its logo, each also marked in the cards below", async () => {
  const { CORE, CORE_NAMES, WEAPONS } = await import("../content/home");
  const { STACK_ICONS } = await import("../content/stack-icons");
  const names = CORE.groups.flatMap((g) => g.items.map((i) => i.name));
  // his words: react, next.js, reactnative, nodejs, typescript, Flutter, Docker, NestJS, express, Tailwind, Ant Design,
  // shadcn, Vitest, Supabase, Vercel, MongoDB, PostgreSQL, Claude Code, rust; then "java kotlin" (none added, none dropped)
  expect([...names].sort()).toEqual(["Ant Design", "Claude Code", "Docker", "Express", "Flutter", "Java", "Kotlin", "MongoDB", "NestJS", "Next.js", "Node.js", "PostgreSQL", "React", "React Native", "Rust", "Supabase", "Tailwind CSS", "TypeScript", "Vercel", "Vitest", "shadcn/ui"]);
  for (const g of CORE.groups) for (const i of g.items) {
    const ic = STACK_ICONS[i.icon];
    expect([i.name, !!ic?.path]).toEqual([i.name, true]);
    for (const c of [ic.dark, ic.light]) expect(c === "ink" || /^[0-9A-F]{6}$/.test(c)).toBe(true);
  }
  // the one logo that isn't CC0 is credited where it's shown; Java's tile is a plain cup drawn here, said so too
  expect(Object.values(STACK_ICONS).filter((i) => i.license !== "CC0-1.0" && i.license !== "drawn-here").map((i) => i.title)).toEqual(["Rust"]);
  expect(Object.values(STACK_ICONS).filter((i) => i.license === "drawn-here").map((i) => i.title)).toEqual(["Java"]);
  expect(CORE.credit.en).toContain("Java has no logo free to use");
  expect(CORE.credit.en).toContain("Rust Foundation");
  expect(CORE.credit.en).toContain("CC BY-SA 4.0");
  // every one of the 19 shows up, marked, somewhere in the skills cards (the same split and match as Home.tsx)
  const tokens = WEAPONS.flatMap((w) => w.items.flatMap((i) => i.v.split(/,\s*(?![^()]*\))/)));
  const marked = new Set(tokens.map((t) => CORE_NAMES.find((n) => t === n || t.startsWith(`${n} `))).filter(Boolean));
  for (const g of CORE.groups) for (const i of g.items) expect([i.name, [i.name, ...(i.also ?? [])].some((n) => marked.has(n))]).toEqual([i.name, true]);
  // they come in one by one with effect 1, so Reduce motion keeps them still
  expect(readFileSync(join(import.meta.dir, "..", "components/motion/run.ts"), "utf8")).toContain("main .o-core-t");
});

test("Mindloop is live: a card with its link, described as it is (lessons named, no count to go stale)", async () => {
  // owner, 20 Nov 2026: "เสร็จ deploy แล้วไปแปะใน portfolio labs ได้เลยคับ" (checked live first: 200, its own title)
  const { LIVE } = await import("../content/home");
  const m = WEB.find((w) => w.id === "mindloop")!;
  expect(m.url).toBe("https://mindloop.vtxlabs.app/");
  expect(m.urlTh).toBe("https://mindloop.vtxlabs.app/th"); // English at /, Thai at /th: Thai pages link the Thai one
  expect(m.line.en).toContain("The lessons so far run from HTTP");
  expect(m.line.en).toContain("more topics are on the way");
  expect(m.line.th).toContain("ยังมีหัวข้ออื่นตามมาอีก");
  for (const l of ["en", "th"] as const) expect(m.line[l]).not.toMatch(/\b\d+ (lessons|more)\b|อีก \d+ หัวข้อ/); // no count
  // no claims it doesn't make: it counts visits (Umami) and keeps progress in the browser
  for (const l of ["en", "th"] as const) expect(m.line[l]).not.toMatch(/no tracking|offline|ไม่มีการเก็บข้อมูล|ออฟไลน์/i);
  expect(LIVE.tags.mindloop).toEqual(["Next.js", "TypeScript", "Canvas 2D", "ts-fsrs"]);
  // its repo is private: no source link anywhere
  expect(JSON.stringify(WEB)).not.toMatch(/github\.com\/[^"]*mindloop/i);
});


test("the footer's Feedback link: a mailto whose subject names the site and the page, in the page's language (owner, 23 Nov 2026)", async () => {
  const { feedbackMailto, pagePath, LINKS } = await import("../content/site");
  expect(feedbackMailto("en", "/work/lapis")).toBe(`mailto:${LINKS.email}?subject=%5Btanawat.dev%5D%20Feedback%3A%20%2Fwork%2Flapis`);
  const th = new URL(feedbackMailto("th", "/privacy?x=1#y"));
  expect([...th.searchParams.keys()]).toEqual(["subject"]);
  expect(th.searchParams.get("subject")).toBe("[tanawat.dev] ความเห็น: /th/privacy");
  expect(new URL(feedbackMailto("th", "/")).searchParams.get("subject")).toBe("[tanawat.dev] ความเห็น: /th");
  expect(pagePath("")).toBe("/");
  // every page that draws the footer passes its own path
  for (const f of ["Home", "CasePage", "Privacy"]) expect(readFileSync(join(import.meta.dir, "..", "components", `${f}.tsx`), "utf8")).toMatch(/<Footer lang=\{lang\} path=/);
});


test("My Projects: the three boilerplates, then the two libraries (owner, 25 Nov 2026) — on GitHub, never said to be on npm", async () => {
  const { PROJECTS } = await import("../content/home");
  const { MARKS } = await import("../content/marks");
  expect(PROJECTS.items.map((p) => p.repo)).toEqual(["golang-boilerplate", "nodejs-boilerplate", "nestjs-boilerplate", "langslip", "thai2num"]);
  for (const p of PROJECTS.items) {
    expect(MARKS[p.mark]).toBeDefined();
    for (const l of ["en", "th"] as const) expect(p.d[l]).not.toMatch(/npm/i);
  }
});

test("VTX Files is live: its own card, described as it is (files are not uploaded), every other section unpicked (owner, 26 Nov 2026)", async () => {
  const { LIVE } = await import("../content/home");
  const f = WEB.find((w) => w.id === "files")!;
  expect(f.url).toBe("https://files.vtxlabs.app/");
  expect(f.host).toBe("files.vtxlabs.app");
  expect(f.line.en).toContain("are not uploaded");
  expect(f.line.th).toContain("ไม่ถูกอัปโหลด");
  // no claims it doesn't make: it counts visits (Umami), so never "no tracking" / "offline"
  for (const l of ["en", "th"] as const) expect(f.line[l]).not.toMatch(/no tracking|offline|ไม่มีการเก็บข้อมูล|ออฟไลน์/i);
  expect(LIVE.tags.files).toEqual(["Next.js", "React", "TypeScript", "pdf-lib"]);
  // its repo is private: no source link anywhere
  expect(JSON.stringify(WEB)).not.toMatch(/github\.com\/[^"]*vtx-files/i);
});

test("Silva is a preview download since 0.12.0 (owner, 26 Nov 2026): its case page names only what the Free download does, and marks Pro as later", async () => {
  const { CASES } = await import("../content/apps");
  const c = CASES.find((x) => x.id === "silva")!;
  expect(c.state).toBe("preview");
  // what the Free build does not have (vtx-fluxck docs/editions.md 1A) is never said as if it were in the download
  const pro = /bisect|worktree|split|แยก commit|3-way|3 ทาง|⚠/i;
  for (const w of c.why) for (const l of ["en", "th"] as const) expect(w[l]).not.toMatch(/bisect|worktree|splitting|แยก commit/i);
  for (const s of c.shots) if (pro.test(s.x.en)) { expect(s.x.en).toContain("A Pro feature, coming later."); expect(s.x.th).toContain("ฟีเจอร์ Pro ที่จะมาทีหลัง"); }
  for (const f of c.feats) if (/bisect|worktree/i.test(f.en)) { expect(f.en).toMatch(/^Coming later in Pro:/); expect(f.th).toMatch(/^จะมาทีหลังในตัว Pro:/); }
});

test("More from VTX: the same four webs, names and addresses as the other four VTX webs list them", async () => {
  // owner, 3 Dec 2026: "ทุกเว็บมันน่าจะต้องมีแบบ เว็บในเครือ" and "5 เว็บรวม Portfolio"
  const { FAMILY_WEBS, FAMILY_MAKER, FAMILY_HEADING, familyHref } = await import("../content/family-webs");
  expect(FAMILY_HEADING).toEqual({ en: "More from VTX", th: "เว็บในเครือ VTX" });
  expect(FAMILY_WEBS.map((w) => [w.name, w.url])).toEqual([
    ["VTX Labs", "https://vtxlabs.app"],
    ["VTX Studio", "https://studio.vtxlabs.app"],
    ["Mindloop", "https://mindloop.vtxlabs.app"],
    ["VTX CraftCV", "https://craftcv.vtxlabs.app"],
  ]);
  expect(FAMILY_WEBS.map((w) => w.line.en)).toEqual(["Free tools in your browser, and the VTX apps", "Back-office systems, web apps and mobile apps, made to order", "Fullstack basics you can watch and play with", "Write your CV in your browser, no account"]);
  expect(FAMILY_WEBS.map((w) => w.line.th)).toEqual(["เครื่องมือฟรีในเบราว์เซอร์ และแอปของ VTX", "รับทำระบบหลังบ้าน เว็บ และแอปมือถือ", "ทวนพื้นฐาน fullstack แบบเห็นภาพ", "เขียน CV ในเบราว์เซอร์ ไม่ต้องมีบัญชี"]);
  // a Thai page links a Thai page only where the web has one (Studio and Mindloop); English pages link the home
  expect(FAMILY_WEBS.map((w) => familyHref(w, "th"))).toEqual(["https://vtxlabs.app", "https://studio.vtxlabs.app/th", "https://mindloop.vtxlabs.app/th", "https://craftcv.vtxlabs.app"]);
  expect(FAMILY_WEBS.map((w) => familyHref(w, "en"))).toEqual(FAMILY_WEBS.map((w) => w.url));
  // the maker line is this site: the other webs show it, this one doesn't
  expect(FAMILY_MAKER.url).toBe("https://tanawat.dev");
  const frame = readFileSync(join(import.meta.dir, "..", "components/Frame.tsx"), "utf8");
  expect(frame).toContain("FAMILY_WEBS.map");
  expect(frame).not.toContain("FAMILY_MAKER");
  // plain links: no tracking parameters, no new tabs; only public webs, nothing private
  const all = JSON.stringify(FAMILY_WEBS);
  expect(all).not.toMatch(/[?&](utm_|ref=|fbclid|gclid)/);
  expect(all).not.toMatch(/my-home-sphere|brew-tally|home sphere|brew tally/i);
  const footer = frame.slice(frame.indexOf("export function Footer"));
  expect(footer.slice(footer.indexOf("p-fam"), footer.indexOf("p-ft-in"))).not.toMatch(/target=|rel=/);
  // the header says the list lives in all five webs and changes with them
  const src = readFileSync(join(import.meta.dir, "..", "content/family-webs.ts"), "utf8");
  expect(src).toContain("lives in all five VTX webs");
  expect(src).toContain("They change together");
});

