// glb-check.mjs — 蓬松羊 V2.0 GLB 静态解析库（无依赖，Node 内置 only）
// 版本：sheep-acceptance v1.1.1（v1.1.0 新增：输出 jointNames，供 accept.mjs S4
// 核对骨骼名与 GLB skin.joints 完全一致——scene.js 逐骨骼采样的准绳；v1.1.1 本轮未改）。
// 用途：被 tools/acceptance/accept.mjs 调用；只读，不修改任何文件。
// 解析内容：GLB 头、JSON chunk、BIN chunk、accessor 读取、三角面计数、
// 边界边计数（逐网格）、动画时长与结构校验、skin/动画节点关联校验。

import fs from 'node:fs';
import crypto from 'node:crypto';

const COMPONENT_BYTES = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
const TYPE_COUNT = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 };

function readAccessor(json, bin, index) {
  const acc = json.accessors[index];
  if (!acc) return null;
  const bv = json.bufferViews[acc.bufferView];
  if (!bv) return null;
  const compBytes = COMPONENT_BYTES[acc.componentType];
  const numComp = TYPE_COUNT[acc.type];
  if (!compBytes || !numComp) return null;
  const start = (bv.byteOffset || 0) + (acc.byteOffset || 0);
  const stride = bv.byteStride || compBytes * numComp;
  const out = [];
  for (let i = 0; i < acc.count; i++) {
    const base = start + i * stride;
    const vals = [];
    for (let c = 0; c < numComp; c++) {
      const off = base + c * compBytes;
      if (acc.componentType === 5126) vals.push(bin.readFloatLE(off));
      else if (acc.componentType === 5125) vals.push(bin.readUInt32LE(off));
      else if (acc.componentType === 5123) vals.push(bin.readUInt16LE(off));
      else if (acc.componentType === 5121) vals.push(bin.readUInt8(off));
      else if (acc.componentType === 5122) vals.push(bin.readInt16LE(off));
      else if (acc.componentType === 5120) vals.push(bin.readInt8(off));
    }
    out.push(numComp === 1 ? vals[0] : vals);
  }
  return { accessor: acc, values: out };
}

function countBoundaryEdges(indices, triCount) {
  // indices: 三角形顶点索引数组（每 3 个一组）；返回边界边数（出现次数恰为 1 的无向边）。
  const edgeCount = new Map();
  for (let t = 0; t < triCount; t++) {
    const a = indices[t * 3], b = indices[t * 3 + 1], c = indices[t * 3 + 2];
    for (const [u, v] of [[a, b], [b, c], [c, a]]) {
      const key = u < v ? `${u}_${v}` : `${v}_${u}`;
      edgeCount.set(key, (edgeCount.get(key) || 0) + 1);
    }
  }
  let boundary = 0;
  for (const n of edgeCount.values()) if (n === 1) boundary++;
  return { boundary, edgeTotal: edgeCount.size };
}

export function parseGlb(glbPath) {
  const buf = fs.readFileSync(glbPath);
  const result = {
    fileSize: buf.length,
    sha256: crypto.createHash('sha256').update(buf).digest('hex'),
    header: {},
    json: null,
    meshCount: 0,
    materialCount: 0,
    skinCount: 0,
    jointCount: 0,
    jointNames: [], // skin.joints 对应的骨骼名（按 GLB 内顺序；scene.js 逐骨骼采样的准绳）
    animationCount: 0,
    triangleCount: 0,
    meshes: [], // { name, nodeNames[], primitives, triangles, boundaryEdges, boundaryEdgesIndexBased }
    boundaryEdgesTotal: 0,
    boundaryEdgesIndexBasedTotal: 0,
    animations: [], // { name, duration, channels, samplers, paths, issues[] }
    issues: [], // 解析级问题（结构断裂等）
    skins: [],
  };
  if (buf.length < 20) { result.issues.push('文件过小，不是合法 GLB'); return result; }
  const magic = buf.toString('ascii', 0, 4);
  const version = buf.readUInt32LE(4);
  const totalLen = buf.readUInt32LE(8);
  result.header = { magic, version, declaredLength: totalLen };
  if (magic !== 'glTF') result.issues.push(`GLB magic 非 'glTF'，实测 '${magic}'`);
  if (version !== 2) result.issues.push(`GLB 版本非 2，实测 ${version}`);
  if (totalLen !== buf.length) result.issues.push(`GLB 声明长度 ${totalLen} 与实际 ${buf.length} 不符`);

  const chunkLen = buf.readUInt32LE(12);
  const chunkType = buf.toString('ascii', 16, 20);
  if (chunkType !== 'JSON') { result.issues.push(`首 chunk 类型非 JSON，实测 '${chunkType}'`); return result; }
  let json;
  try {
    json = JSON.parse(buf.toString('utf8', 20, 20 + chunkLen));
  } catch (e) {
    result.issues.push(`JSON chunk 解析失败：${e.message}`);
    return result;
  }
  result.json = json;

  // BIN chunk（若存在）
  let bin = Buffer.alloc(0);
  const binStart = 20 + chunkLen;
  if (binStart + 8 <= buf.length) {
    const binLen = buf.readUInt32LE(binStart);
    const binType = buf.toString('ascii', binStart + 4, binStart + 8);
    if (binType === 'BIN\0') bin = buf.subarray(binStart + 8, binStart + 8 + binLen);
  }

  const meshes = json.meshes || [];
  const materials = json.materials || [];
  const skins = json.skins || [];
  const animations = json.animations || [];
  const nodes = json.nodes || [];
  result.meshCount = meshes.length;
  result.materialCount = materials.length;
  result.skinCount = skins.length;
  result.animationCount = animations.length;

  // 节点名 → 网格索引（用于定位 Mouth 等网格）
  const meshNodeNames = new Map(); // meshIndex -> [nodeName]
  nodes.forEach((n) => {
    if (typeof n.mesh === 'number') {
      if (!meshNodeNames.has(n.mesh)) meshNodeNames.set(n.mesh, []);
      meshNodeNames.get(n.mesh).push(n.name || `(节点)`);
    }
  });

  // 逐网格：三角面 + 边界边
  meshes.forEach((mesh, mi) => {
    const info = {
      index: mi,
      name: mesh.name || `(网格 ${mi})`,
      nodeNames: meshNodeNames.get(mi) || [],
      primitives: (mesh.primitives || []).length,
      triangles: 0,
      boundaryEdges: 0, // 位置焊接后计数（判定用）
      boundaryEdgesIndexBased: 0, // 直接按索引计数（导出拆分顶点造成的虚高，仅供参考）
      issues: [],
    };
    for (const prim of mesh.primitives || []) {
      const posAcc = json.accessors[prim.attributes?.POSITION];
      if (!posAcc) { info.issues.push('图元缺 POSITION accessor'); continue; }
      const vertCount = posAcc.count;
      let indices = null;
      let triCount = 0;
      if (typeof prim.indices === 'number') {
        const idx = readAccessor(json, bin, prim.indices);
        if (!idx) { info.issues.push('索引 accessor 读取失败'); continue; }
        indices = idx.values;
        triCount = Math.floor(indices.length / 3);
        // 索引越界检查
        for (const v of indices) {
          if (v < 0 || v >= vertCount) { info.issues.push(`索引越界：${v}（顶点数 ${vertCount}）`); break; }
        }
      } else {
        // 非索引图元：顺序三角形
        triCount = Math.floor(vertCount / 3);
        indices = [];
        for (let i = 0; i < triCount * 3; i++) indices.push(i);
      }
      info.triangles += triCount;
      // 边界边必须按“位置焊接后”计数：glTF 导出器会在法线/UV 接缝处拆分顶点，
      // 同一几何位置对应多个顶点索引；直接按索引计数会把共享几何边误判为边界边。
      // 焊接方法：同一精确坐标（float32 原值）视为同一顶点，再建无向边计数表。
      const pos = readAccessor(json, bin, prim.attributes.POSITION);
      const posKey = (i) => {
        const p = pos.values[i];
        return `${p[0]}|${p[1]}|${p[2]}`;
      };
      const remap = new Map();
      let next = 0;
      const welded = indices.map((v) => {
        const k = posKey(v);
        if (!remap.has(k)) remap.set(k, next++);
        return remap.get(k);
      });
      const { boundary: weldedBoundary } = countBoundaryEdges(welded, triCount);
      const { boundary: indexBoundary } = countBoundaryEdges(indices, triCount);
      info.boundaryEdges += weldedBoundary;
      info.boundaryEdgesIndexBased += indexBoundary;
    }
    result.triangleCount += info.triangles;
    result.boundaryEdgesTotal += info.boundaryEdges;
    result.boundaryEdgesIndexBasedTotal += info.boundaryEdgesIndexBased;
    result.meshes.push(info);
    for (const i of info.issues) result.issues.push(`网格 ${info.name}：${i}`);
  });

  // skin / 骨骼
  for (const skin of skins) {
    const joints = skin.joints || [];
    result.jointCount += joints.length;
    for (const j of joints) {
      const nm = nodes[j] && nodes[j].name;
      if (typeof nm === 'string' && !result.jointNames.includes(nm)) result.jointNames.push(nm);
    }
    const bad = joints.filter((j) => typeof nodes[j] === 'undefined');
    result.skins.push({ name: skin.name || '(skin)', joints: joints.length, badJointRefs: bad.length });
    if (bad.length) result.issues.push(`skin '${skin.name || ''}' 有 ${bad.length} 个 joints 指向不存在的节点`);
  }

  // 动画：名称、时长、结构、数据有效性
  for (const anim of animations) {
    const a = {
      name: anim.name || '(未命名)',
      duration: 0,
      channels: (anim.channels || []).length,
      samplers: (anim.samplers || []).length,
      paths: [],
      issues: [],
    };
    const samplerInputs = [];
    for (const s of anim.samplers || []) {
      const input = readAccessor(json, bin, s.input);
      if (!input) { a.issues.push(`采样器 input accessor ${s.input} 读取失败`); continue; }
      const times = input.values;
      samplerInputs.push(times);
      for (let i = 0; i < times.length; i++) {
        const t = times[i];
        if (!Number.isFinite(t)) { a.issues.push(`采样器时间含非有限值（第 ${i} 个）`); break; }
        if (i > 0 && times[i] < times[i - 1]) { a.issues.push('采样器时间非单调递增'); break; }
        if (t > a.duration) a.duration = t;
      }
      // 输出 accessor 存在性 + 四元数模长（rotation 通道）
      const output = readAccessor(json, bin, s.output);
      if (!output) { a.issues.push(`采样器 output accessor ${s.output} 读取失败`); continue; }
      if (output.values.length !== times.length) {
        a.issues.push(`采样器输入(${times.length})与输出(${output.values.length})计数不一致`);
      }
    }
    for (const ch of anim.channels || []) {
      const target = ch.target || {};
      const path = target.path || '(未知)';
      a.paths.push(path);
      if (typeof nodes[target.node] === 'undefined') {
        a.issues.push(`通道 target.node ${target.node} 不存在`);
      }
      if (!['translation', 'rotation', 'scale', 'weights'].includes(path)) {
        a.issues.push(`通道目标路径异常：${path}`);
      }
      // rotation 通道：四元数模长检查
      if (path === 'rotation' && typeof ch.sampler === 'number') {
        const s = anim.samplers[ch.sampler];
        if (s) {
          const out = readAccessor(json, bin, s.output);
          if (out) {
            for (let i = 0; i < out.values.length; i++) {
              const q = out.values[i];
              if (!Array.isArray(q) || q.length !== 4) { a.issues.push('rotation 输出非四元数'); break; }
              const norm = Math.sqrt(q[0] ** 2 + q[1] ** 2 + q[2] ** 2 + q[3] ** 2);
              if (!Number.isFinite(norm) || Math.abs(norm - 1) > 0.01) {
                a.issues.push(`rotation 四元数模长异常（第 ${i} 个，模=${norm.toFixed(4)}）`);
                break;
              }
            }
          }
        }
      }
    }
    if (a.channels === 0) a.issues.push('动画无通道');
    if (a.duration <= 0) a.issues.push(`动画时长异常：${a.duration}`);
    result.animations.push(a);
    for (const i of a.issues) result.issues.push(`动画 ${a.name}：${i}`);
  }

  return result;
}

export const EXPECTED = {
  fileSize: 415784,
  sha256: '96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d',
  triangles: 5872,
  meshes: 29,
  joints: 9,
  jointNames: ['Root', 'Body', 'Head', 'Ear_L', 'Ear_R', 'Leg_FL', 'Leg_FR', 'Leg_BL', 'Leg_BR'],
  materials: 5,
  animations: ['idle', 'charge', 'sprint', 'landing', 'respawn_sheepish', 'intro'],
  boundaryEdgesTotal: 0,
};
