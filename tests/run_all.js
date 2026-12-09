/**
 * 跑全部回归测试。
 *   node tests/run_all.js
 *
 * 每个测试文件自己跑自己, 任何一项失败都会让进程返回非零。
 */
const { execFileSync } = require("child_process");
const path = require("path");

const FILES = ["test_p0_security.js", "test_dob.js", "test_p2_ux.js", "test_v127.js", "test_v128.js", "test_v129.js", "test_v130.js"];
let failed = 0;

for (const f of FILES) {
  console.log(`\n${"=".repeat(60)}\n>>> ${f}\n${"=".repeat(60)}`);
  try {
    const out = execFileSync("node", [path.join(__dirname, f)], {
      encoding: "utf8",
      stdio: "pipe",
    });
    console.log(out);
  } catch (e) {
    failed++;
    console.log(e.stdout || "");
    console.log(e.stderr || "");
    console.log(`>>> ${f} FAILED`);
  }
}

console.log(`\n${"=".repeat(60)}`);
console.log(failed === 0 ? "ALL SUITES PASSED" : `${failed} SUITE(S) FAILED`);
process.exit(failed ? 1 : 0);
