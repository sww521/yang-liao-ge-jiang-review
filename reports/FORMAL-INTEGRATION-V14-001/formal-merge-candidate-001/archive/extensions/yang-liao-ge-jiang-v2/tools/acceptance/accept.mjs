// accept.mjs — 蓬松羊 V2.0 一键静态验收（A 级）
// 用法：node tools/acceptance/accept.mjs [--project <工程根目录>]
// 只读检查，不修改任何工程文件；输出 JSON + Markdown 报告 + 原始日志到 tools/acceptance/out/。
// 退出码：0 = 无失败项；1 = 存在失败项。
// 注意：本检查器只覆盖 A 级（静态文件检查）。B/C/D 级须在 Windows 端用编辑器扩展、
// 预览与真机完成，A 级通过绝不代表 B/C/D 级通过。

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { parseGlb, EXPECTED } from './glb-check.mjs';

export const TOOL_VERSION = '1.1.1';
export const TOOL_NAME = 'sheep-acceptance';

const EXPECTED_TOP_NODES = ['Game', 'Sheep', 'LevelRoot', 'MainCamera', 'UICamera', 'MainLight', 'Canvas'];
const EXPECTED_CLIPS = ['idle', 'charge', 'sprint', 'landing', 'respawn_sheepish', 'intro'];
const SHEEPVIEW_REL = 'assets/scripts/components/SheepView.ts';
const GLB_REL = 'assets/resources/sheep/fluffy-sheep-v2.glb';
const REVIEW_REPO = path.resolve(process.env.HOME || '~', 'workspace/goals/yang-liao-ge-jiang-mini-game/review-repo');

// ---------- 小工具 ----------
const lines = [];
function log(s = '') { lines.push(s); console.log(s); }
function sha256File(p) {
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}
function shanghaiNow() {
  const d = new Date();
  const fmt = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  });
  return fmt.format(d).replace(/\//g, '-');
}
function fileStamp() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  return `${get('year')}${get('month')}${get('day')}-${get('hour')}${get('minute')}${get('second')}`;
}
function gitHead(dir) {
  try {
    return execSync('git rev-parse HEAD', { cwd: dir, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
  } catch {
    return null;
  }
}
function walk(dir, pred, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === 'node_modules') continue;
      walk(p, pred, out);
    } else if (pred(p)) out.push(p);
  }
  return out;
}

// ---------- 检查项 ----------
const items = [];
function add(id, level, name, status, detail) {
  items.push({ id, level, name, status, detail });
}

// ---------- 主流程 ----------
function main() {
  const args = process.argv.slice(2);
  let projectRoot = process.cwd();
  const pi = args.indexOf('--project');
  if (pi >= 0 && args[pi + 1]) projectRoot = path.resolve(args[pi + 1]);
  // 若当前目录不是工程根，向上找含 package.json 的目录
  let root = projectRoot;
  while (!fs.existsSync(path.join(root, 'package.json')) && path.dirname(root) !== root) root = path.dirname(root);
  projectRoot = root;
  const stamp = fileStamp();
  const testTimeShanghai = shanghaiNow();
  const testTimeISO = new Date().toISOString();
  const outDir = path.join(projectRoot, 'tools', 'acceptance', 'out');
  fs.mkdirSync(outDir, { recursive: true });

  log('==============================================================');
  log('蓬松羊 V2.0 一键静态验收（A 级）');
  log(`工具版本：${TOOL_NAME} v${TOOL_VERSION}`);
  log(`测试时间：${testTimeShanghai}（Asia/Shanghai）/ ${testTimeISO}（UTC）`);
  log(`工程目录：${projectRoot}`);
  log('==============================================================');
  log('');

  const glbPath = path.join(projectRoot, GLB_REL);

  // ---- S1：GLB 文件存在 ----
  if (fs.existsSync(glbPath)) {
    add('S1', 'A', 'GLB 文件存在', '通过', GLB_REL);
  } else {
    add('S1', 'A', 'GLB 文件存在', '失败', `缺失：${GLB_REL}`);
    log('GLB 文件不存在，后续 GLB 相关检查无法执行。');
  }

  let glb = null;
  if (fs.existsSync(glbPath)) {
    glb = parseGlb(glbPath);
    log(`GLB：${glb.fileSize} 字节，SHA-256 ${glb.sha256}`);
    log(`GLB：网格 ${glb.meshCount}、材质 ${glb.materialCount}、skin ${glb.skinCount}、骨骼 ${glb.jointCount}、三角面 ${glb.triangleCount}、动画 ${glb.animationCount}、边界边总数 ${glb.boundaryEdgesTotal}`);
    log('');

    // ---- S2：SHA-256 与大小 ----
    const shaOk = glb.sha256 === EXPECTED.sha256;
    const sizeOk = glb.fileSize === EXPECTED.fileSize;
    add('S2', 'A', 'GLB SHA-256 与大小', shaOk && sizeOk ? '通过' : '失败',
      `SHA-256 ${shaOk ? '一致' : '不一致（预期 ' + EXPECTED.sha256 + '，实测 ' + glb.sha256 + '）'}；` +
      `大小 ${sizeOk ? '一致' : '不一致（预期 ' + EXPECTED.fileSize + '，实测 ' + glb.fileSize + '）'}`);
    // ---- S3-S6：结构计数 ----
    add('S3', 'A', 'GLB 结构：网格 29', glb.meshCount === EXPECTED.meshes ? '通过' : '失败', `实测 ${glb.meshCount}，预期 ${EXPECTED.meshes}`);
    // S4 兼核骨骼名：scene.js 逐骨骼采样的准绳是 GLB skin.joints 的 9 个名字，
    // 名字与数量都须与预期完全一致（顺序一致），否则采样无从对齐。
    const jointsOk = glb.jointCount === EXPECTED.joints
      && glb.jointNames.length === EXPECTED.jointNames.length
      && glb.jointNames.every((n, i) => n === EXPECTED.jointNames[i]);
    add('S4', 'A', 'GLB 结构：骨骼 9', jointsOk ? '通过' : '失败',
      `实测 ${glb.jointCount}，预期 ${EXPECTED.joints}；骨骼名 [${glb.jointNames.join(', ')}]，预期 [${EXPECTED.jointNames.join(', ')}]${jointsOk ? '，一致' : '，不一致'}`);
    add('S5', 'A', 'GLB 结构：材质 5', glb.materialCount === EXPECTED.materials ? '通过' : '失败', `实测 ${glb.materialCount}，预期 ${EXPECTED.materials}`);
    add('S6', 'A', 'GLB 结构：三角面 5,872', glb.triangleCount === EXPECTED.triangles ? '通过' : '失败', `实测 ${glb.triangleCount}，预期 ${EXPECTED.triangles}`);
    // ---- S7：6 个动画存在 ----
    const names = glb.animations.map((a) => a.name);
    const missing = EXPECTED.animations.filter((n) => !names.includes(n));
    const extra = names.filter((n) => !EXPECTED.animations.includes(n));
    add('S7', 'A', 'GLB 动画 6 个存在', missing.length === 0 ? '通过' : '失败',
      `实测 [${names.join(', ')}]${missing.length ? '；缺失：' + missing.join(', ') : ''}${extra.length ? '；多余：' + extra.join(', ') : ''}`);
    // ---- S8：动画与骨骼关联 ----
    const assocIssues = glb.issues.filter((i) => i.startsWith('动画 ') || i.startsWith('skin '));
    add('S8', 'A', '动画与骨骼关联', assocIssues.length === 0 ? '通过' : '失败',
      assocIssues.length === 0 ? '全部动画通道 target 节点存在，skin joints 引用有效' : assocIssues.join('；'));
    // ---- S9：Mouth 边界边实测（位置焊接后计数为准） ----
    const mouthMesh = glb.meshes.find((m) => m.nodeNames.some((n) => n.toLowerCase() === 'mouth'));
    const mouthDetail = mouthMesh
      ? `Mouth 所在网格 '${mouthMesh.name}'（节点 Mouth）边界边 ${mouthMesh.boundaryEdges} 条（位置焊接后）`
      : 'GLB 内无名为 Mouth 的节点/网格，无法按名定位 Mouth';
    const s9ok = glb.boundaryEdgesTotal === EXPECTED.boundaryEdgesTotal;
    add('S9', 'A', 'Mouth 边界边实测', s9ok ? '通过' : '失败',
      `${mouthDetail}；全模型边界边总数 ${glb.boundaryEdgesTotal}（位置焊接后），预期 ${EXPECTED.boundaryEdgesTotal}` +
      `；注：直接按索引计数为 ${glb.boundaryEdgesIndexBasedTotal} 条，系 glTF 导出器在法线/UV 接缝处拆分顶点所致，不代表真实破洞，判定以焊接后计数为准` +
      (glb.boundaryEdgesTotal > 0
        ? '；有边界边的网格：' + glb.meshes.filter((m) => m.boundaryEdges > 0)
          .map((m) => `${m.name}（节点 ${m.nodeNames.join('/') || '-'}）${m.boundaryEdges} 条`).join('、')
        : ''));
    // ---- S10：动画时长与结构 ----
    const durLines = [];
    let s10ok = true;
    for (const a of glb.animations) {
      const bad = a.issues.length > 0;
      if (bad) s10ok = false;
      durLines.push(`${a.name}：时长 ${a.duration.toFixed(3)}s、通道 ${a.channels}、采样器 ${a.samplers}、路径 [${[...new Set(a.paths)].join('/')}]${bad ? '；问题：' + a.issues.join('；') : ''}`);
    }
    // 预期时长（V2.0 报告：24fps；idle 2.0s、charge 1.0s、sprint 1.0s、landing 0.75s、respawn 1.5s、intro 1.5s）
    const expectedDur = { idle: 2.0, charge: 1.0, sprint: 1.0, landing: 0.75, respawn_sheepish: 1.5, intro: 1.5 };
    for (const a of glb.animations) {
      const exp = expectedDur[a.name];
      if (exp !== undefined && Math.abs(a.duration - exp) > 0.05) {
        s10ok = false;
        durLines.push(`时长不符：${a.name} 实测 ${a.duration.toFixed(3)}s，预期约 ${exp}s`);
      }
    }
    add('S10', 'A', '动画时长与结构', s10ok ? '通过' : '失败', durLines.join('；'));
    // 解析级其他问题
    const otherIssues = glb.issues.filter((i) => !i.startsWith('动画 ') && !i.startsWith('skin ') && !i.startsWith('网格 '));
    if (otherIssues.length) {
      add('S0', 'A', 'GLB 文件解析', '失败', otherIssues.join('；'));
    }
  }

  // ---- S11：.meta 只读检查 ----
  const metaFiles = walk(path.join(projectRoot, 'assets'), (p) => p.endsWith('.meta'));
  if (metaFiles.length === 0) {
    add('S11', 'A', '.meta 只读检查', '通过', '工作区内 0 个 .meta——预期状态（从未用编辑器打开过），不是缺失；工具未创建任何 .meta');
  } else {
    add('S11', 'A', '.meta 只读检查', '通过', `发现 ${metaFiles.length} 个 .meta（只读检查，未修改）：` + metaFiles.slice(0, 5).map((p) => path.relative(projectRoot, p)).join('、') + (metaFiles.length > 5 ? ` 等 ${metaFiles.length} 个` : ''));
  }

  // ---- S12/S13：场景文件 ----
  const sceneFiles = walk(path.join(projectRoot, 'assets'), (p) => p.endsWith('.scene'));
  if (sceneFiles.length === 0) {
    add('S12', 'A', '场景文件存在性', '警告',
      '测试工作区内无 .scene 文件——预期状态（场景只在用户 Windows 正式工程里）。' +
      '提供场景的办法：从 Windows 正式工程复制 assets/scenes/level1-first-stubborn.scene 进测试工程对应目录，或在正式工程里只读检查；不得凭空编场景。');
    add('S13', 'A', '场景顶层节点', '尚未验证', '无场景文件，无法检查；须提供场景后由扩展（B 级 E5）在编辑器内检查。');
  } else {
    add('S12', 'A', '场景文件存在性', '通过', sceneFiles.map((p) => path.relative(projectRoot, p)).join('、'));
    // 尽力解析场景顶层节点（Cocos .scene 为 JSON 数组，cc.Scene 的 _children 指向顶层节点）
    try {
      const sceneJson = JSON.parse(fs.readFileSync(sceneFiles[0], 'utf8'));
      const arr = Array.isArray(sceneJson) ? sceneJson : [];
      const sceneObj = arr.find((o) => o && o.__type__ === 'cc.Scene');
      let topNames = [];
      if (sceneObj && Array.isArray(sceneObj._children)) {
        topNames = sceneObj._children.map((c) => {
          const o = arr[c.__id__];
          return o && o._name ? o._name : `(id ${c.__id__})`;
        });
      }
      if (topNames.length === 0) {
        add('S13', 'A', '场景顶层节点', '警告', '场景文件结构无法解析出顶层节点（未按预期 cc.Scene/_children 结构），须在编辑器内人工核对。');
      } else {
        const missingTop = EXPECTED_TOP_NODES.filter((n) => !topNames.includes(n));
        add('S13', 'A', '场景顶层节点', missingTop.length === 0 ? '通过' : '失败',
          `顶层节点 [${topNames.join(', ')}]${missingTop.length ? '；缺失：' + missingTop.join(', ') : ''}；注意：工程里没有名为 "GameRoot" 的节点，顶层节点是 Game（挂 GameBootstrap），CameraRig 是运行时挂在 MainCamera 上的组件，不是独立节点。`);
      }
    } catch (e) {
      add('S13', 'A', '场景顶层节点', '警告', `场景文件解析失败（${e.message}），须在编辑器内人工核对。`);
    }
  }

  // ---- S14：SheepView 常量一致 ----
  const svPath = path.join(projectRoot, SHEEPVIEW_REL);
  if (!fs.existsSync(svPath)) {
    add('S14', 'A', 'SheepView 常量一致', '失败', `缺失：${SHEEPVIEW_REL}`);
  } else {
    const src = fs.readFileSync(svPath, 'utf8');
    const problems = [];
    const mPath = src.match(/SHEEP_MODEL_PATH\s*=\s*'([^']+)'/);
    if (!mPath || mPath[1] !== 'sheep/fluffy-sheep-v2') problems.push(`SHEEP_MODEL_PATH 实测 '${mPath ? mPath[1] : '未找到'}'，预期 'sheep/fluffy-sheep-v2'`);
    const mScale = src.match(/SHEEP_MODEL_SCALE\s*=\s*([\d.]+)/);
    if (!mScale || Math.abs(parseFloat(mScale[1]) - 60.71) > 0.001) problems.push(`SHEEP_MODEL_SCALE 实测 '${mScale ? mScale[1] : '未找到'}'，预期 60.71`);
    for (const c of EXPECTED_CLIPS) {
      if (!src.includes(`'${c}'`)) problems.push(`SheepView 缺 CLIP 常量 '${c}'`);
    }
    if (!src.includes('resources.load(SHEEP_MODEL_PATH, Prefab')) problems.push('未找到 resources.load(SHEEP_MODEL_PATH, Prefab) 动态加载调用');
    if (!src.includes('LOOP_CLIPS')) problems.push('未找到 LOOP_CLIPS（循环属性运行时设置）');
    add('S14', 'A', 'SheepView 常量一致', problems.length === 0 ? '通过' : '失败',
      problems.length === 0
        ? "SHEEP_MODEL_PATH='sheep/fluffy-sheep-v2'、SHEEP_MODEL_SCALE=60.71、6 个 CLIP 常量与 GLB 动画名一致；循环由运行时显式设置（idle/sprint=Loop，其余=Normal），GLB 本身不含循环属性"
        : problems.join('；'));
  }

  // ---- S15：工作区完整性 ----
  const need = ['package.json', 'assets/scripts/components/SheepView.ts', GLB_REL, 'tools/verify/sweep.mjs', 'tools/verify/sweep-level1.mjs', 'tools/verify/bootstrap-check.mjs'];
  const missingNeed = need.filter((f) => !fs.existsSync(path.join(projectRoot, f)));
  add('S15', 'A', '工作区完整性', missingNeed.length === 0 ? '通过' : '失败',
    missingNeed.length === 0 ? 'package.json、关键脚本、GLB、测试脚本齐全' : '缺失：' + missingNeed.join('、'));

  // ---- S16：三层架构代码依据（E6b 的静态证据） ----
  // E6 区分三层的前提是代码事实：GameBootstrap 运行时 addComponent(SheepView)；
  // SheepView 经 resources.load 动态加载、instantiate 后实例名 FluffySheepModel、
  // 其上 getComponent(SkeletalAnimation)。三者缺一，E6 的“预期状态”说法即不成立。
  const gbPath = path.join(projectRoot, 'assets/scripts/components/GameBootstrap.ts');
  const gbSrc = fs.existsSync(gbPath) ? fs.readFileSync(gbPath, 'utf8') : null;
  const svSrc = fs.existsSync(svPath) ? fs.readFileSync(svPath, 'utf8') : null;
  const s16problems = [];
  if (!gbSrc) s16problems.push('缺失 GameBootstrap.ts');
  else if (!gbSrc.includes('this.sheepNode.addComponent(SheepView)')) s16problems.push('GameBootstrap.ts 未找到 this.sheepNode.addComponent(SheepView)');
  if (!svSrc) s16problems.push('缺失 SheepView.ts');
  else {
    if (!svSrc.includes('inst.getComponent(SkeletalAnimation)')) s16problems.push('SheepView.ts 未找到 inst.getComponent(SkeletalAnimation)');
    if (!svSrc.includes("inst.name = 'FluffySheepModel'")) s16problems.push("SheepView.ts 未找到实例命名 FluffySheepModel");
    if (!svSrc.includes('resources.load(SHEEP_MODEL_PATH, Prefab')) s16problems.push('SheepView.ts 未找到 resources.load 动态加载');
  }
  add('S16', 'A', '三层架构代码依据（E6b 静态证据）', s16problems.length === 0 ? '通过' : '失败',
    s16problems.length === 0
      ? 'GameBootstrap.onLoad 运行时 addComponent(SheepView)；SheepView.loadModel 经 resources.load 动态加载、instantiate 后实例名 FluffySheepModel、其上 getComponent(SkeletalAnimation)；容器 Sheep 节点本身无组件是架构使然'
      : s16problems.join('；'));

  // ---- B/C/D 级：Node 环境无法执行，逐项列为尚未验证 ----
  const bcd = [
    ['E1', 'B', 'GLB 导入状态（Creator 实际导入）', '须 Windows 端在 Creator 3.8.6 内运行扩展：asset-db query-asset-info 查 imported/invalid。'],
    ['E2', 'B', 'GLB 子资源清单（Mesh/Skeleton/Material/AnimationClip）', '须 Windows 端运行扩展：asset-db subAssets/subMetas 清单。'],
    ['E3', 'B', '动画剪辑正确关联（6 个剪辑名与 GLB 一致，精确匹配）', '须 Windows 端运行扩展：核对 AnimationClip 子资源名（v1.1.0 起精确匹配，idle_loop/Idle/charge2 之类相似名不算匹配）。'],
    ['E4', 'B', '.meta 内容', '须 Windows 端运行扩展：query-asset-meta。测试工作区当前无 .meta，须在 Windows 打开工程、编辑器生成 .meta 后检查。'],
    ['E5', 'B', '场景树（有场景时）', '须 Windows 端运行扩展：scene query-node-tree；须先提供场景文件。'],
    ['E6a', 'B', '组件 ① 场景容器 Sheep 节点', '须 Windows 端运行扩展：容器是空节点，无 SkeletalAnimation 是预期状态，不判失败（v1.1.0 三层区分；v1.1.1：场景已加载但无 Sheep 节点判失败，场景未加载/无法确定标尚未验证，节点不存在 ≠ 空容器）。'],
    ['E6b', 'B', '组件 ② SheepView 组件', '须 Windows 端运行扩展：SheepView 由 GameBootstrap 运行时添加，静态检查无法观测，须预览运行时确认。'],
    ['E6c', 'B', '组件 ③ 运行时动态实例化模型节点', '须 Windows 端运行扩展/预览：检查 FluffySheepModel 实例及其子节点上的 SkeletalAnimation；静态检查拿不到运行时实例时标尚未验证。'],
    ['R1', 'C', '动画采样驱动骨骼（扩展 scene.js 逐骨骼采样 position/rotation/scale）', '须 Windows 端运行扩展：scene.js 加载 GLB 后逐个动画、逐根骨骼采样 position/rotation/scale（v1.1.1 起 5 个采样时刻 0%/25%/50%/75%/100%），保留逐骨骼原始数据；采样异常标失败/尚未验证，不判通过。抽样不能替代完整动画视觉验收。'],
    ['R2', 'C', '导入剪辑 wrapMode/时长实测', '须 Windows 端运行扩展：读 getState().wrapMode 与时长实测值（GLB 无循环属性，导入默认值以实测为准）。'],
    ['R3', 'C', '动画实际播放与切换', '须 Windows 端预览 ▶ 人工判定：idle→charge→sprint→landing→idle。'],
    ['R4', 'C', '动画结束事件（FINISHED 后自动回切）', '须 Windows 端预览 ▶ 人工判定：landing→sprint、respawn/intro→idle。'],
    ['R5', 'C', '动画状态残留', '须 Windows 端预览 ▶ 人工判定：切换后姿态回到目标动画，无上一动画残留。'],
    ['R6', 'C', '姿态异常', '须 Windows 端预览 ▶ 人工判定：无关节错位、抽搐、非预期形变。'],
    ['R7', 'C', '控制台错误', '须 Windows 端预览人工判定：导入与预览期间 Console 无报错。'],
    ['R8', 'C', '材质丢失 / 模型变形 / 穿模', '须 Windows 端预览 ▶ 人工判定：无粉色默认材质、无变形、无穿模。'],
    ['P1', 'D', 'Draw Call', '须 Creator 运行统计 / 真机实测。'],
    ['P2', 'D', 'FPS（目标均值 ≥50、最低 ≥30）', '须真机实测。'],
    ['P3', 'D', '内存（目标 ≤256MB）', '须真机实测。'],
    ['P4', 'D', '包体（≤3.2MB）', '须构建后实测。'],
  ];
  for (const [id, level, name, detail] of bcd) add(id, level, name, '尚未验证', detail);

  // ---- 汇总 ----
  const byStatus = (s) => items.filter((i) => i.status === s);
  const pass = byStatus('通过').length;
  const fail = byStatus('失败').length;
  const warn = byStatus('警告').length;
  const notYet = items.filter((i) => i.status === '尚未验证' || i.status === '需要人工验证').length;
  const aItems = items.filter((i) => i.level === 'A');
  const aFail = aItems.filter((i) => i.status === '失败').length;
  const levelConclusion = {
    A: aFail === 0 ? '通过' : '未通过',
    B: '尚未验证',
    C: '尚未验证',
    D: '尚未验证',
  };
  const reviewHead = gitHead(REVIEW_REPO);
  const projectHead = gitHead(projectRoot);
  const gitInfo = {
    reviewRepoHead: reviewHead || '无（审查仓库 staging 目录非 git 仓库，无 HEAD 可读）',
    testWorkspaceHead: projectHead || '无（测试工作区非 git 仓库）',
    note: '本报告推送到审查仓库后的 commit SHA 由推送方补记，不在本报告生成时编造。',
  };
  const toolFiles = ['tools/acceptance/accept.mjs', 'tools/acceptance/glb-check.mjs', 'tools/acceptance/README.md',
    'extensions/sheep-acceptance/package.json', 'extensions/sheep-acceptance/main.js', 'extensions/sheep-acceptance/scene.js'];
  const toolSha = {};
  for (const f of toolFiles) {
    const p = path.join(projectRoot, f);
    if (fs.existsSync(p)) toolSha[f] = sha256File(p);
  }

  // ---- 打印逐项 ----
  log('---------- 逐项结果 ----------');
  for (const it of items) {
    log(`[${it.level}-${it.id}] ${it.status} — ${it.name}`);
    log(`    ${it.detail}`);
  }
  log('');
  log('---------- 汇总 ----------');
  log(`共 ${items.length} 项：通过 ${pass} 项，失败 ${fail} 项，警告 ${warn} 项，尚未验证 ${notYet} 项。`);
  log(`A 级（静态文件检查）：${levelConclusion.A}（${aItems.length} 项中失败 ${aFail} 项）`);
  log('B 级（Creator 实际导入检查）：尚未验证——须 Windows 端运行编辑器扩展。');
  log('C 级（Creator 运行时检查）：尚未验证——须 Windows 端运行扩展采样 + 预览人工验证。');
  log('D 级（Windows/手机真机性能检查）：尚未验证——须真机实测。');
  log('注意：A 级通过绝不代表 B/C/D 级通过；四级结论各自独立。');
  log('');

  // ---- 写 JSON 报告 ----
  const report = {
    tool: `${TOOL_NAME} v${TOOL_VERSION}`,
    toolVersion: TOOL_VERSION,
    testTimeShanghai,
    testTimeISO,
    projectRoot,
    glbPath: GLB_REL,
    glb: glb ? {
      fileSize: glb.fileSize, sha256: glb.sha256,
      meshes: glb.meshCount, materials: glb.materialCount, joints: glb.jointCount,
      jointNames: glb.jointNames,
      triangles: glb.triangleCount, animations: glb.animations.map((a) => ({ name: a.name, duration: +a.duration.toFixed(3), channels: a.channels, samplers: a.samplers })),
      boundaryEdgesTotal: glb.boundaryEdgesTotal,
      boundaryEdgesIndexBasedTotal: glb.boundaryEdgesIndexBasedTotal,
      mouthMesh: (() => {
        const m = glb.meshes.find((x) => x.nodeNames.some((n) => n.toLowerCase() === 'mouth'));
        return m ? { nodeName: 'Mouth', meshName: m.name, boundaryEdges: m.boundaryEdges } : null;
      })(),
      issues: glb.issues,
    } : null,
    git: gitInfo,
    toolFilesSha256: toolSha,
    summary: { total: items.length, pass, fail, warn, notYet },
    levelConclusions: levelConclusion,
    items,
  };
  const jsonName = `accept-${stamp}.json`;
  const mdName = `accept-${stamp}.md`;
  const logName = `accept-${stamp}.log`;
  fs.writeFileSync(path.join(outDir, jsonName), JSON.stringify(report, null, 2) + '\n', 'utf8');

  // ---- 写 Markdown 报告 ----
  const md = [];
  md.push(`# 蓬松羊 V2.0 一键验收报告（A 级静态检查实测 + B/C/D 级待验证清单）`);
  md.push('');
  md.push(`- 工具版本：${TOOL_NAME} v${TOOL_VERSION}`);
  md.push(`- 测试时间：${testTimeShanghai}（Asia/Shanghai）/ ${testTimeISO}（UTC）`);
  md.push(`- 工程目录：${projectRoot}`);
  md.push(`- GLB 文件：${GLB_REL}`);
  if (glb) {
    md.push(`- GLB 大小：${glb.fileSize} 字节（预期 415,784）`);
    md.push(`- GLB SHA-256：\`${glb.sha256}\`（预期 \`96e75c59…\` 全文见技术方案 §二）`);
  }
  md.push(`- Git commit SHA（审查仓库本地 HEAD）：${gitInfo.reviewRepoHead}`);
  md.push(`- Git commit SHA（测试工作区）：${gitInfo.testWorkspaceHead}`);
  md.push(`- ${gitInfo.note}`);
  md.push(`- 原始测试日志：\`tools/acceptance/out/${logName}\`（SHA-256 见本报告末尾文件清单）`);
  md.push(`- 工具文件 SHA-256：${Object.entries(toolSha).map(([f, h]) => `\`${f}\` \`${h}\``).join('；')}`);
  md.push('');
  md.push('## 四级独立结论（互不冒充）');
  md.push('');
  md.push(`- **A 级（静态文件检查）：${levelConclusion.A}**`);
  md.push('- **B 级（Creator 实际导入检查）：尚未验证**——须 Windows 端运行编辑器扩展。');
  md.push('- **C 级（Creator 运行时检查）：尚未验证**——须 Windows 端运行扩展采样 + 预览人工验证。');
  md.push('- **D 级（Windows/手机真机性能检查）：尚未验证**——须真机实测。');
  md.push('');
  md.push('> 真实测试结果与推测性判断严格区分：本报告中凡标“尚未验证”/“需要人工验证”/“警告”的项，');
  md.push('> 均未计入通过项；A 级通过只证明静态文件符合基准，不证明模型能在 Creator 里正常导入、');
  md.push('> 播放动画或在真机上达到性能目标。推测性文字均带“推测：”前缀（本报告无推测性结论）。');
  md.push('');
  md.push('## 汇总');
  md.push('');
  md.push(`共 ${items.length} 项：通过 ${pass} 项，失败 ${fail} 项，警告 ${warn} 项，尚未验证 ${notYet} 项。`);
  md.push('');
  const list = (title, arr) => {
    md.push(`### ${title}（${arr.length} 项）`);
    md.push('');
    if (!arr.length) { md.push('无。'); md.push(''); return; }
    for (const it of arr) md.push(`- [${it.level}-${it.id}] ${it.name}：${it.detail}`);
    md.push('');
  };
  list('通过项', byStatus('通过'));
  list('失败项', byStatus('失败'));
  list('警告项', byStatus('警告'));
  list('尚未验证项', items.filter((i) => i.status === '尚未验证' || i.status === '需要人工验证'));
  md.push('## 逐项检测结果');
  md.push('');
  md.push('| 编号 | 等级 | 检查项 | 结果 | 说明 |');
  md.push('|---|---|---|---|---|');
  for (const it of items) {
    const d = it.detail.replace(/\|/g, '｜').replace(/\n/g, ' ');
    md.push(`| ${it.id} | ${it.level} | ${it.name} | ${it.status} | ${d} |`);
  }
  md.push('');
  if (glb) {
    md.push('## GLB 实测数据（模型基准核对）');
    md.push('');
    md.push(`- 大小：${glb.fileSize} 字节（预期 415,784）`);
    md.push(`- SHA-256：\`${glb.sha256}\``);
    md.push(`- 网格：${glb.meshCount}（预期 29）；材质：${glb.materialCount}（预期 5）；骨骼：${glb.jointCount}（预期 9）；三角面：${glb.triangleCount}（预期 5,872）`);
    md.push(`- 骨骼名：[${glb.jointNames.join(', ')}]（预期 [Root, Body, Head, Ear_L, Ear_R, Leg_FL, Leg_FR, Leg_BL, Leg_BR]）`);
    md.push(`- 边界边总数：${glb.boundaryEdgesTotal}（位置焊接后，预期 0）；直接按索引计数 ${glb.boundaryEdgesIndexBasedTotal} 条（导出拆分顶点所致，仅供参考）`);
    const mm = glb.meshes.find((x) => x.nodeNames.some((n) => n.toLowerCase() === 'mouth'));
    md.push(mm ? `- Mouth 所在网格：节点 Mouth → 网格 '${mm.name}'，边界边 ${mm.boundaryEdges} 条` : '- Mouth：GLB 内无名为 Mouth 的节点/网格，无法按名定位（以全模型边界边总数为准）');
    md.push('- 动画：');
    for (const a of glb.animations) md.push(`  - ${a.name}：时长 ${a.duration.toFixed(3)}s，通道 ${a.channels}，采样器 ${a.samplers}`);
    md.push('- 注意：GLB 本身不含循环属性字段；循环由 SheepView 运行时显式设置（idle/sprint=Loop，其余=Normal）。');
    md.push('');
  }
  md.push('## 文件清单与 SHA-256');
  md.push('');
  md.push(`- GLB：\`${GLB_REL}\`${glb ? ` \`${glb.sha256}\`` : '（不存在）'}`);
  for (const [f, h] of Object.entries(toolSha)) md.push(`- 工具：\`${f}\` \`${h}\``);
  md.push(`- 本报告 JSON：\`tools/acceptance/out/${jsonName}\``);
  md.push(`- 本报告 Markdown：\`tools/acceptance/out/${mdName}\``);
  md.push(`- 原始测试日志：\`tools/acceptance/out/${logName}\``);
  md.push('');
  fs.writeFileSync(path.join(outDir, mdName), md.join('\n'), 'utf8');

  // ---- 写原始日志（stdout 原样）----
  log(`报告已写：tools/acceptance/out/${jsonName}`);
  log(`报告已写：tools/acceptance/out/${mdName}`);
  log(`日志已写：tools/acceptance/out/${logName}`);
  const logSha = crypto.createHash('sha256').update(lines.join('\n') + '\n').digest('hex');
  fs.writeFileSync(path.join(outDir, logName), lines.join('\n') + '\n', 'utf8');
  // 补写日志 SHA 到 Markdown 报告末尾（日志写完后才能算哈希）
  fs.appendFileSync(path.join(outDir, mdName), `\n- 原始测试日志 SHA-256：\`${logSha}\`\n`, 'utf8');

  process.exitCode = fail > 0 ? 1 : 0;
}

main();
