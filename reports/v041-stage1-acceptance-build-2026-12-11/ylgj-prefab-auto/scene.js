'use strict';
/**
 * scene.js —— 场景脚本（在场景进程运行，可直接调引擎 API `cc`）。
 * 注册方式见 package.json 的 contributions.scene（官方文档对象形）。
 *
 * v0.4.0（line-b 修订）相对 v0.3.0 的改动：
 * - 新增 placeAssembly：按主进程传来的 placements 数组，在预览场景里建
 *   Level1_Assembly_Preview 根节点 + L0/L1/L2/L3/L4/L6 六个分层父节点，
 *   实例化 Prefab 并按逻辑坐标摆放（位置 = (x, y, depth)，缩放 = 传入的
 *   scale，绕 Z 旋转 = rotZ）；返回每层实例数。
 * - 新增 removeAssembly：删除整个组装根节点并核对无残留（回退用）。
 * - 新增 verifyAssembly：只读核对组装根节点下每层实例数（不改场景）。
 * - 删除 findNodesByNames：备用路径③已删除，该方法不再被调用。
 * - 保留 ping / createModelNode / removeNode（v0.3.0 原样，Prefab 创建仍用它们）。
 *
 * 约束（官方文档要求）：跨进程 IPC 只能传纯 JSON，返回值不得含节点等
 * 原生对象——所以这里只返回 uuid / 名字 / 数字 / 布尔值等纯数据。
 * 本机无 Creator，只能做语法检查；Windows 实测见 ../README-windows.md。
 */

const { join } = require('path');

// 加载 cc 需要先把编辑器内置 node_modules 加进搜索路径（官方文档写法）。
module.paths.push(join(Editor.App.path, 'node_modules'));

const ASSEMBLY_ROOT_NAME = 'Level1_Assembly_Preview';
const PREVIEW_SCENE_NAME = 'level1-assembly-preview'; // v0.4.1 安全回灌：removeAssembly 独立场景名检查用
// 分层父节点名（与 main.js 的 LAYER_NODES 一致；L5 羊与 L7 效果是运行时逻辑，
// 不在预览组装里建）。
const LAYER_NODE_NAMES = {
    L0: 'L0_Sky',
    L1: 'L1_FarView',
    L2: 'L2_Terrain',
    L3: 'L3_Floaters',
    L4: 'L4_Props',
    L6: 'L6_Decor',
};

function getScene() {
    const { director } = require('cc');
    const scene = director.getScene();
    return scene || null;
}

function loadModelAsset(uuid) {
    return new Promise(function (resolve, reject) {
        const { assetManager } = require('cc');
        assetManager.loadAny({ uuid: uuid }, function (err, asset) {
            if (err) { reject(err); return; }
            if (!asset) { reject(new Error('loadAny 返回空资源：' + uuid)); return; }
            resolve(asset);
        });
    });
}

// 把已加载的模型资源实例化成节点。分两支（只用引擎 API，不拼序列化数据）：
// A. 资源有 createNode 方法（模型资源常规路径）——走回调；
// B. 资源是 Prefab 类（GLB 主资源在 3.8 下的另一种形态）——走 cc.instantiate。
function createNodeFromAsset(asset) {
    return new Promise(function (resolve, reject) {
        if (typeof asset.createNode === 'function') {
            asset.createNode(function (err, node) {
                if (err) { reject(err); return; }
                if (!node) { reject(new Error('createNode 回调返回空节点')); return; }
                resolve({ node: node, via: 'createNode' });
            });
            return;
        }
        try {
            const { instantiate } = require('cc');
            const node = instantiate(asset);
            if (!node) { reject(new Error('instantiate 返回空节点')); return; }
            resolve({ node: node, via: 'instantiate' });
        } catch (e) {
            reject(new Error('该资源既无 createNode 方法、instantiate 也失败：' + (e && e.message ? e.message : e)));
        }
    });
}

function findNodeByUuid(root, uuid) {
    if (!root) { return null; }
    if (root.uuid === uuid) { return root; }
    const children = root.children || [];
    for (let i = 0; i < children.length; i++) {
        const found = findNodeByUuid(children[i], uuid);
        if (found) { return found; }
    }
    return null;
}

function findChildByName(parent, name) {
    const children = (parent && parent.children) || [];
    for (let i = 0; i < children.length; i++) {
        if (children[i].name === name) { return children[i]; }
    }
    return null;
}

exports.load = function () {};
exports.unload = function () {};

exports.methods = {
    // 连通性 + 场景状态检查
    ping: function () {
        const scene = getScene();
        if (!scene) {
            return { hasScene: false };
        }
        return { hasScene: true, sceneName: scene.name || '', childCount: scene.children ? scene.children.length : 0 };
    },

    // 把 GLB 模型实例化成场景根节点，返回节点 uuid（只返回纯 JSON）
    createModelNode: async function (glbUuid, name) {
        const scene = getScene();
        if (!scene) {
            return { ok: false, error: '没有打开的场景' };
        }
        const old = scene.getChildByName(name);
        if (old) {
            return { ok: false, error: '场景里已存在同名节点：' + name + '（请先手动删除或改名）' };
        }
        const asset = await loadModelAsset(glbUuid);
        const made = await createNodeFromAsset(asset);
        const node = made.node;
        node.name = name;
        node.setParent(scene);
        return { ok: true, uuid: node.uuid, via: made.via };
    },

    // 删除临时节点：先离场再销毁；同名但 uuid 不符时绝不删除（防误删用户节点）
    removeNode: function (name, nodeUuid) {
        const scene = getScene();
        if (!scene) {
            return { ok: false, error: '没有打开的场景' };
        }
        const node = findNodeByUuid(scene, nodeUuid);
        if (!node) {
            return { ok: true, removed: false, note: '场景里已没有该节点' };
        }
        if (node.name !== name) {
            return { ok: false, error: 'uuid 对应节点的名字不是 ' + name + '（实际是 ' + node.name + '），为安全起见不删除，请人工确认' };
        }
        node.removeFromParent();
        node.destroy();
        // v0.4.1 安全回灌：删除后从场景根重新查找该 uuid，确认已不在场景树里
        // 才算删除成功；仍能查到则返回失败，由主进程按清理未确认处理。
        if (findNodeByUuid(scene, nodeUuid)) {
            return { ok: false, error: '节点已执行删除，但复查时仍在场景树里（' + name + '），请人工检查 Hierarchy' };
        }
        return { ok: true, removed: true };
    },

    // 预览组装：按 placements 摆放 Prefab 实例（只在预览场景里由主进程调用）。
    // placements 每项：{ id, asset, layer, prefabUuid, x, y, z, rotZ, scale }。
    // 位置 = 逻辑坐标 (x, y, depth)，与 LevelView 运行时一致；缩放已由主进程
    // 算好（60.71 × layout.scale）；星星按中心点对齐（传入的 y 就是中心）。
    // 组装前若已存在旧的组装根节点，先删掉再重摆（不重复、不叠加）。
    // 返回 { ok, placed, layerCounts }；单个实例失败记入 errors 并继续摆其余的，
    // 主进程按 placed 数判定是完整组装还是部分组装。
    placeAssembly: async function (placements) {
        const { Node, Vec3 } = require('cc');
        const scene = getScene();
        if (!scene) {
            return { ok: false, error: '没有打开的场景' };
        }
        if (!placements || typeof placements.length !== 'number') {
            return { ok: false, error: 'placements 不是数组' };
        }
        const oldRoot = scene.getChildByName(ASSEMBLY_ROOT_NAME);
        if (oldRoot) {
            oldRoot.removeFromParent();
            oldRoot.destroy();
        }
        const root = new Node(ASSEMBLY_ROOT_NAME);
        root.setParent(scene);
        const layerParents = {};
        const layerNames = Object.keys(LAYER_NODE_NAMES);
        for (let i = 0; i < layerNames.length; i++) {
            const layer = layerNames[i];
            const parent = new Node(LAYER_NODE_NAMES[layer]);
            parent.setParent(root);
            layerParents[layer] = parent;
        }
        const layerCounts = {};
        const errors = [];
        let placed = 0;
        for (let i = 0; i < placements.length; i++) {
            const p = placements[i];
            const parent = layerParents[p.layer];
            if (!parent) {
                errors.push({ id: p.id, error: '未知的层：' + p.layer + '（不在 L0/L1/L2/L3/L4/L6 内）' });
                continue;
            }
            let asset = null;
            try {
                asset = await loadModelAsset(p.prefabUuid);
            } catch (e) {
                errors.push({ id: p.id, error: '加载 Prefab 失败：' + (e && e.message ? e.message : e) });
                continue;
            }
            let node = null;
            try {
                const made = await createNodeFromAsset(asset);
                node = made.node;
            } catch (e) {
                errors.push({ id: p.id, error: '实例化 Prefab 失败：' + (e && e.message ? e.message : e) });
                continue;
            }
            node.name = p.id;
            node.setPosition(new Vec3(p.x, p.y, p.z || 0));
            const s = p.scale || 1;
            node.setScale(new Vec3(s, s, s));
            if (p.rotZ) {
                node.setRotationFromEuler(0, 0, p.rotZ);
            }
            node.setParent(parent);
            placed++;
            layerCounts[p.layer] = (layerCounts[p.layer] || 0) + 1;
        }
        return { ok: true, placed: placed, expected: placements.length, layerCounts: layerCounts, errors: errors };
    },

    // 拆除预览组装：删除整个组装根节点；核对场景里已无同名节点。
    removeAssembly: function () {
        const scene = getScene();
        if (!scene) {
            return { ok: false, error: '没有打开的场景' };
        }
        // v0.4.1 安全回灌：独立场景名检查——不是专用预览场景时直接返回失败，
        // 不得删除任何节点。主进程的检查不能代替本层防护。
        if (scene.name !== PREVIEW_SCENE_NAME) {
            return { ok: false, error: '当前场景是“' + (scene.name || '') + '”，不是专用预览场景 level1-assembly-preview，拒绝拆除，不得删除任何节点' };
        }
        const root = scene.getChildByName(ASSEMBLY_ROOT_NAME);
        if (!root) {
            return { ok: true, removed: false, note: '场景里没有预览组装根节点，无需拆除' };
        }
        root.removeFromParent();
        root.destroy();
        if (scene.getChildByName(ASSEMBLY_ROOT_NAME)) {
            return { ok: false, error: '组装根节点删除后仍能查到（' + ASSEMBLY_ROOT_NAME + '），请人工检查 Hierarchy' };
        }
        return { ok: true, removed: true };
    },

    // 只读核对组装根节点下每层实例数（不改场景）。
    verifyAssembly: function () {
        const scene = getScene();
        if (!scene) {
            return { ok: false, error: '没有打开的场景' };
        }
        const root = scene.getChildByName(ASSEMBLY_ROOT_NAME);
        if (!root) {
            return { ok: true, present: false, layerCounts: {} };
        }
        const layerCounts = {};
        let total = 0;
        const layerNames = Object.keys(LAYER_NODE_NAMES);
        for (let i = 0; i < layerNames.length; i++) {
            const parent = findChildByName(root, LAYER_NODE_NAMES[layerNames[i]]);
            const n = parent && parent.children ? parent.children.length : 0;
            layerCounts[layerNames[i]] = n;
            total += n;
        }
        return { ok: true, present: true, total: total, layerCounts: layerCounts };
    },
};
