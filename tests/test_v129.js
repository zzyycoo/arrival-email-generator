/**
 * v1.29 regression tests — the second batch of the UI review.
 *
 * 断言33  index.html: the validation message sits on the row, not in the
 *          "day" unit label
 * 断言34  index.html: a missing field is marked and the message is inline
 * 断言35  index.html: generating scrolls to the first bad field
 * 断言36  index.html: success uses a toast, not the red error area
 * 断言37  index.html: the preview says it is out of date after an edit
 * 断言38  library.html: loading, empty and failed each say something
 * 断言39  library.html: a project card is a link and can be reached by keyboard
 * 断言40  library.html: the detail view has a history entry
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

function makeDom(html, opts) {
  const vc = new VirtualConsole();
  vc.on("jsdomError", () => {});
  const options = opts || {};
  const store = options.store || {};
  const dom = new JSDOM(html, {
    runScripts: "dangerously",
    url: "https://zzyycoo.github.io/arrival-email-generator/index.html",
    virtualConsole: vc,
    beforeParse(window) {
      const payload = options.payload || {
        ok: true, total: 0, projects: [], facets: { category: [] },
      };
      window.fetch = options.fetch || (async () => ({
        ok: true, status: 200, json: async () => payload,
      }));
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
      Object.defineProperty(window, "localStorage", {
        configurable: true,
        value: { getItem: () => "VIE1040", setItem: () => {}, removeItem: () => {} },
      });
    },
  });
  return dom;
}

(async () => {
  // ---------------------------------------------------------- 断言33
  console.log("\n=== 断言33: 校验文案不再占用「日」标签 ===");
  const dom = makeDom(INDEX);
  const w = dom.window;
  await new Promise((r) => setTimeout(r, 400));

  const dob = w.eval(`(() => {
    const g = document.querySelector('.guest .dob-dt');
    g.querySelector('.mm').value = '13';
    g.querySelector('.mm').dispatchEvent(new Event('input', {bubbles:true}));
    return JSON.stringify({
      units: [...g.querySelectorAll('small')].map(s => s.textContent),
      labels: [...g.querySelectorAll('small')].map(s => s.getAttribute('data-i18n')),
      msg: validateDateGroup(g).msg
    });
  })()`);
  const d = JSON.parse(dob);
  check("月份填 13 时单位标签仍是 日/月/年",
        d.units[0] === "日" && d.units[1] === "月" && d.units[2] === "年",
        JSON.stringify(d.units));
  check("错误文案没有写进标签", !d.units.includes(d.msg), `msg="${d.msg}"`);
  check("文案仍然被正确生成", !!d.msg, d.msg);

  // ---------------------------------------------------------- 断言34
  console.log("\n=== 断言34: 缺字段有标记 + 行内文案 ===");
  const inline = w.eval(`(() => {
    document.getElementById('rc').value = 'VIE1040';
    // name empty, month 13 -> two problems on one row
    const g = document.querySelector('.guest');
    g.querySelector('.gn').value = '';
    g.querySelector('.mm').value = '13';
    g.querySelector('.mm').dispatchEvent(new Event('input', {bubbles:true}));
    const res = collect();
    const row = document.querySelector('.guest');
    const box = row.querySelector('.grow-err');
    return JSON.stringify({
      errorCount: res.errors.length,
      boxText: box.textContent,
      boxOn: box.classList.contains('on'),
      nameBad: row.querySelector('.gn').classList.contains('bad'),
      dtBad: row.querySelector('.dob-dt').classList.contains('bad'),
      firstBadTag: res.firstBad ? res.firstBad.className : null
    });
  })()`);
  const il = JSON.parse(inline);
  check("错误被收集了", il.errorCount >= 1, `${il.errorCount} 条`);
  check("行内错误条显示出来", il.boxOn === true);
  check("行内错误条有文字", il.boxText.length > 0, il.boxText);
  check("缺姓名的输入框被标记", il.nameBad === true);
  check("生日框被标记", il.dtBad === true);
  check("firstBad 指向第一个出错的字段", !!il.firstBadTag, String(il.firstBadTag));

  // The error line has to be visible, not just present in the markup.
  const visible = w.eval(`(() => {
    const e = document.querySelector('.guest .grow-err');
    const cs = getComputedStyle(e);
    return JSON.stringify({ display: cs.display, visibility: cs.visibility });
  })()`);
  const vi = JSON.parse(visible);
  check("错误行在浏览器里真的显示", vi.display !== "none", JSON.stringify(vi));

  // A row with no problem shows no error line.
  const clean = w.eval(`(() => {
    const g = document.querySelector('.guest');
    g.querySelector('.gn').value = 'NGUYEN VAN A';
    g.querySelector('.dd').value = '07';
    g.querySelector('.dd').dispatchEvent(new Event('input', {bubbles:true}));
    g.querySelector('.mm').value = '09';
    g.querySelector('.mm').dispatchEvent(new Event('input', {bubbles:true}));
    g.querySelector('.yy').value = '1992';
    g.querySelector('.yy').dispatchEvent(new Event('input', {bubbles:true}));
    collect();
    const box = document.querySelector('.guest .grow-err');
    return JSON.stringify({ text: box.textContent, on: box.classList.contains('on'),
      nameBad: document.querySelector('.guest .gn').classList.contains('bad') });
  })()`);
  const cl = JSON.parse(clean);
  check("填好后错误行清空", cl.text === "" && cl.on === false, JSON.stringify(cl));
  check("填好后字段标记移除", cl.nameBad === false);

  // ---------------------------------------------------------- 断言35
  console.log("\n=== 断言35: 生成时滚到第一个错误 ===");
  check("gen 处理里调用了 firstBad", /firstBad/.test(INDEX));
  check("会用 scrollIntoView 定位", /firstBad\.scrollIntoView/.test(INDEX));
  check("会聚焦到出错的字段", /firstBad\.focus/.test(INDEX));

  // ---------------------------------------------------------- 断言36
  console.log("\n=== 断言36: 成功提示用 toast ===");
  check("页面上有 toast 元素", /id="toast"/.test(INDEX));
  check("toast 有自己的样式", /\.toast\{/.test(INDEX) && /\.toast\.on\{/.test(INDEX));
  check("toast 用 accent 色而不是红色", /\.toast\{[^}]*background:var\(--accent\)/.test(INDEX));
  check("复制成功走 toast", /showToast\(t\("copyAllOk"\)\)/.test(INDEX));
  check("错误仍走红色区域", /\$\("err"\)\.textContent = t\("copyAllFail"\)/.test(INDEX));
  check("showToast 是函数", typeof w.eval("showToast") === "function");

  // The toast has to fade on its own.
  const toastLive = w.eval(`(() => {
    showToast('ok');
    const el = document.getElementById('toast');
    return JSON.stringify({ text: el.textContent, on: el.classList.contains('on'),
      bg: getComputedStyle(el).backgroundColor, color: getComputedStyle(el).color });
  })()`);
  const tl = JSON.parse(toastLive);
  check("toast 显示出来", tl.on === true, JSON.stringify(tl));
  check("toast 背景是主色不是红色", !tl.bg.includes("163, 52"), tl.bg);

  // ---------------------------------------------------------- 断言37
  console.log("\n=== 断言37: 预览过期提示 ===");
  check("页面上有过期提示条", /id="stale"/.test(INDEX));
  check("过期提示有文案 key", /staleNote:/.test(INDEX));
  check("三种语言都有 staleNote", (INDEX.match(/staleNote:/g) || []).length === 3,
        `${(INDEX.match(/staleNote:/g) || []).length} 处`);
  check("invalidate 会标记预览过期", /markStale\(\)/.test(INDEX));
  check("重新生成会清除过期标记", /clearStale\(\)/.test(INDEX));
  check("过期条带自己的重新生成按钮", /id="staleRegen"/.test(INDEX));

  const staleLive = w.eval(`(() => {
    // generate a preview first
    document.getElementById('rc').value = 'VIE1040';
    const g = document.querySelector('.guest');
    g.querySelector('.gn').value = 'NGUYEN VAN A';
    g.querySelector('.dd').value = '07';
    g.querySelector('.dd').dispatchEvent(new Event('input', {bubbles:true}));
    g.querySelector('.mm').value = '09';
    g.querySelector('.mm').dispatchEvent(new Event('input', {bubbles:true}));
    g.querySelector('.yy').value = '1992';
    g.querySelector('.yy').dispatchEvent(new Event('input', {bubbles:true}));
    document.getElementById('gen').click();
    const afterGen = {
      pvShown: !document.getElementById('pv').classList.contains('hide'),
      staleHidden: document.getElementById('stale').classList.contains('hide'),
      paperDim: document.getElementById('paper').classList.contains('dim')
    };
    // now change something
    g.querySelector('.gn').value = 'NGUYEN VAN B';
    g.querySelector('.gn').dispatchEvent(new Event('input', {bubbles:true}));
    const afterEdit = {
      staleHidden: document.getElementById('stale').classList.contains('hide'),
      paperDim: document.getElementById('paper').classList.contains('dim'),
      sendDisabled: document.getElementById('send').disabled
    };
    return JSON.stringify({ afterGen, afterEdit });
  })()`);
  const sl = JSON.parse(staleLive);
  check("生成后预览显示且没有过期提示", sl.afterGen.pvShown && sl.afterGen.staleHidden,
        JSON.stringify(sl.afterGen));
  check("生成后表格不是灰的", sl.afterGen.paperDim === false);
  check("改动后过期提示出现", sl.afterEdit.staleHidden === false, JSON.stringify(sl.afterEdit));
  check("改动后表格变灰", sl.afterEdit.paperDim === true);
  check("改动后发送按钮禁用", sl.afterEdit.sendDisabled === true);
  dom.window.close();

  // ---------------------------------------------------------- 断言38
  console.log("\n=== 断言38: library 加载/空/失败三种状态 ===");
  check("有 setListState 函数", /function setListState\(state, message\)/.test(LIBRARY));
  check("loading 状态有文案", /Loading…/.test(LIBRARY));
  check("empty 状态有文案", /No matching projects/.test(LIBRARY));
  check("error 状态有重试按钮", /id="retryBtn"/.test(LIBRARY));
  check("loadList 有 try/catch", /catch \(e\) \{\s*\n\s*setListState\("error"/.test(LIBRARY));
  check("三种状态都有样式", /\.state\{/.test(LIBRARY) && /\.spinner\{/.test(LIBRARY));

  // A failing request must show the error state, not a blank grid.
  const libDom = makeDom(LIBRARY, {
    fetch: async () => { throw new Error("network down"); },
  });
  const lw = libDom.window;
  await new Promise((r) => setTimeout(r, 500));
  const errState = lw.eval(`(() => {
    const grid = document.getElementById('grid');
    return JSON.stringify({ text: grid.textContent.trim().slice(0, 60),
      hasRetry: !!document.getElementById('retryBtn') });
  })()`);
  const es = JSON.parse(errState);
  check("请求失败时显示错误文案", es.text.length > 0, es.text);
  check("请求失败时有重试按钮", es.hasRetry === true);
  libDom.window.close();

  // A successful empty list shows the empty state.
  const libDom2 = makeDom(LIBRARY, {
    payload: { ok: true, total: 0, projects: [], facets: { category: [] } },
  });
  const lw2 = libDom2.window;
  await new Promise((r) => setTimeout(r, 500));
  const emptyState = lw2.eval(`document.getElementById('grid').textContent.trim().slice(0, 60)`);
  check("空列表显示空状态文案", emptyState.length > 0, emptyState);
  libDom2.window.close();

  // ---------------------------------------------------------- 断言39
  console.log("\n=== 断言39: 卡片是链接，可键盘访问 ===");
  const projHtml = (LIBRARY.match(/return `<a class="proj"[\s\S]*?`;/) || [""])[0];
  check("卡片是 <a> 标签", /<a class="proj"/.test(projHtml));
  check("卡片有 href", /href="#\$\{esc\(p\.slug\)\}"/.test(projHtml));
  check("卡片有 focus 样式", /\.proj:focus-visible\{/.test(LIBRARY));
  check("链接去掉了下划线", /\.proj\{[^}]*text-decoration:none/.test(LIBRARY));
  check("没有 tabindex 补丁（真链接不需要）", !/tabindex/.test(LIBRARY));

  const libDom3 = makeDom(LIBRARY, {
    payload: {
      ok: true, total: 1, facets: { category: [] },
      projects: [{ slug: "demo", title: "Demo", category: "x", region: "y", summary: "s" }],
    },
  });
  const lw3 = libDom3.window;
  await new Promise((r) => setTimeout(r, 500));
  const cardInfo = lw3.eval(`(() => {
    const a = document.querySelector('.proj');
    if (!a) return JSON.stringify({ found: false });
    return JSON.stringify({
      found: true,
      tag: a.tagName,
      href: a.getAttribute('href'),
      tabbable: a.tabIndex >= 0,
      focusable: typeof a.focus === 'function'
    });
  })()`);
  const ci = JSON.parse(cardInfo);
  check("渲染出的卡片是 A 元素", ci.tag === "A", ci.tag);
  check("href 指向 slug", ci.href === "#demo", String(ci.href));
  check("可以用 Tab 聚焦", ci.tabbable === true);
  libDom3.window.close();

  // ---------------------------------------------------------- 断言40
  console.log("\n=== 断言40: 详情页有历史记录 ===");
  check("用了 pushState", /history\.pushState/.test(LIBRARY));
  check("用了 popstate", /addEventListener\("popstate"/.test(LIBRARY));
  check("用了 hashchange", /addEventListener\("hashchange"/.test(LIBRARY));
  check("返回按钮走 history.back", /history\.back\(\)/.test(LIBRARY));
  check("详情页有 slug 状态", /currentSlug/.test(LIBRARY));
  check("标题跟着项目变", /document\.title = `\$\{p\.title\}/.test(LIBRARY));

  const libDom4 = makeDom(LIBRARY, {
    payload: { ok: true, total: 0, projects: [], facets: { category: [] } },
    fetch: async (url) => {
      const u = String(url);
      if (u.includes("/api/project/")) {
        return { ok: true, status: 200, json: async () => ({ project: { slug: "demo", title: "Demo Project", category: "x", region: "y", rating: 3 } }) };
      }
      return { ok: true, status: 200, json: async () => ({ ok: true, total: 0, projects: [], facets: { category: [] } }) };
    },
  });
  const lw4 = libDom4.window;
  await new Promise((r) => setTimeout(r, 500));
  const hist = await lw4.eval(`(async () => {
    const before = history.length;
    await openProject('demo');
    return JSON.stringify({ before, after: history.length, hash: location.hash,
      title: document.title });
  })()`);
  const hi = JSON.parse(hist);
  check("打开项目后 hash 变成 slug", hi.hash === "#demo", hi.hash);
  check("打开项目后历史增加了", hi.after > hi.before, `${hi.before} -> ${hi.after}`);
  check("标题带上了项目名", /Demo Project/.test(hi.title), hi.title);
  libDom4.window.close();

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
