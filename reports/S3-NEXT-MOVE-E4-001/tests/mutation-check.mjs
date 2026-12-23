// Mutations must make E2 fail; restore byte-identical after each.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
const files = {
  core: 'project/assets/scripts/FoundationCore.ts',
  move: 'project/assets/scripts/MoveCore.ts',
  iso: 'project/assets/scripts/FoundationIsolation.ts',
  input: 'project/assets/scripts/FoundationInput.ts',
  group: 'project/assets/scripts/FoundationGroup.ts',
  scene: 'project/assets/scenes/MoveIsolation.scene',
  logcore: 'project/assets/scripts/LogExportCore.ts',
};
const orig = Object.fromEntries(Object.entries(files).map(([k, p]) => [k, readFileSync(p, 'utf8')]));
const hash = s => createHash('sha256').update(s).digest('hex');
const muts = [
  ['joystick-y-flip', 'move', s => s.replace('y: dy / len * scaled', 'y: -dy / len * scaled')],
  ['deadzone-removed', 'move', s => s.replace('if (mag < deadzone)', 'if (mag < 0)')],
  ['id-lock-removed', 'move', s => s.replace('if (this.activeId === null || id !== this.activeId) return false;\n    this.vector', 'if (this.activeId === null) return false;\n    this.vector')],
  ['end-not-clear', 'move', s => s.replace('this.activeId = null; this.vector = { x: 0, y: 0 };\n    return true;\n  }\n  cancel', 'this.activeId = null;\n    return true;\n  }\n  cancel')],
  ['analog-magnitude-ignored', 'core', s => s.replace('Math.max(mag, 1)','mag')],
  ['facing-sign-flip', 'core', s => s.replace('Math.atan2(dir.x, dir.z)', 'Math.atan2(-dir.x, dir.z)')],
  ['applied-one-frame-ahead', 'input', s => s.replace('this.appliedInput = sanitize(applied);', 'this.appliedInput = sanitize(this.nextInput);')],
  ['group-mask-wrong', 'group', s => s.replace('mask: 5', 'mask: 1')],
  ['blur-clear-removed', 'iso', s => s.replace("this.clearInput('blur'); });", '});')],
  ['velocity-property-regression', 'iso', s => s.replace('rb.getLinearVelocity(v)', 'v.copy((rb as any).linearVelocity)')],
  ['touch-start-screen-coords', 'iso', s => s.replace("TOUCH_START, (e: EventTouch) => this.pointerBegin('touch' + e.getID(), e.getUILocation()", "TOUCH_START, (e: EventTouch) => this.pointerBegin('touch' + e.getID(), e.getLocation()")],
  ['mouse-class-screen-coords', 'iso', s => s.replaceAll("e: EventMouse) => { if (e.getButton() === 0) this.pointerBegin('mouse', e.getUILocation()", "e: EventMouse) => { if (e.getButton() === 0) this.pointerBegin('mouse', e.getLocation()").replace("MOUSE_MOVE, (e: EventMouse) => this.pointerMove('mouse', e.getUILocation()", "MOUSE_MOVE, (e: EventMouse) => this.pointerMove('mouse', e.getLocation()")],
  ['ui-transform-check-removed', 'iso', s => s.replace("if (!ui) { this.rejectConvert('ui-transform-missing'); return null; }", '')],
  ['canvas-not-centered', 'iso', s => s.replace('this.canvas.setPosition(visible.width / 2, visible.height / 2, 0);', 'this.canvas.setPosition(0, 0, 0);')],
  ['ui-layer-removed', 'iso', s => s.replace('setLayer(this.canvas);', '')],
  ['ui-camera-visibility-wrong', 'iso', s => s.replace('uiCam.visibility = Layers.Enum.UI_2D;', 'uiCam.visibility = Layers.Enum.DEFAULT;')],
  ['manual-step-regression', 'iso', s => s.replace('ps.autoSimulation = true;', 'ps.autoSimulation = false;')],
  ['wall-evidence-removed', 'iso', s => s.replace('this.wallHits++', 'this.wallHits += 0')],
  ['wechat-clipboard-removed', 'iso', s => s.replaceAll('setClipboardData', 'setClipboardDataRemoved')],
  ['touch-log-button-removed', 'iso', s => s.replace("'LogButton'", "'LogButtonRemoved'")],
  ['dynamic-meshutils-lookup', 'iso', s => s.replace('utils.MeshUtils.createMesh({', '(utils as any).MeshUtils.createMesh({')],
  ['material-fallback-removed', 'iso', s => s.replace('this.queueMaterial(mr, rgb, name);', 'mr.setMaterial(this.mat(rgb[0],rgb[1],rgb[2]) as any, 0);')],
  ['material-defer-removed', 'iso', s => s.replace('start() { this.applyPendingMaterials(); }', 'start() {}')],
  ['material-layout-validation-removed', 'iso', s => s.replaceAll('localSetLayout', 'layoutGone')],
  ['material-unlit-first-removed', 'iso', s => s.replace("['builtin-unlit', 'builtin-standard']", "['builtin-standard', 'builtin-unlit']")],
  ['material-retry-removed', 'iso', s => s.replaceAll('MATERIAL-GIVEUP', 'MATERIAL-STOP')],
  ['update-guard-removed', 'iso', s => s.replaceAll('UPDATE-FAIL', 'UPD-FAIL')],
  ['hide-lifecycle-removed', 'iso', s => s.replaceAll('hideSeen', 'hideSeenRemoved')],
  ['engine-3d-module-removed', 'iso', s => s.replace('visibility |= Layers.Enum.DEFAULT', 'visibility |= Layers.Enum.UI_2D')],
  ['material-unlit-fallback-removed', 'iso', s => s.replaceAll('builtin-unlit', 'builtin-removed')],
  ['canvas-overlay-removed', 'iso', s => s.replace('renderMode = 0', 'renderMode = 1')],
  ['skybox-envmap-restored', 'scene', s => s.replace('"_envmapLDR": null', '"_envmapLDR": {"__uuid__": "6f01cf7f-81bf-4a7e-bd5d-0afc19696480@b47c0"}')],
  ['input-fallback-removed', 'iso', s => s.replaceAll('inputRegistered', 'inputRegRemoved')],
  // R6 LOG export mutations (task book required six)
  ['log-part-number-removed', 'logcore', s => s.replace('PART ${index + 1}/${this.ranges.length}', 'PART')],
  ['log-middle-part-dropped', 'logcore', s => s.replace('ranges.push({ start, end: i }); start = i;', 'start = i;')],
  ['log-part-duplicated', 'logcore', s => s.replace('this.copiedParts = index + 1;', 'this.copiedParts = index;')],
  ['log-storage-backup-removed', 'logcore', s => s.replace('shards.forEach((shard, i) => wx.setStorageSync(`${this.storageKey}#${i}`, shard));', '')],
  ['log-compact-removed', 'logcore', s => s.replace('continue; // aggregated below, not exported per-step', 'kept.push(line); continue;')],
  ['log-storage-shard-removed', 'logcore', s => s.replace('shards.forEach((shard, i) => wx.setStorageSync(`${this.storageKey}#${i}`, shard));', 'wx.setStorageSync(this.storageKey, this.fullText);')],
  ['log-raw-identity-removed', 'logcore', s => s.replaceAll('rawSha256=', 'rawHashGone=')],
  ['log-retry-removed', 'logcore', s => s.replace('shrinkCurrentPart(): boolean {', 'shrinkCurrentPart(): boolean { return false; //')],
  ['log-failure-marked-success', 'logcore', s => s.replace("settled = { ok: false, error: this.lastError };", "this.copiedParts = index + 1; settled = { ok: true, error: '' };")],
  ['log-panel-copy-removed', 'iso', s => s.replaceAll('COPY NEXT', 'COPY GONE')],
];
let ok = 0;
for (const [name, key, fn] of muts) {
  const src = orig[key], mutated = fn(src);
  writeFileSync(files[key], mutated);
  let failed = false;
  try { execFileSync('node', ['tests/test-move.mjs'], { stdio: 'pipe' }); execFileSync('node', ['tests/test-log-export.mjs'], { stdio: 'pipe' }); } catch (e) { failed = true; }
  writeFileSync(files[key], src);
  const restored = readFileSync(files[key], 'utf8');
  console.log(`${failed && mutated !== src ? 'PASS' : 'FAIL'} mutation ${name} caught=${failed} changed=${mutated !== src} beforeSha256=${hash(src)} mutatedSha256=${hash(mutated)} restoredSha256=${hash(restored)}`);
  if (failed && mutated !== src) ok++;
}
console.log(`restoreHashMatch=${Object.entries(files).every(([k, p]) => hash(readFileSync(p, 'utf8')) === hash(orig[k]))} mutations=${ok}/${muts.length}`);
process.exit(ok === muts.length ? 0 : 1);
