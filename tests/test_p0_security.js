/**
 * P0 回归测试 —— 用 jsdom 真跑 library.html 的脚本。
 *
 * 验证三件事:
 *   1. adminCard 用 .hide 类控制, 不再被内联 display:none 卡住
 *   2. 密码校验走 /api/stats, 401 时不放行 (旧版任何密码都过)
 *   3. safeUrl 拦截 javascript: 协议
 */
(async () => {
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");

const REPO = path.join(__dirname, "..");
const results = [];

function check(name, pass, detail) {
  results.push({ name, pass, detail: detail || "" });
  console.log(`  ${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
}

function makeDom(htmlPath, fetchImpl) {
  const html = fs.readFileSync(path.join(REPO, htmlPath), "utf8");
  const vc = new VirtualConsole();
  vc.on("jsdomError", (e) => {
    // 忽略资源加载类错误
    if (!/Could not load|not implemented/i.test(e.message)) {
      console.log("    [jsdomError]", e.message.slice(0, 160));
    }
  });
  const dom = new JSDOM(html, {
    runScripts: "dangerously",
    url: "https://zzyycoo.github.io/arrival-email-generator/library.html",
    virtualConsole: vc,
    beforeParse(window) {
      window.fetch = fetchImpl;
      window.matchMedia =
        window.matchMedia ||
        (() => ({ matches: false, addListener() {}, removeListener() {} }));
    },
  });
  return dom;
}

// ---------------------------------------------------------------- test 1
console.log("\n=== TEST 1: adminCard 可见性 ===");
{
  const dom = makeDom("library.html", async () => ({
    ok: true, status: 200, json: async () => ({ ok: true, projects: [], facets: { category: [] }, total: 0, pages: 0, page: 1, per_page: 10 }),
  }));
  await new Promise((r) => setTimeout(r, 300));
  const el = dom.window.document.getElementById("adminCard");
  const hasHideClass = el.classList.contains("hide");
  const inlineDisplay = el.getAttribute("style");
  // 脚本执行后应该已经 remove("hide")
  check("adminCard 无内联 display:none", !/display\s*:\s*none/i.test(inlineDisplay || ""),
        `style="${inlineDisplay}"`);
  check("adminCard 脚本执行后 hide 类已移除", !hasHideClass,
        `class="${el.className}"`);
  dom.window.close();
}

// ---------------------------------------------------------------- test 2
console.log("\n=== TEST 2: 密码校验 ===");
{
  const calls = [];
  // 模拟服务端: /api/stats 密码错 -> 401, /api/projects 公开 -> 200
  const fetchImpl = async (url, opts) => {
    calls.push({ url: String(url), headers: (opts && opts.headers) || {} });
    if (String(url).includes("/api/stats")) {
      const pw = (opts && opts.headers && opts.headers["X-Admin-Password"]) || "";
      if (pw === "correct-password") {
        return { ok: true, status: 200, json: async () => ({ ok: true, totals: {} }) };
      }
      return { ok: false, status: 401, json: async () => ({ ok: false, error: "unauthorized" }) };
    }
    return {
      ok: true, status: 200,
      json: async () => ({ ok: true, projects: [], facets: { category: [] }, total: 0, pages: 0, page: 1, per_page: 10 }),
    };
  };

  const dom = makeDom("library.html", fetchImpl);
  const w = dom.window;
  await new Promise((r) => setTimeout(r, 300));

  const lock = w.document.getElementById("lock");
  const adminBody = w.document.getElementById("adminBody");
  const aErr = w.document.getElementById("aErr");
  const go = w.document.getElementById("go");
  const pw = w.document.getElementById("pw");

  // --- 错误密码 ---
  pw.value = "wrong-password";
  go.click();
  await new Promise((r) => setTimeout(r, 400));
  check("错误密码: 未放行 (adminBody 仍隐藏)",
        adminBody.style.display === "none",
        `adminBody.style.display="${adminBody.style.display}"`);
  check("错误密码: 显示错误提示",
        /密码错误|Wrong password/.test(aErr.textContent),
        `aErr="${aErr.textContent}"`);
  check("错误密码: 探测请求带了密码头",
        calls.some((c) => c.url.includes("/api/stats") && c.headers["X-Admin-Password"] === "wrong-password"),
        `${calls.length} 次请求`);

  // --- 正确密码 ---
  calls.length = 0;
  pw.value = "correct-password";
  go.click();
  await new Promise((r) => setTimeout(r, 400));
  check("正确密码: 放行 (adminBody 显示)",
        adminBody.style.display === "block",
        `adminBody.style.display="${adminBody.style.display}"`);
  check("正确密码: 锁定区隐藏",
        lock.style.display === "none",
        `lock.style.display="${lock.style.display}"`);

  dom.window.close();
}

// ---------------------------------------------------------------- test 3
console.log("\n=== TEST 3: safeUrl 协议白名单 ===");
{
  const dom = makeDom("library.html", async () => ({
    ok: true, status: 200,
    json: async () => ({
      ok: true, projects: [], facets: { category: [] }, total: 0, pages: 0, page: 1, per_page: 10,
    }),
  }));
  const w = dom.window;
  await new Promise((r) => setTimeout(r, 300));

  const safeUrl = w.eval("safeUrl");
  check("safeUrl 是函数", typeof safeUrl === "function");
  if (typeof safeUrl === "function") {
    check("http 放行", safeUrl("http://example.com/a") === "http://example.com/a");
    check("https 放行", safeUrl("https://example.com/b") === "https://example.com/b");
    check("HTTPS 大写放行", safeUrl("HTTPS://EXAMPLE.COM/c") === "HTTPS://EXAMPLE.COM/c");
    check("javascript: 被拦截", safeUrl("javascript:alert(1)") === "", `got="${safeUrl("javascript:alert(1)")}"`);
    check("JaVaScRiPt: 混合大小写被拦截", safeUrl("JaVaScRiPt:alert(1)") === "");
    check("data: 被拦截", safeUrl("data:text/html,<script>x</script>") === "");
    check("vbscript: 被拦截", safeUrl("vbscript:msgbox") === "");
    check("前导空格绕过被拦截", safeUrl("   javascript:alert(1)") === "");
    check("空串返回空", safeUrl("") === "");
    check("null 返回空", safeUrl(null) === "");
  }

  dom.window.close();
}

// ---------------------------------------------------------------- test 4
console.log("\n=== TEST 4: 注入进 DOM 后不产生可执行链接 ===");
{
  const dom = makeDom("library.html", async (url) => {
    console.log("    [fetch]", String(url).slice(0, 90));
    if (String(url).includes("/api/project?")) {
      return {
        ok: true, status: 200,
        json: async () => ({
          ok: true,
          title: "test", detail: "d", notes: "",
          url: "javascript:window.__pwned=1",
        }),
      };
    }
    return {
      ok: true, status: 200,
      json: async () => ({ ok: true, projects: [], facets: { category: [] }, total: 0, pages: 0, page: 1, per_page: 10 }),
    };
  });
  const w = dom.window;
  await new Promise((r) => setTimeout(r, 300));

  // 直接调 openProject 的渲染路径
  const dLink = w.document.getElementById("dLink");
  w.eval(`
    const link = safeUrl("javascript:window.__pwned=1");
    document.getElementById("dLink").innerHTML = link
      ? '链接 · Link: <a href="' + esc(link) + '">' + esc(link) + '</a>'
      : "";
  `);
  const anchors = dLink.querySelectorAll("a");
  check("javascript: url 不生成 <a> 元素", anchors.length === 0,
        `${anchors.length} 个 anchor`);
  check("dLink 内容为空", dLink.innerHTML.trim() === "", `innerHTML="${dLink.innerHTML}"`);

  dom.window.close();
}

// ---------------------------------------------------------------- summary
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
