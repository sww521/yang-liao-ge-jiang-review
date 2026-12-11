'use strict';
/* 专用验收包 projectGuard 路径测试：真实提取 ALLOWED_PROJECT_PATHS /
 * normalizeProjectPathForCompare / projectGuard，仅注入 Editor.Project.path。
 * Mock ≠ Creator 实机验证。 */
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'ylgj-prefab-auto', 'main.js'), 'utf8');
function slice(a, b) {
  const i = src.indexOf(a), j = src.indexOf(b, i);
  if (i < 0 || j < 0) { process.stdout.write('FAIL extract ' + a + '\n'); process.exit(1); }
  return src.slice(i, j);
}
const body = slice('const ALLOWED_PROJECT_PATHS', '\n// ---- asset-db 查询');
let pass = 0, fail = 0;
function check(id, label, cond) {
  process.stdout.write((cond ? 'PASS ' : 'FAIL ') + id + ' ' + label + '\n');
  if (cond) pass++; else fail++;
}
function guardWith(projPath) {
  const logs = [];
  const sandbox = {
    path: require('path'),
    Editor: { Project: { path: projPath } },
    log: m => logs.push(m), warn: m => logs.push(m), error: m => logs.push(m),
  };
  const keys = Object.keys(sandbox);
  const api = new Function(...keys, body + '\nreturn { ALLOWED_PROJECT_PATHS, projectGuard };')(...keys.map(k => sandbox[k]));
  return { ok: api.projectGuard(), allowed: api.ALLOWED_PROJECT_PATHS, logs };
}
const ACC = 'D:\\桌面文件\\yang-liao-ge-jiang-v041-stage1-acceptance';
let r = guardWith(ACC);
check('G1', '登记表只有专用验收路径一条', r.allowed.length === 1 && r.allowed[0] === ACC);
check('G2', '验收路径放行', r.ok === true);
check('G3', '验收路径尾斜杠变体放行', guardWith(ACC + '\\').ok === true);
check('G4', '验收路径大小写变体放行(Windows语义)', guardWith(ACC.toUpperCase()).ok === true);
check('G5', '现有测试工程路径拒绝', guardWith('D:\\桌面文件\\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\\yang-liao-ge-jiang-v2-sheep-test').ok === false);
check('G6', '正式工程形路径拒绝', guardWith('D:\\桌面文件\\yang-liao-ge-jiang').ok === false);
check('G7', '正式工程v2形路径拒绝', guardWith('D:\\桌面文件\\yang-liao-ge-jiang-v2').ok === false);
check('G8', '相对路径拒绝', guardWith('yang-liao-ge-jiang-v041-stage1-acceptance').ok === false);
check('G9', 'UNC路径拒绝', guardWith('\\\\server\\share\\yang-liao-ge-jiang-v041-stage1-acceptance').ok === false);
check('G10', '空路径拒绝', guardWith('').ok === false);
check('G11', '其他目录同名拒绝', guardWith('C:\\桌面文件\\yang-liao-ge-jiang-v041-stage1-acceptance').ok === false);
check('G12', '子目录路径拒绝', guardWith(ACC + '\\sub').ok === false);
process.stdout.write('TOTAL pass=' + pass + ' fail=' + fail + '\n');
process.exit(fail ? 1 : 0);
