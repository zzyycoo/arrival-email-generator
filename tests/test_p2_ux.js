/**
 * P2 回归测试 —— index.html 的体验类修复。
 *
 * P2-1  切语言不再虚增"生成预览"统计
 * P2-2  mailto 失败时给出提示并弹出手动面板
 * P2-3  <html lang> 和 document.title 随语言更新
 * P2-4  两处复制提示走 i18n 字典, 三语齐全
 *
 * 用 jsdom 跑逻辑部分 (统计计数、i18n 键、lang/title 同步)。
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

(async () => {
  const html = fs.readFileSync(path.join(REPO, "index.html"), "utf8");
  const vc = new VirtualConsole();
  vc.on("jsdomError", () => {});
  const dom = new JSDOM(html, {
    runScripts: "dangerously",
    url: "https://zzyycoo.github.io/arrival-email-generator/index.html",
    virtualConsole: vc,
    beforeParse(window) {
      window.fetch = async () => ({ ok: true, status: 200, json: async () => ({ ok: true }) });
      window.matchMedia =
        window.matchMedia ||
        (() => ({ matches: false, addListener() {}, removeListener() {} }));
    },
  });
  const w = dom.window;
  await new Promise((r) => setTimeout(r, 400));

  // ------------------------------------------------------------ P2-1
  console.log("\n=== P2-1: 切语言不虚增统计 ===");
  check("renderPreview 是函数", typeof w.eval("renderPreview") === "function");
  const genFn = w.eval("String($(\"gen\").onclick)");
  check("gen.onclick 里调用 renderPreview", /renderPreview\(\)/.test(genFn));
  check("gen.onclick 里调用 reportUsage", /reportUsage\("generate"/.test(genFn));

  // 语言切换那段源码不能有 $("gen").click()
  const lsStart = html.indexOf('$(\"langbar\").querySelectorAll');
  const lsEnd = html.indexOf('});', lsStart) + 3;
  const langSwitchBlock = html.slice(lsStart, lsEnd);
  check("语言切换不调用 gen.click()", !/\$\("gen"\)\.click\(\)/.test(langSwitchBlock),
        langSwitchBlock.replace(/\s+/g, " ").slice(0, 100));
  check("语言切换调用 renderPreview()", /renderPreview\(\)/.test(langSwitchBlock));

  // ------------------------------------------------------------ P2-3
  console.log("\n=== P2-3: lang / title 随语言更新 ===");
  for (const lang of ["zh", "en", "vi"]) {
    w.eval(`LANG = "${lang}"; applyI18n();`);
    const htmlLang = w.document.documentElement.getAttribute("lang");
    const title = w.document.title;
    const expectLang = lang === "zh" ? "zh-CN" : lang;
    check(`${lang}: html lang = ${expectLang}`, htmlLang === expectLang, `实际 "${htmlLang}"`);
    check(`${lang}: title 已本地化`, title && title.length > 0 && title !== "Arrival Email Generator" || lang === "en",
          `"${title}"`);
  }

  // ------------------------------------------------------------ P2-4
  console.log("\n=== P2-4: 复制提示走 i18n ===");
  for (const lang of ["zh", "en", "vi"]) {
    const o = JSON.parse(w.eval(`JSON.stringify(I18N.${lang})`));
    check(`${lang}: 有 copyAllOk`, !!o.copyAllOk, o.copyAllOk || "");
    check(`${lang}: 有 copyAllFail`, !!o.copyAllFail, o.copyAllFail || "");
    check(`${lang}: 有 pageTitle`, !!o.pageTitle, o.pageTitle || "");
  }
  // 代码里用的是 t() 而不是硬编码
  check("代码用 t(\"copyAllOk\")", /t\("copyAllOk"\)/.test(html));
  check("代码用 t(\"copyAllFail\")", /t\("copyAllFail"\)/.test(html));
  check("没有残留硬编码赋值", !/textContent = "已复制全部内容/.test(html));
  check("没有残留硬编码失败文案", !/textContent = "自动复制失败/.test(html));

  // ------------------------------------------------------------ P2-2
  console.log("\n=== P2-2: mailto 失败有提示 ===");
  check("mailtoSupported 是函数", typeof w.eval("mailtoSupported") === "function");
  const sendBlock = (html.match(/\$\("send"\)\.onclick[\s\S]*?\n\};/) || [""])[0];
  check("send 里有 opened 标志", /let opened = false/.test(sendBlock));
  check("send 里 try/catch 包住 location.href", /try \{[\s\S]*window\.location\.href = url;[\s\S]*\} catch/.test(sendBlock));
  check("失败时弹出手动面板", /if \(!copied \|\| !opened\) showManualPanel\(\);/.test(sendBlock));
  check("失败时给出提示", /if \(!opened\) \{[\s\S]*noMailApp/.test(sendBlock));

  // ------------------------------------------------------------ 汇总
  console.log("\n" + "=".repeat(60));
  const passed = results.filter((r) => r.pass).length;
  const failed = results.filter((r) => !r.pass).length;
  console.log(`RESULT: ${passed}/${results.length} passed, ${failed} failed`);
  if (failed) {
    console.log("\nFAILED:");
    results.filter((r) => !r.pass).forEach((r) => console.log(`  - ${r.name}  ${r.detail}`));
  }
  dom.window.close();
  process.exit(failed ? 1 : 0);
})();
