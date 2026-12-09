/**
 * v1.28 regression tests — the UI fixes from the source review.
 *
 * 断言26  stats.html: .hide is defined, so the dashboard is not exposed
 *          before the password is entered
 * 断言27  index.html: the language bar uses a variable that exists
 * 断言28  library.html: .muted is defined, so secondary text is dimmed
 * 断言29  index.html: one solid primary button, the send button is an outline
 * 断言30  index.html: the delete buttons are at least 40px on both axes
 * 断言31  index.html: the arrival date starts on today
 * 断言32  stats.html: the trend labels every fifth day only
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
// The shared theme.css holds the base classes now, so a rule can live in
// either file. Load it and look in both.
const THEME_PATH = path.join(REPO, "theme.css");
const THEME = fs.existsSync(THEME_PATH) ? fs.readFileSync(THEME_PATH, "utf8") : "";
const LIBRARY = fs.readFileSync(path.join(REPO, "library.html"), "utf8");
const STATS = fs.readFileSync(path.join(REPO, "stats.html"), "utf8");

function makeDom(html, opts) {
  const vc = new VirtualConsole();
  vc.on("jsdomError", () => {});
  const options = opts || {};
  // jsdom does not fetch an external stylesheet, so a page that gets its
  // base classes from theme.css would look unstyled here. Inline it.
  const withTheme = html.replace(
    '<link rel="stylesheet" href="theme.css">',
    `<style>${THEME}</style>`
  );
  return new JSDOM(withTheme, {
    runScripts: "dangerously",
    url: "https://zzyycoo.github.io/arrival-email-generator/index.html",
    virtualConsole: vc,
    beforeParse(window) {
      // The library page loads its list as soon as it is opened, so the stub
      // has to answer with a shape the page can actually use.
      const payload = options.payload || {
        ok: true,
        total: 0,
        projects: [],
        facets: { category: [] },
      };
      window.fetch = async () => ({
        ok: true,
        status: 200,
        json: async () => payload,
      });
      window.matchMedia = window.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
      Object.defineProperty(window, "localStorage", {
        configurable: true,
        value: { getItem: () => "VIE1040", setItem: () => {}, removeItem: () => {} },
      });
    },
  });
}

(async () => {
  // ---------------------------------------------------------- 断言26
  console.log("\n=== 断言26: stats.html 看板登录前不露出 ===");
  const hideDefined = /\.hide\{display:none\}/.test(STATS) || /\.hide\{display:none\}/.test(THEME);
  check(".hide 已定义（在 stats.html 或 theme.css）", hideDefined,
        hideDefined ? "已定义" : "缺失");
  check("看板初始带 hide 类", /id="dash" class="hide"/.test(STATS));
  // The rule has to exist in the same sheet the page actually uses.
  const statsDom = makeDom(STATS);
  const sw = statsDom.window;
  await new Promise((r) => setTimeout(r, 300));
  const hideRuleLive = sw.eval(`(() => {
    for (const s of document.styleSheets){
      try {
        for (const r of s.cssRules){
          if (r.selectorText === '.hide' && /display\\s*:\\s*none/.test(r.cssText)) return true;
        }
      } catch(e){}
    }
    return false;
  })()`);
  check("浏览器里 .hide 规则可解析且是 display:none", hideRuleLive === true);
  statsDom.window.close();

  // ---------------------------------------------------------- 断言27
  console.log("\n=== 断言27: index.html 语言胶囊有背景 ===");
  const definedVars = new Set(
    ((INDEX + THEME).match(/--[a-z-]+\s*:/g) || []).map((v) => v.replace(/\s*:$/, ""))
  );
  const langbarRule = (INDEX.match(/\.langbar\{[^}]*\}/) || [""])[0];
  const bgVar = (langbarRule.match(/background:\s*var\((--[a-z-]+)\)/) || [])[1];
  check("语言胶囊用了某个变量", !!bgVar, bgVar || "没找到 var()");
  check("该变量在 :root 里已定义", bgVar ? definedVars.has(bgVar) : false,
        bgVar ? `${bgVar} ${definedVars.has(bgVar) ? "已定义" : "未定义"}` : "-");
  check("index.html 没有残留的 --panel 引用", !/var\(--panel\)/.test(INDEX));

  // ---------------------------------------------------------- 断言28
  console.log("\n=== 断言28: library.html .muted 有定义 ===");
  check(".muted 已定义（在 library.html 或 theme.css）",
        /\.muted\{color:var\(--muted\)\}/.test(LIBRARY) ||
        /\.muted\{color:var\(--muted\)\}/.test(THEME));
  const mutedUses = (LIBRARY.match(/class="muted"/g) || []).length;
  check("确实有元素在用 .muted", mutedUses > 0, `${mutedUses} 处`);
  // The rule must not be shadowed by a later rule with the same specificity.
  const libDom = makeDom(LIBRARY);
  const lw = libDom.window;
  await new Promise((r) => setTimeout(r, 300));
  const mutedColor = lw.eval(`(() => {
    const el = document.querySelector('.muted');
    if (!el) return null;
    return getComputedStyle(el).color;
  })()`);
  check("浏览器里 .muted 拿到颜色", !!mutedColor, String(mutedColor));
  libDom.window.close();

  // ---------------------------------------------------------- 断言29
  console.log("\n=== 断言29: 主按钮只有一个实心 ===");
  const genBtn = (INDEX.match(/<button class="([^"]*)" id="gen"/) || [])[1] || "";
  const sendBtn = (INDEX.match(/<button class="([^"]*)" id="send"/) || [])[1] || "";
  check("生成按钮是 primary", genBtn.includes("primary"), genBtn);
  check("发送按钮不是 primary（描边）", !sendBtn.includes("primary"), sendBtn);
  check("发送按钮带 btn 基础类", sendBtn.includes("btn"), sendBtn);
  // The outline style has to come from the shared .btn rule.
  const btnRule = (INDEX.match(/button\.btn\{[^}]*\}/) || [""])[0] +
                  (THEME.match(/\.btn\{[^}]*\}/) || [""])[0];
  check(".btn 规则是透明背景+描边", /background:transparent/.test(btnRule) && /border:1px solid var\(--accent\)/.test(btnRule));

  // ---------------------------------------------------------- 断言30
  console.log("\n=== 断言30: 删除按钮热区 ≥40px ===");
  const rmRule = (INDEX.match(/^\.rm\{[^}]*\}/m) || [""])[0];
  const gheadRm = (INDEX.match(/\.group>\.ghead \.rm\{[^}]*\}/) || [""])[0];
  const h = (rule) => {
    const m = rule.match(/height:(\d+)px/);
    return m ? parseInt(m[1], 10) : 0;
  };
  const w = (rule) => {
    const m = rule.match(/width:(\d+)px/);
    return m ? parseInt(m[1], 10) : 0;
  };
  check("客人行删除键 ≥40px", h(rmRule) >= 40 && w(rmRule) >= 40,
        `${w(rmRule)}×${h(rmRule)}`);
  check("组头删除键 ≥40px", h(gheadRm) >= 40 && w(gheadRm) >= 40,
        `${w(gheadRm)}×${h(gheadRm)}`);
  // The group header rule used to rely on padding only, so the glyph had a
  // tiny target. It now carries an explicit box.
  check("组头删除键用固定尺寸而非 padding", /width:40px/.test(gheadRm) && !/padding:2px 6px/.test(gheadRm));

  // ---------------------------------------------------------- 断言31
  console.log("\n=== 断言31: 到达日期默认今天 ===");
  const dom = makeDom(INDEX);
  const iw = dom.window;
  await new Promise((r) => setTimeout(r, 400));
  const adValue = iw.eval(`document.querySelector('.shared input.ad').value`);
  const today = (() => {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
  })();
  check("第一组的到达日期是今天", adValue === today, `实际 "${adValue}" 期望 "${today}"`);

  // A second group inherits the date from the group above.
  const inherited = iw.eval(`(() => {
    document.getElementById('add').click();
    const groups = document.querySelectorAll('.group');
    const g1 = groups[groups.length - 1];
    return g1.querySelector('.ad').value;
  })()`);
  check("新增组继承上一组的到达日期", inherited === today, `实际 "${inherited}" 期望 "${today}"`);

  // A group added after the user changed the date keeps that changed date.
  // The add button copies from the last group, so that is the one to change.
  const changed = iw.eval(`(() => {
    const groups = document.querySelectorAll('.group');
    const last = groups[groups.length - 1];
    last.querySelector('.ad').value = '2026-12-24';
    document.getElementById('add').click();
    const g2 = document.querySelectorAll('.group');
    return g2[g2.length - 1].querySelector('.ad').value;
  })()`);
  check("改过日期后新增组继承改后的日期", changed === "2026-12-24", `实际 "${changed}"`);

  // A restored draft with an empty date must still show today.
  const restored = iw.eval(`(() => {
    const rowsEl = document.getElementById('rows');
    rowsEl.innerHTML = '';
    const g = addGroup({ ad: "", at: "" });
    return g.querySelector('.ad').value;
  })()`);
  check("空日期的草稿恢复后也回落到今天", restored === today, `实际 "${restored}"`);

  // An explicit date in the draft must survive untouched.
  const explicit = iw.eval(`(() => {
    const rowsEl = document.getElementById('rows');
    rowsEl.innerHTML = '';
    const g = addGroup({ ad: '2026-12-24', at: '14:30' });
    return JSON.stringify({ ad: g.querySelector('.ad').value, at: g.querySelector('.at').value });
  })()`);
  const exp = JSON.parse(explicit);
  check("草稿里写明的日期不会被覆盖", exp.ad === "2026-12-24", JSON.stringify(exp));
  dom.window.close();

  // ---------------------------------------------------------- 断言32
  console.log("\n=== 断言32: 趋势标签每5天一标 ===");
  check("stats.html 用 LABEL_EVERY 控制标签", /LABEL_EVERY/.test(STATS));
  check("间隔是 5", /LABEL_EVERY\s*=\s*5/.test(STATS));
  const labelRule = (STATS.match(/\.trend \.d small\{[^}]*\}/) || [""])[0];
  check("标签仍然不换行", /white-space:nowrap/.test(labelRule));
  // Every bar keeps its tooltip, labelled or not.
  check("每一根柱子都保留 title 提示", /title="\$\{x\.day\}/.test(STATS));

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
