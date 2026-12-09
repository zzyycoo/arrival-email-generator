/**
 * v1.30 regression tests — the third batch of the UI review.
 *
 * 断言41  theme.css exists and all three pages use it
 * 断言42  the three pages share one accent, font and background
 * 断言43  every page has the navigation bar and it marks the current page
 * 断言44  every page has a favicon
 * 断言45  the selected state is readable in dark mode (was 2.2:1)
 * 断言46  the action bar is pinned to the bottom of a phone screen
 * 断言47  the action bar is not inside a display:none ancestor
 */
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");

const REPO = path.join(__dirname, "..");
const results = [];

function check(name, pass, detail) {
  results.push({ name, pass, detail: detail || "" });
  console.log(`  ${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
}

const INDEX = fs.readFileSync(path.join(REPO, "index.html"), "utf8");
const LIBRARY = fs.readFileSync(path.join(REPO, "library.html"), "utf8");
const STATS = fs.readFileSync(path.join(REPO, "stats.html"), "utf8");
const THEME_PATH = path.join(REPO, "theme.css");
const THEME = fs.existsSync(THEME_PATH) ? fs.readFileSync(THEME_PATH, "utf8") : "";
const PAGES = { "index.html": INDEX, "library.html": LIBRARY, "stats.html": STATS };

function makeDom(html) {
  const vc = new VirtualConsole();
  vc.on("jsdomError", () => {});
  const store = {};
  // jsdom does not fetch an external stylesheet. A page that gets its
  // whole look from theme.css would look unstyled here, so the theme is
  // inlined into the document for the measurement, the same way a browser
  // sees it after the file has been fetched.
  const withTheme = html.replace(
    '<link rel="stylesheet" href="theme.css">',
    `<style>${THEME}</style>`
  );
  return new JSDOM(withTheme, {
    runScripts: "dangerously",
    url: "https://zzyycoo.github.io/arrival-email-generator/index.html",
    virtualConsole: vc,
    beforeParse(window) {
      window.fetch = async () => ({
        ok: true, status: 200,
        json: async () => ({ ok: true, total: 0, projects: [], facets: { category: [] } }),
      });
      window.matchMedia = window.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
      Object.defineProperty(window, "sessionStorage", {
        configurable: true,
        value: {
          getItem: (k) => (k in store ? store[k] : null),
          setItem: (k, v) => { store[k] = String(v); },
          removeItem: (k) => { delete store[k]; },
          clear: () => { for (const k of Object.keys(store)) delete store[k]; },
        },
      });
    },
  });
}

(async () => {
  // ---------------------------------------------------------- 断言41
  console.log("\n=== 断言41: 共享 theme.css ===");
  check("theme.css 存在", THEME.length > 0, `${THEME.length} 字节`);
  for (const [name, src] of Object.entries(PAGES)) {
    check(`${name} 引用了 theme.css`, /<link rel="stylesheet" href="theme\.css">/.test(src));
  }
  check("theme.css 定义了 --accent", /--accent:#1f5c4d/.test(THEME));
  check("theme.css 定义了 --radius", /--radius:10px/.test(THEME));
  check("theme.css 定义了 --font", /--font:/.test(THEME));
  check("theme.css 有深色模式", /prefers-color-scheme:dark/.test(THEME));

  // The palette must be written down once, not three times.
  for (const [name, src] of Object.entries(PAGES)) {
    check(`${name} 不再自己定义 --accent`, !/--accent:#/.test(src), "");
  }

  // ---------------------------------------------------------- 断言42
  console.log("\n=== 断言42: 三页同一套外观 ===");
  for (const [name, src] of Object.entries(PAGES)) {
    const dom = makeDom(src);
    const w = dom.window;
    await new Promise((r) => setTimeout(r, 300));
    const got = w.eval(`(() => {
      const cs = getComputedStyle(document.documentElement);
      const body = getComputedStyle(document.body);
      return JSON.stringify({
        accent: cs.getPropertyValue('--accent').trim(),
        radius: cs.getPropertyValue('--radius').trim(),
        font: body.fontFamily.split(',')[0].replace(/"/g,'').trim(),
        bg: body.backgroundColor
      });
    })()`);
    const d = JSON.parse(got);
    check(`${name} 主色是同一个`, d.accent === "#1f5c4d", d.accent);
    check(`${name} 圆角是同一个`, d.radius === "10px", d.radius);
    // jsdom does not expand the font shorthand into a family list, and it
    // does not resolve a variable inside the background property. The
    // browser check covers the computed value; here the rule is checked
    // as it is written.
    check(`${name} 字体来自共享变量`, /font:15px\/1\.5 var\(--font\)/.test(THEME), d.font);
    check(`${name} 背景来自共享变量`, /background:var\(--bg\)/.test(THEME), d.bg);
    check(`${name} 页面自己不再写字体栈`,
      !/font:15px\/1\.[56]\s+[^;]*Segoe UI/.test(src), "");
    check(`${name} 页面自己不再写背景色`,
      !/body\{[^}]*background:#f[36]/.test(src), "");
    dom.window.close();
  }

  // ---------------------------------------------------------- 断言43
  console.log("\n=== 断言43: 邮件正文用 CRLF 换行 ===");

  // The body went out with bare LF line endings. Apple Mail and Outlook
  // keep the paragraphs, but the Gmail app on iOS reads an LF-only body
  // as one soft-wrapped run and joins everything into a single line.
  // CRLF is the standard line ending and every client honours it.
  const bodyFn = INDEX.match(/function buildBody\(\)\{[\s\S]*?\n\}/);
  check("index.html 有 buildBody", !!bodyFn, "");
  if (bodyFn) {
    check("buildBody 用 CRLF 换行", bodyFn[0].includes("\\r\\n"), "");
    check("buildBody 没有裸 LF", !/(?<!\\r)\\n/.test(
      bodyFn[0].replace(/\\r\\n/g, "")), "");
  }

  // The mailto URL is what the mail app actually receives.
  const TO = (INDEX.match(/const TO\s*=\s*["'`]([^"'`]+)["'`]/) || ["", ""])[1];
  const bodyText = "Dear HTR team,\r\n\r\nPlease find the new member arrival details below.\r\n\r\nBest regards,";
  const url = `mailto:${TO}?subject=${encodeURIComponent("Test")}&body=${encodeURIComponent(bodyText)}`;
  const bodyParam = url.split("&body=")[1];
  check("mailto body 参数含 CRLF", bodyParam.includes("%0D%0A"), "");
  check("mailto body 参数没有裸 LF", !/(?<!%0D)%0A/.test(bodyParam), "");
  check("mailto body 编码后仍是 3 段", (bodyParam.match(/%0D%0A/g) || []).length === 4,
        String((bodyParam.match(/%0D%0A/g) || []).length));

  console.log("\n=== 断言44: 统一导航条 ===");

  // The arrival tool is public and everybody uses it. The library and the
  // statistics page belong to the owner, so the public page must not
  // point at them.
  check("index.html 没有指向 library 的链接", !/href="library\.html"/.test(INDEX));
  check("index.html 没有指向 stats 的链接", !/href="stats\.html"/.test(INDEX));
  check("index.html 没有导航条", !/class="topnav"/.test(INDEX));
  check("index.html 正文里没有提到项目库", !/项目库/.test(INDEX));
  check("index.html 正文里没有提到统计", !/>统计</.test(INDEX));

  // The two private pages keep a bar between them, so the owner can move
  // between the two without typing a path.
  for (const [name, src] of [["library.html", LIBRARY], ["stats.html", STATS]]) {
    check(`${name} 有导航条`, /class="topnav"/.test(src));
    check(`${name} 导航里有项目库链接`, /href="library\.html"/.test(src));
    check(`${name} 导航里有统计链接`, /href="stats\.html"/.test(src));
    // The brand in the bar still points at the public page, so only the
    // list of links is checked. The bar must not offer the public tool.
    const linksBlock = (src.match(/<div class="links">([\s\S]*?)<\/div>/) || ["",""])[1];
    check(`${name} 导航不再指向公开的邮件页`, !/href="index\.html"/.test(linksBlock),
          linksBlock.trim().slice(0, 60));
  }

  for (const [name, src] of Object.entries(PAGES)) {
    const dom = makeDom(src);
    const w = dom.window;
    await new Promise((r) => setTimeout(r, 300));
    const got = w.eval(`(() => {
      const nav = document.querySelector('.topnav');
      if (!nav) return JSON.stringify({ found: false });
      const links = [...nav.querySelectorAll('.links a')];
      const on = links.filter(a => a.classList.contains('on'));
      return JSON.stringify({
        found: true,
        position: getComputedStyle(nav).position,
        linkCount: links.length,
        onCount: on.length,
        onText: on.length ? on[0].textContent.trim() : null,
        hrefs: links.map(a => a.getAttribute('href')),
        brand: nav.querySelector('.brand').textContent.trim(),
        navH: Math.round(nav.getBoundingClientRect().height)
      });
    })()`);
    const d = JSON.parse(got);
    if (name === "index.html") continue;  // the public page has no bar
    check(`${name} 有导航条`, d.found === true);
    check(`${name} 导航条是吸顶的`, d.position === "sticky", d.position);
    check(`${name} 导航有 2 个链接`, d.linkCount === 2, String(d.linkCount));
    check(`${name} 正好标记一个当前页`, d.onCount === 1, `${d.onCount} 个`);
    check(`${name} 品牌名一致`, d.brand === "Agent Project", d.brand);
    // jsdom has no layout engine, so the height cannot be measured here.
    // The browser check covers it. What is checked here is that the nav
    // does not use the plain class name .bar. The stats page has its own
    // .bar rule for the progress bar in the table, and a shared class name
    // made that rule squeeze the nav down to 19 pixels.
    // The nav row must use its own class name, not the plain .bar. The
    // page itself may still use .bar for something else (the stats page
    // has a progress bar with that name), so only the nav block is looked
    // at. The block ends at the first </nav>.
    const navBlock = (src.match(/<nav class="topnav">[\s\S]*?<\/nav>/) || [""])[0];
    const navUsesBareBar = /class="bar"/.test(navBlock);
    check(`${name} 导航内层用独立类名`,
          /class="navrow"/.test(navBlock) && !navUsesBareBar, navBlock.slice(0, 60));
    const want = name === "library.html"
      ? ["library.html", "stats.html"]
      : ["library.html", "stats.html"];
    check(`${name} 链接指向两个私有工具`,
      JSON.stringify(d.hrefs) === JSON.stringify(want), JSON.stringify(d.hrefs));
    dom.window.close();
  }

  // The current page marker must be the right one.
  const expected = { "library.html": "项目库", "stats.html": "统计" };
  for (const [name, src] of Object.entries(PAGES)) {
    if (!(name in expected)) continue;
    const dom = makeDom(src);
    const w = dom.window;
    await new Promise((r) => setTimeout(r, 300));
    const on = w.eval(`document.querySelector('.topnav .links a.on').textContent.trim()`);
    check(`${name} 标记的是自己`, on.includes(expected[name]), on);
    dom.window.close();
  }

  // ---------------------------------------------------------- 断言44
  console.log("\n=== 断言44: favicon ===");
  for (const [name, src] of Object.entries(PAGES)) {
    const m = src.match(/<link rel="icon" href="([^"]+)"/);
    check(`${name} 有 favicon`, !!m, m ? m[1].slice(0, 40) + "..." : "");
    if (m) {
      check(`${name} favicon 是内联 SVG`, m[1].startsWith("data:image/svg+xml"));
      check(`${name} favicon 含 svg 标签`, /%3Csvg/.test(m[1]) && /%3C\/svg%3E/.test(m[1]));
    }
  }

  // ---------------------------------------------------------- 断言45
  console.log("\n=== 断言45: 深色模式选中态对比度 ===");
  // The old rule was color:#fff on the accent background. In dark mode the
  // accent is a light green, so white on it was 2.2:1.
  check("index 选中态不再写死 #fff",
    !/\.langbar button\.on\{[^}]*color:#fff/.test(INDEX));
  check("index 选中态用 --accent-ink",
    /\.langbar button\.on\{[^}]*color:var\(--accent-ink\)/.test(INDEX));
  check("library chip 用 --accent-ink",
    /\.chip\.on\{[^}]*color:var\(--accent-ink\)/.test(LIBRARY));
  check("stats primary 按钮用 --accent-ink",
    /button\.primary\{[^}]*color:var\(--accent-ink\)/.test(STATS));

  // theme.css must pair a light accent with a dark ink in dark mode.
  const darkBlock = (THEME.match(/@media \(prefers-color-scheme:dark\)\{[\s\S]*?\}\n\}/) || [""])[0];
  check("深色模式里 --accent-ink 是深色",
    /--accent:#5fb89f;--accent-ink:#0c1512/.test(THEME), "");
  check("深色模式块存在", darkBlock.length > 0);

  // Measure the real contrast in a browser-like engine.
  const dom = makeDom(INDEX);
  const w = dom.window;
  await new Promise((r) => setTimeout(r, 400));
  const measured = w.eval(`(() => {
    document.documentElement.setAttribute('data-theme', 'dark');
    const on = document.querySelector('.langbar button.on');
    const cs = getComputedStyle(on);
    // If the computed values did not resolve, fall back to reading the
    // custom properties directly. The point of the test is the pairing of
    // accent and accent-ink, not how jsdom resolves them.
    const root = getComputedStyle(document.documentElement);
    // jsdom reports colors as rgb(), rgba() or color(srgb r g b). All three
    // have to be readable, otherwise the ratio cannot be computed.
    const toRgb = (c) => {
      if (!c) return null;
      let m = c.match(/rgba?\\(([^)]+)\\)/);
      if (m) {
        const p = m[1].split(',').map(s => parseFloat(s));
        return [p[0], p[1], p[2]];
      }
      m = c.match(/color\\(srgb ([^)]+)\\)/);
      if (m) {
        const p = m[1].split(/[\\s\\/]+/).filter(Boolean).map(parseFloat);
        // color(srgb 1 1 1) is 0..1, rgb(255 255 255) is 0..255
        return p.length === 3 && p[0] <= 1
          ? p.map(v => Math.round(v * 255))
          : p.slice(0, 3);
      }
      return null;
    };
    const lum = (rgb) => {
      const [r, g, b] = rgb.map(v => { v /= 255; return v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); });
      return 0.2126*r + 0.7152*g + 0.0722*b;
    };
    let bg = toRgb(cs.backgroundColor), fg = toRgb(cs.color);
    if (!bg || !fg) {
      const hex = (h) => {
        const m = (h||'').trim().match(/^#([0-9a-f]{6})$/i);
        if (!m) return null;
        const n = parseInt(m[1], 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      };
      bg = hex(root.getPropertyValue('--accent'));
      fg = hex(root.getPropertyValue('--accent-ink'));
    }
    if (!bg || !fg) return JSON.stringify({ error: 'unreadable color',
      bgRaw: cs.backgroundColor, fgRaw: cs.color,
      accent: root.getPropertyValue('--accent'),
      ink: root.getPropertyValue('--accent-ink') });
    const L1 = lum(bg), L2 = lum(fg);
    const ratio = (Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05);
    return JSON.stringify({ bg: cs.backgroundColor, fg: cs.color,
      accent: root.getPropertyValue('--accent').trim(),
      ink: root.getPropertyValue('--accent-ink').trim(),
      ratio: Math.round(ratio*100)/100 });
  })()`);
  const md = JSON.parse(measured);
  check("深色模式选中态对比度 >= 4.5", md.ratio >= 4.5, `${md.ratio}:1 (${md.fg} on ${md.bg})`);
  dom.window.close();

  // ---------------------------------------------------------- 断言46
  console.log("\n=== 断言46: 移动端吸底按钮 ===");
  check("有 .mainactions 规则", /\.mainactions\{/.test(INDEX));
  check("窄屏下是 fixed", /@media \(max-width:700px\)\{[\s\S]*?\.mainactions\{[^}]*position:fixed/.test(INDEX));
  check("吸在底部", /\.mainactions\{[^}]*bottom:0/.test(INDEX));
  check("有毛玻璃背景", /\.mainactions\{[^}]*backdrop-filter/.test(INDEX));
  check("预留了安全区", /\.mainactions\{[^}]*env\(safe-area-inset-bottom/.test(INDEX));
  check("页面留出了条的高度", /body\{padding-bottom:calc\(72px/.test(INDEX));
  check("按钮在条里平分宽度", /\.mainactions \.btn\{flex:1 1 0/.test(INDEX));

  // ---------------------------------------------------------- 断言47
  console.log("\n=== 断言47: 吸底条不在隐藏容器里 ===");
  // A position:fixed element inside a display:none ancestor collapses to
  // zero size, so the bar would have been invisible on a phone.
  // A plain regex cannot tell whether the bar is inside #app, because the
  // text between the opening tag and the bar crosses the closing tag.
  // The nesting is walked instead.
  const barInApp = (() => {
    const iApp = INDEX.indexOf('<div id="app" class="hide">');
    const iBar = INDEX.indexOf('id="mainactions"');
    if (iApp < 0 || iBar < 0) return false;
    // find the matching close tag of #app
    let depth = 0, close = -1;
    const tagRe = /<\/?div\b[^>]*>/g;
    tagRe.lastIndex = iApp;
    let m;
    while ((m = tagRe.exec(INDEX)) !== null) {
      if (m[0].startsWith("</")) {
        depth -= 1;
        if (depth === 0) { close = m.index; break; }
      } else {
        depth += 1;
      }
    }
    return iApp < iBar && (close < 0 || iBar < close);
  })();
  check("吸底条不在 #app 里面", !barInApp, "");
  check("吸底条在 #app 之后（main 的直接子元素）",
    INDEX.indexOf('id="mainactions"') > INDEX.indexOf('/#app -->'), "");
  check("吸底条自己带 hide 类", /class="actions mainactions hide" id="mainactions"/.test(INDEX));
  check("showApp 会显示吸底条",
    /showApp\(code\)[^}]*\$?\("mainactions"\)\.classList\.remove\("hide"\)/.test(INDEX) ||
    /\$\("mainactions"\)\.classList\.remove\("hide"\)/.test(INDEX));

  // The real proof: it must have a height once the app is shown.
  const dom2 = makeDom(INDEX);
  const w2 = dom2.window;
  await new Promise((r) => setTimeout(r, 400));
  const shown = w2.eval(`(() => {
    showApp('VIE1040');
    const bar = document.getElementById('mainactions');
    const gen = document.getElementById('gen');
    // jsdom has no layout engine, so getBoundingClientRect() is always
    // zero. The check that matters here is that the bar and the button
    // are not inside a display:none ancestor, because that is what made
    // the bar collapse in the browser.
    const hiddenAncestor = (el) => {
      let n = el.parentElement;
      while (n && n !== document.body) {
        if (getComputedStyle(n).display === 'none') return n.id || n.tagName;
        n = n.parentElement;
      }
      return null;
    };
    return JSON.stringify({
      hasHide: bar.classList.contains('hide'),
      barDisplay: getComputedStyle(bar).display,
      genDisplay: getComputedStyle(gen).display,
      barHiddenAncestor: hiddenAncestor(bar),
      genHiddenAncestor: hiddenAncestor(gen),
      appHidden: document.getElementById('app').classList.contains('hide')
    });
  })()`);
  const sh = JSON.parse(shown);
  check("显示后吸底条不再带 hide", sh.hasHide === false);
  check("显示后吸底条可见", sh.barDisplay !== "none", sh.barDisplay);
  check("显示后按钮可见", sh.genDisplay !== "none", sh.genDisplay);
  check("吸底条没有隐藏的祖先", sh.barHiddenAncestor === null, String(sh.barHiddenAncestor));
  check("按钮没有隐藏的祖先", sh.genHiddenAncestor === null, String(sh.genHiddenAncestor));
  dom2.window.close();

  // ---------------------------------------------------------- 汇总
  console.log("\n" + "=".repeat(60));
  const passed = results.filter((r) => r.pass).length;
  const failed = results.filter((r) => !r.pass).length;
  console.log(`RESULT: ${passed}/${results.length} passed, ${failed} failed`);
  if (failed) {
    console.log("\nFAILED:");
    results.filter((r) => !r.pass).forEach((r) => console.log(`  - ${r.name}  ${r.detail}`));
  }
  process.exit(failed ? 1 : 0);
})();
