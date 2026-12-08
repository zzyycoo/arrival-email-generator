/**
 * P1 生日校验测试 —— 直接在页面里验证"哪个分支被命中",
 * 不做消息文本反查 (那是脆弱的字符串匹配, 不是行为验证)。
 *
 * 做法: 给 validateDateGroup 传一组日期, 然后检查返回的 msg 是否等于
 * 对应 key 经 t() 插值后的结果。t() 是页面自己的函数, 插值参数从
 * validateDateGroup 里传什么我们就知道什么。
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

  console.log("\n=== 生日校验: 用页面自己的 t() 生成期望值 ===");

  // 在页面内跑, 直接比较 msg === t(key, params)
  const run = (d, m, y) =>
    w.eval(`
      (() => {
        const g = document.createElement('div');
        g.innerHTML =
          '<div class="dt">' +
          '<div><input class="dd" maxlength="2" value="${String(d).padStart(2,'0')}"><small>x</small></div>' +
          '<div><input class="mm" maxlength="2" value="${String(m).padStart(2,'0')}"><small>x</small></div>' +
          '<div><input class="yy" maxlength="4" value="${y}"><small>x</small></div>' +
          '</div>';
        document.body.appendChild(g);
        const res = validateDateGroup(g);
        g.remove();
        return res;
      })()
    `);

  // 页面内的判定: 用每个 key 的所有可能插值组合去匹配 msg。
  // errDayRange 需要 {y}{m}{d}{d2}, errMonthRange 需要 {m} — 参数写死
  // 就只能匹配到那一个组合, 所以这里把候选参数做成可枚举的。
  const whichKey = (msg, ctx) =>
    w.eval(`
      (() => {
        const msg = ${JSON.stringify(msg)};
        const ctx = ${JSON.stringify(ctx)};
        const cands = [
          ['errDobIncomplete', [{}]],
          ['errMonthRange', [{m: ctx.m}]],
          ['errDayRange', [{y: ctx.y, m: ctx.m, d: ctx.dim, d2: ctx.d}]],
          ['errDobToday', [{}]],
          ['errDobFuture', [{}]],
        ];
        for (const [k, variants] of cands) {
          for (const p of variants) {
            if (t(k, p) === msg) return k;
          }
        }
        return 'UNKNOWN:' + msg;
      })()
    `);

  const TODAY = new Date();
  const Y = TODAY.getFullYear();
  const M = TODAY.getMonth() + 1;
  const D = TODAY.getDate();

  const cases = [
    ["填今天 -> errDobToday", D, M, Y, "errDobToday"],
    ["填本月未来一天 -> errDobFuture", D + 1, M, Y, "errDobFuture"],
    ["填下月同一天 -> errDobFuture", D, M + 1 > 12 ? 1 : M + 1, M + 1 > 12 ? Y + 1 : Y, "errDobFuture"],
    ["填明年 -> errDobFuture", 1, 1, Y + 1, "errDobFuture"],
    ["填 2/30 -> errDayRange", 30, 2, 1990, "errDayRange"],
    ["填 4/31 -> errDayRange", 31, 4, 1990, "errDayRange"],
    ["填 13 月 -> errMonthRange", 1, 13, 1990, "errMonthRange"],
    ["填 0 月 -> errMonthRange", 1, 0, 1990, "errMonthRange"],
  ];

  for (const [name, d, m, y, expect] of cases) {
    const res = run(d, m, y);
    // daysInMonth 是页面自己的函数, 用它算该月天数
    const dim = w.eval(`daysInMonth(${y}, ${m})`);
    const key = res.ok ? "PASS_OK" : whichKey(res.msg, { d, m, y, dim });
    check(name, key === expect, `ok=${res.ok} key=${key} (期望 ${expect})`);
  }

  // 应该通过的
  const okCases = [
    ["填昨天 -> 通过", D - 1 > 0 ? D - 1 : 28, M, Y],
    ["填去年 -> 通过", 15, 6, Y - 1],
    ["填 1990 -> 通过", 1, 1, 1990],
    ["填 2/28/1990 (闰年前一年) -> 通过", 28, 2, 1990],
    ["填 2/29/1996 (闰年) -> 通过", 29, 2, 1996],
  ];
  for (const [name, d, m, y] of okCases) {
    const res = run(d, m, y);
    check(name, res.ok === true, `ok=${res.ok} msg="${res.msg || ""}"`);
  }

  // 边界: 2/29 平年应报错
  const leapBad = run(29, 2, 1990);
  check("填 2/29/1990 (平年) -> errDayRange", !leapBad.ok, `ok=${leapBad.ok}`);

  console.log("\n=== 汇总 ===");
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
