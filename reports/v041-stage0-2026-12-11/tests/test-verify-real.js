'use strict';
/**
 * v0.4.1 阶段0 第二轮：真实七项文件校验 Mock。
 * 实际执行 main.js 中 verifyPrefabFile() / verifyPrefabFileSafe() 的真实实现
 * （连同其真实依赖 checkGlbFile / readAndValidateGlbMeta / diskPrefabState /
 * collectPrefabRefs / 路径函数，全部从 main.js 逐字提取），不把被测函数
 * 替换成固定返回值。唯一注入的是 Editor.Project.path，指向隔离目录内
 * tests/fixtures-verify/project/ 合成工程。
 * 夹具全部为本脚本生成的合成 Mock 文件（合成 UUID），不是 Creator 实机
 * 数据，不得声称是实机验证。Mock ≠ Creator 实机验证。
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const src = fs.readFileSync(path.join(__dirname, '..', 'ylgj-prefab-auto', 'main.js'), 'utf8');
function slice(a, b) {
  const i = src.indexOf(a), j = src.indexOf(b, i);
  if (i < 0 || j < 0) { process.stdout.write('FAIL extract ' + a + '\n'); process.exit(1); }
  return src.slice(i, j);
}
const body =
  slice('function prefabUrl(', '// ---- 安全门') +
  slice('const UUID_RE', '\nfunction checkGlbFile') +
  slice('function checkGlbFile', '// v0.4.1：从已校验') +
  slice('function diskPrefabState', 'function diskEvidence') +
  slice('function collectPrefabRefs', '// ---- 核心');

const PROJECT = path.join(__dirname, 'fixtures-verify', 'project');
const LEVEL1 = path.join(PROJECT, 'assets', 'resources', 'level1');
fs.mkdirSync(LEVEL1, { recursive: true });
fs.writeFileSync(path.join(__dirname, 'fixtures-verify', 'README.txt'),
  '合成 Mock 夹具：由 tests/test-verify-real.js 生成，UUID 为合成值，\n' +
  '不是 Creator 实机数据，不得声称是实机验证。不进交付 ZIP。\n', 'utf8');

const sandbox = {
  fs, path, crypto,
  Editor: { Project: { path: PROJECT } },
  LEVEL1_URL_PREFIX: 'db://assets/resources/level1/',
  log: () => {}, warn: () => {}, error: () => {},
};
const api = new Function(...Object.keys(sandbox),
  body + '\nreturn { verifyPrefabFile, verifyPrefabFileSafe, checkGlbFile, readAndValidateGlbMeta };'
)(...Object.values(sandbox));

// 合成 UUID（明显合成值，非真实工程 UUID）
const GLB_UUID = '00000000-0000-4000-8000-0000000000aa';
const PREFAB_UUID = '00000000-0000-4000-8000-0000000000bb';
const OTHER_UUID = '00000000-0000-4000-8000-0000000000cc';
const SUB_ID = 'abc12';

function glbBuf(magic, version, declaredLen, total) {
  const buf = Buffer.alloc(total || 20);
  buf.write(magic, 0, 'ascii');
  buf.writeUInt32LE(version, 4);
  buf.writeUInt32LE(declaredLen === null ? buf.length : declaredLen, 8);
  return buf;
}
function prefabJson(meshRef) {
  return JSON.stringify([
    { __type__: 'cc.Prefab', _name: 'mock' },
    { __type__: 'cc.Node', _name: 'mock-asset', _components: [{ __id__: 2 }] },
    { __type__: 'cc.MeshRenderer', _mesh: meshRef },
  ]);
}
const VALID_MESH = { __uuid__: GLB_UUID + '@' + SUB_ID, __expectedType__: 'cc.Mesh' };
// 每个用例一个独立资产名，先铺全套有效夹具，再按 mutate 改一处。
function setup(name, mutate) {
  const f = {
    prefab: path.join(LEVEL1, name + '.prefab'),
    prefabMeta: path.join(LEVEL1, name + '.prefab.meta'),
    glb: path.join(LEVEL1, name + '.glb'),
    glbMeta: path.join(LEVEL1, name + '.glb.meta'),
  };
  fs.writeFileSync(f.prefab, prefabJson(VALID_MESH), 'utf8');
  fs.writeFileSync(f.prefabMeta, JSON.stringify({ uuid: PREFAB_UUID }), 'utf8');
  fs.writeFileSync(f.glb, glbBuf('glTF', 2, null));
  fs.writeFileSync(f.glbMeta, JSON.stringify({
    uuid: GLB_UUID,
    subMetas: { [SUB_ID]: { uuid: GLB_UUID + '@' + SUB_ID, importer: 'gltf-scene', id: SUB_ID, imported: true, name: name + '.prefab' } },
  }), 'utf8');
  if (mutate) mutate(f);
  return f;
}

let pass = 0, fail = 0;
function check(id, label, cond, detail) {
  const shown = detail ? String(detail).split(PROJECT).join('<fixtures-project>') : '';
  process.stdout.write((cond ? 'PASS ' : 'FAIL ') + id + ' ' + label + (shown ? ' :: ' + shown : '') + '\n');
  if (cond) pass++; else fail++;
}
function expectFail(id, label, name, reasonPart) {
  const r = api.verifyPrefabFile(name, GLB_UUID);
  check(id, label, !r.ok && typeof r.reason === 'string' && r.reason.includes(reasonPart), r.reason);
  return r;
}

// 有效文件 + 有效网格引用通过（真实函数 + Safe 包装）
setup('mock-valid');
let r = api.verifyPrefabFile('mock-valid', GLB_UUID);
check('V0', '有效文件与有效网格引用通过', r.ok && r.meshRefs === 1 && r.nameMatch === false && r.metaSubCount === 1, JSON.stringify(r));
r = api.verifyPrefabFileSafe('mock-valid', GLB_UUID);
check('V0b', 'verifyPrefabFileSafe 有效通过', r.ok === true);

// Prefab 文件本身
setup('mock-no-prefab', f => fs.unlinkSync(f.prefab));
expectFail('V1', 'Prefab文件不存在', 'mock-no-prefab', '文件不存在');
setup('mock-empty', f => fs.writeFileSync(f.prefab, '', 'utf8'));
expectFail('V2', 'Prefab空文件', 'mock-empty', '文件为空');
setup('mock-bad-json', f => fs.writeFileSync(f.prefab, 'not-json{', 'utf8'));
expectFail('V3', 'Prefab非法JSON', 'mock-bad-json', '不是合法 JSON');
setup('mock-bad-top', f => fs.writeFileSync(f.prefab, JSON.stringify([{ __type__: 'cc.Node' }]), 'utf8'));
expectFail('V4', 'Prefab错误顶层结构', 'mock-bad-top', '顶层结构不符合预期');
setup('mock-top-obj', f => fs.writeFileSync(f.prefab, JSON.stringify({ __type__: 'cc.Prefab' }), 'utf8'));
expectFail('V4b', 'Prefab顶层非数组', 'mock-top-obj', '顶层结构不符合预期');

// .prefab.meta（第七项）
setup('mock-no-pmeta', f => fs.unlinkSync(f.prefabMeta));
expectFail('V5', '.prefab.meta缺失', 'mock-no-pmeta', '.prefab.meta 缺失');
setup('mock-bad-pmeta', f => fs.writeFileSync(f.prefabMeta, 'not-json{', 'utf8'));
expectFail('V6', '.prefab.meta损坏', 'mock-bad-pmeta', '损坏或 UUID 无效');
setup('mock-bad-puuid', f => fs.writeFileSync(f.prefabMeta, JSON.stringify({ uuid: 'not-a-uuid' }), 'utf8'));
expectFail('V7', '.prefab.meta UUID无效', 'mock-bad-puuid', '损坏或 UUID 无效');

// GLB 文件头
setup('mock-no-glb', f => fs.unlinkSync(f.glb));
expectFail('V8', 'GLB文件不存在', 'mock-no-glb', 'GLB 文件不存在');
setup('mock-bad-magic', f => fs.writeFileSync(f.glb, glbBuf('XXXX', 2, null)));
expectFail('V9', 'GLB文件头magic错误', 'mock-bad-magic', 'magic 不是 glTF');
setup('mock-bad-ver', f => fs.writeFileSync(f.glb, glbBuf('glTF', 1, null)));
expectFail('V10', 'GLB版本错误', 'mock-bad-ver', '版本不是 2');
setup('mock-bad-len', f => fs.writeFileSync(f.glb, glbBuf('glTF', 2, 999)));
expectFail('V11', 'GLB头内长度不一致', 'mock-bad-len', '与文件大小');
setup('mock-tiny-glb', f => fs.writeFileSync(f.glb, Buffer.alloc(5)));
expectFail('V11b', 'GLB文件过小', 'mock-tiny-glb', '不足 12 字节');

// .glb.meta
setup('mock-no-gmeta', f => fs.unlinkSync(f.glbMeta));
r = expectFail('V12', '.glb.meta缺失无法判定', 'mock-no-gmeta', '.meta 文件不存在');
check('V12b', '.glb.meta缺失带indeterminate', r.indeterminate === true);
setup('mock-gmeta-nosub', f => fs.writeFileSync(f.glbMeta, JSON.stringify({ uuid: GLB_UUID }), 'utf8'));
expectFail('V13', '.glb.meta结构异常无subMetas', 'mock-gmeta-nosub', '没有 subMetas 对象');
setup('mock-gmeta-badsub', f => fs.writeFileSync(f.glbMeta, JSON.stringify({
  uuid: GLB_UUID, subMetas: { [SUB_ID]: { uuid: 'bad' } },
}), 'utf8'));
expectFail('V13b', '.glb.meta子资产uuid非法', 'mock-gmeta-badsub', '没有合法字符串 uuid');
setup('mock-gmeta-badjson', f => fs.writeFileSync(f.glbMeta, 'not-json{', 'utf8'));
expectFail('V13c', '.glb.meta非法JSON', 'mock-gmeta-badjson', '不是合法 JSON');
setup('mock-gmeta-mismatch', f => fs.writeFileSync(f.glbMeta, JSON.stringify({
  uuid: OTHER_UUID,
  subMetas: { [SUB_ID]: { uuid: OTHER_UUID + '@' + SUB_ID } },
}), 'utf8'));
expectFail('V14', '.glb.meta主UUID不一致', 'mock-gmeta-mismatch', '主 uuid 与 asset-db');

// 网格引用
setup('mock-no-mesh', f => fs.writeFileSync(f.prefab, prefabJson(null), 'utf8'));
expectFail('V15', 'Prefab网格引用缺失', 'mock-no-mesh', '找不到指向该 GLB 的网格');
setup('mock-mesh-other', f => fs.writeFileSync(f.prefab,
  prefabJson({ __uuid__: OTHER_UUID + '@' + SUB_ID, __expectedType__: 'cc.Mesh' }), 'utf8'));
expectFail('V15b', '网格引用指向其他GLB', 'mock-mesh-other', '找不到指向该 GLB 的网格');
setup('mock-dangling', f => fs.writeFileSync(f.prefab,
  prefabJson({ __uuid__: GLB_UUID + '@fffff', __expectedType__: 'cc.Mesh' }), 'utf8'));
expectFail('V16', '网格引用悬空子UUID', 'mock-dangling', '悬空引用');
setup('mock-bad-type', f => fs.writeFileSync(f.prefab,
  prefabJson({ __uuid__: GLB_UUID + '@' + SUB_ID, __expectedType__: 'cc.Material' }), 'utf8'));
r = expectFail('V17', 'expectedType不符无法判定', 'mock-bad-type', '__expectedType__ 未表明是 Mesh');
check('V17b', 'expectedType不符带indeterminate', r.indeterminate === true);
setup('mock-no-type', f => fs.writeFileSync(f.prefab,
  prefabJson({ __uuid__: GLB_UUID + '@' + SUB_ID }), 'utf8'));
expectFail('V17c', 'expectedType缺失无法判定', 'mock-no-type', '__expectedType__ 未表明是 Mesh');

// Safe 包装失败也返回结构化结果不抛错
r = api.verifyPrefabFileSafe('mock-no-prefab', GLB_UUID);
check('V18', 'verifyPrefabFileSafe失败结构化返回', r.ok === false && typeof r.reason === 'string', r.reason);

process.stdout.write('TOTAL pass=' + pass + ' fail=' + fail + '\n');
process.exit(fail ? 1 : 0);
