'use strict';
/**
 * scene.js —— 场景脚本（在场景进程运行，可直接调引擎 API `cc`）。
 * 注册方式见 package.json 的 contributions.scene。
 *
 * 只做三件事：
 * ① ping：确认场景已打开；
 * ② createModelNode：把 GLB 模型资源实例化成临时场景节点，返回节点 uuid；
 * ③ removeNode / findNodesByNames：删除临时节点、按名查找场景节点。
 *
 * 约束（官方文档要求）：跨进程 IPC 只能传纯 JSON，返回值不得含节点等
 * 原生对象——所以这里只返回 uuid / 名字 / 布尔值等纯数据。
 * 本机无 Creator，只能做语法检查；Windows 实测见 ../README-windows.md。
 */

const { join } = require('path');

// 加载 cc 需要先把编辑器内置 node_modules 加进搜索路径（官方文档写法）。
module.paths.push(join(Editor.App.path, 'node_modules'));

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
        return { ok: true, removed: true };
    },

    // 备用路径用：按 8 个 GLB 同名查找场景根节点，只返回名字 + uuid
    findNodesByNames: function (names) {
        const scene = getScene();
        if (!scene) {
            return { ok: false, error: '没有打开的场景', nodes: [] };
        }
        const wanted = {};
        names.forEach(function (n) { wanted[n] = true; });
        const nodes = [];
        (scene.children || []).forEach(function (child) {
            if (wanted[child.name]) {
                nodes.push({ name: child.name, uuid: child.uuid });
            }
        });
        return { ok: true, nodes: nodes };
    },
};
