/**
 * v1.27 回归测试 —— 草稿保存、移动端表格、guest 网格、i18n 重构。
 *
 * 断言13  草稿: 改动存 sessionStorage, 刷新后恢复
 * 断言18  窄屏: 预览表变卡片式, 不再横向滚动
 * 断言21  .guest 网格 3 列 (与子元素数一致)
 * 断言22  applyI18n(root) 支持局部应用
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

const HTML = fs.readFileSync(path.join(REPO, "index.html"), "utf8");

// One storage for the whole file. A reload shares it with the page it
// replaces, exactly like a real browser tab does.
const store = {};

function makeDom(withStorage) {
  const vc = new VirtualConsole();
  vc.on("jsdomError", () => {});
  // The store is shared by every DOM this function creates: a reload has to
  // see the draft the previous page saved. A per-call store would make the
  // reload look like a fresh browser and the restore assertions would fail
  // for a reason that does not exist in the real app.
  const dom = new JSDOM(HTML, {
    runScripts: "dangerously",
    url: "https://zzyycoo.github.io/arrival-email-generator/index.html",
    virtualConsole: vc,
    beforeParse(window) {
      window.fetch = async () => ({ ok: true, status: 200, json: async () => ({ ok: true }) });
      window.matchMedia =
        window.matchMedia ||
        (() => ({ matches: false, addListener() {}, removeListener() {} }));
      if (withStorage) {
        // sessionStorage stub that keeps the values across a reload
        window.__store = store;
        Object.defineProperty(window, "sessionStorage", {
          configurable: true,
          value: {
            getItem: (k) => (k in store ? store[k] : null),
            setItem: (k, v) => { store[k] = String(v); },
            removeItem: (k) => { delete store[k]; },
            clear: () => { for (const k of Object.keys(store)) delete store[k]; },
          },
        });
        Object.defineProperty(window, "localStorage", {
          configurable: true,
          value: {
            getItem: () => "VIE1040",
            setItem: () => {},
            removeItem: () => {},
          },
        });
      }
    },
  });
  return dom;
}

(async () => {
  // ---------------------------------------------------------- 断言13
  console.log("\n=== 断言13: 草稿保存与恢复 ===");
  const dom = makeDom(true);
  const w = dom.window;
  await new Promise((r) => setTimeout(r, 400));

  check("saveDraft 是函数", typeof w.eval("saveDraft") === "function");
  check("loadDraft 是函数", typeof w.eval("loadDraft") === "function");
  check("clearDraft 是函数", typeof w.eval("clearDraft") === "function");
  check("DRAFT_KEY 已定义", typeof w.eval("DRAFT_KEY") === "string");

  // 填一位客人, 触发 invalidate -> saveDraft
  const filled = w.eval(`
    (() => {
      const g = document.querySelector('.guest');
      g.querySelector('.gn').value = 'NGUYỄN THỊ MAI';
      g.querySelector('.gn').dispatchEvent(new Event('input', {bubbles:true}));
      g.querySelector('.dd').value = '07';
      g.querySelector('.dd').dispatchEvent(new Event('input', {bubbles:true}));
      g.querySelector('.mm').value = '09';
      g.querySelector('.mm').dispatchEvent(new Event('input', {bubbles:true}));
      g.querySelector('.yy').value = '1992';
      g.querySelector('.yy').dispatchEvent(new Event('input', {bubbles:true}));
      const ad = document.querySelector('.shared input.ad');
      ad.value = '2026-12-20';
      ad.dispatchEvent(new Event('input', {bubbles:true}));
      invalidate();
      return sessionStorage.getItem('aeg_draft_v1');
    })()
  `);
  check("草稿已写入 sessionStorage", !!filled, filled ? `长度 ${filled.length}` : "null");
  let parsed = null;
  try { parsed = JSON.parse(filled); } catch (e) { /* handled below */ }
  check("草稿是合法 JSON 数组", Array.isArray(parsed), parsed ? `组数 ${parsed.length}` : "解析失败");
  if (parsed && parsed[0]) {
    check("草稿含到达日期", parsed[0].ad === "2026-12-20", `ad="${parsed[0].ad}"`);
    check("草稿含客人姓名", parsed[0].guests[0].name === "NGUYỄN THỊ MAI", `name="${parsed[0].guests[0].name}"`);
    check("草稿含生日三段", parsed[0].guests[0].dd === "07" && parsed[0].guests[0].mm === "09" && parsed[0].guests[0].yy === "1992",
          JSON.stringify(parsed[0].guests[0]));
  }

  // 模拟刷新: 用同一个 storage 再建一个 DOM
  dom.window.close();
  const dom2 = makeDom(true);
  const w2 = dom2.window;
  await new Promise((r) => setTimeout(r, 500));
  const restored = w2.eval(`
    (() => {
      const groups = [...document.querySelectorAll('.group')];
      const g0 = groups[0];
      return JSON.stringify({
        groups: groups.length,
        guests: document.querySelectorAll('.guest').length,
        name: g0 ? g0.querySelector('.gn').value : null,
        dd: g0 ? g0.querySelector('.dd').value : null,
        mm: g0 ? g0.querySelector('.mm').value : null,
        yy: g0 ? g0.querySelector('.yy').value : null,
        ad: g0 ? g0.querySelector('.ad').value : null,
      });
    })()
  `);
  const rec = JSON.parse(restored);
  check("刷新后恢复组数", rec.groups === 1, `groups=${rec.groups}`);
  check("刷新后恢复姓名", rec.name === "NGUYỄN THỊ MAI", `name="${rec.name}"`);
  check("刷新后恢复生日", rec.dd === "07" && rec.mm === "09" && rec.yy === "1992",
        `${rec.dd}/${rec.mm}/${rec.yy}`);
  check("刷新后恢复到达日期", rec.ad === "2026-12-20", `ad="${rec.ad}"`);

  // clearDraft
  const cleared = w2.eval("clearDraft(); sessionStorage.getItem('aeg_draft_v1')");
  check("clearDraft 清掉草稿", cleared === null || cleared === undefined, String(cleared));
  dom2.window.close();

  // ---------------------------------------------------------- 断言18
  console.log("\n=== 断言18: 移动端表格不横滚 ===");
  check("表格 CSS 去掉了 min-width", !/min-width:560px/.test(HTML),
        /min-width:560px/.test(HTML) ? "仍存在" : "已移除");
  check("有窄屏卡片样式", /@media \(max-width:640px\)/.test(HTML));
  check("窄屏时 table 变 block", /\.paper table[^{]*\{display:block/.test(HTML.replace(/\s+/g, " ")));
  check("数据格带 data-label", /td\(t, label\)|data-label="\$\{label\}"/.test(HTML));
  check("buildTable 传了列名", /td\(esc\(g\.name\), "Guest Name"\)/.test(HTML));

  // ---------------------------------------------------------- 断言21
  console.log("\n=== 断言21: guest 网格列数 ===");
  const guestRule = (HTML.match(/\.guest\{display:grid;[^}]*\}/) || [""])[0];
  const colMatch = guestRule.match(/grid-template-columns:([^;]+)/);
  const declaredCols = colMatch ? colMatch[1].trim().split(/\s+/).length : 0;
  check("网格声明 3 列", declaredCols === 3, `声明 ${declaredCols} 列: ${colMatch ? colMatch[1] : "?"}`);

  // Count the real child elements, not every class= attribute in the markup.
  // The row nests inputs and labels, so counting class= occurrences counts
  // far more than the grid columns.
  const dom3 = makeDom(true);
  const w3 = dom3.window;
  await new Promise((r) => setTimeout(r, 400));
  const childCount = w3.eval(`document.querySelector('.guest').children.length`);
  const childClasses = w3.eval(`JSON.stringify([...document.querySelector('.guest').children].map(e => e.className))`);
  // Three fields plus the error line. The error line is not a grid column:
  // it spans the whole row, so it does not change the column count.
  const errSpan = w3.eval(`(() => {
    const e = document.querySelector('.guest .grow-err');
    if (!e) return null;
    return getComputedStyle(e).gridColumn;
  })()`);
  check("每行有 3 个字段 + 1 个错误行", childCount === 4, `${childCount} 个子元素: ${childClasses}`);
  check("错误行占满整行，不算一列", errSpan === "1 / -1" || errSpan === "1/-1", String(errSpan));
  check("网格仍是 3 列", declaredCols === 3, `声明 ${declaredCols} 列`);
  dom3.window.close();

  // ---------------------------------------------------------- 断言22
  console.log("\n=== 断言22: i18n 抽成 applyI18n(root) ===");
  check("applyI18n 接受参数", /function applyI18n\(root\)/.test(HTML));
  const dupCount = (HTML.match(/g\.querySelectorAll\("\[data-i18n\]"\)/g) || []).length;
  check("addGroup 不再重复写 i18n 逻辑", dupCount === 0, `重复段 ${dupCount} 处`);
  check("addGroup 调用 applyI18n(g)", /applyI18n\(g\)/.test(HTML));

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
