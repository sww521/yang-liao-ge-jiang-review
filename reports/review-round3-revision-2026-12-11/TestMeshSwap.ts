// TestMeshSwap.ts —— 《羊了个犟》线 C Mesh 替换最小验证测试脚本（修订版，2026-12-11）
//
// 修订来源：第三轮复审后修订任务·线 3（TestMeshSwap.ts 严格失败即停止 + V2.1 版本门加强）。
// 原件：hidden_files/mesh-swap-test-package-2026-12-11/TestMeshSwap.ts（272 行，
//   SHA-256 8583b7c95e19d6fa6f6c6a56d16ab180e56700e1b1931b7434f70a0cfb703212）。
//   原件未覆盖、不修改；本文件是完整修订版（全文），与原件并存。
//
// 本次修订内容（与原件的逐项对照见 line-3-test-package-revision.md §3）：
//   R1. 严格失败即停止：新增 fail() 与 failed/verdict 状态；T0 自赋值失败、T1/T2 供体
//       赋值失败、T2 红材质缺失或赋值失败时立即停止，不再进入后续步骤、不启动动画循环。
//   R2. 失败日志统一：所有失败都输出失败点、失败原因与“已停止”说明；结论只能是
//       “不通过”或“未测”，不允许误记通过；成功路径的日志与结论措辞不变。
//   R3. restoreOriginal() 空引用安全：原始 mesh/材质为空时不抛错、不把空引用当成有效
//       恢复结果，逐项明确日志；恢复不完整时返回 false，须人工核对，不得记为“已恢复”。
//   R4. 新增守卫（本次修订新增，非任务原清单，见修订说明 §3 R4）：试验开始时原始 mesh
//       为空即全模式停止——无嘴可换时 T1“外观零差异”判据无对照物，继续测只会产出假结论。
//   R5. API 假设 A1–A8 保持“待 T0 验证”标注，本次修订未改写为已验证（见文件头清单）。
//
// 放置位置（Windows 测试工程，仅测试场景内）：
//   测试场景 MeshSwapTest.scene 中 V2.1 羊 Prefab 实例的根节点上，
//   与正式第一关场景完全隔离。脚本只在测试场景里存在，试验结束后删除。
//
// 覆盖范围：T0（自赋值冒烟）、T1（供体 A 等几何替换）、T2（供体 A + 纯红材质 + 六剪辑检查）。
//   T3（供体 C 红色小球定位）不需要脚本，见 windows-operation-steps.md §T3 手动操作。
//
// 使用方法：
//   1. 把脚本挂到羊实例根节点；在 Inspector 里选 testMode（T0 / T1 / T2）。
//   2. T1/T2：把供体 GLB 导入后的 SmileCurveV21 mesh 子资产拖到 donorMesh 槽；
//      T2：再把按 red-test-material-guide.md 新建的 TestRed_Mouth 材质拖到 testRedMaterial 槽。
//   3. 播放测试场景，全程开 Console；按模式看日志输出与画面。
//   4. 停止播放即恢复（运行时的 mesh/material 赋值不写入场景文件）；
//      也可以在播放中调用 restoreOriginal() 手动恢复；若试验开始时原始 mesh/材质
//      为空，恢复会明确报出未完成，须按 windows-operation-steps.md §9 人工核对，
//      不得记为“已恢复”。
//   5. 执行前必须先过 P1b 版本门（四项核对，见 windows-operation-steps.md §1 P1b）：
//      只有确认场景里的羊实例、Mouth 原始网格、运行时引用全部来自 V2.1，才能播放。
//
// ============ API 假设清单（全部“待 T0 验证”，不是已确认事实）============
//   A1. Mouth 节点上挂的是 SkinnedMeshRenderer 还是 MeshRenderer —— 未知，
//       以 Windows 端 Inspector 实际显示为准；脚本两者都尝试获取并打印实际类型。
//   A2. MeshRenderer.mesh 有 getter/setter、运行时可赋值 —— 本测试工程
//       primitive-factory.ts:80 已有 renderer.mesh = mesh 的用法（普通 MeshRenderer），
//       但 SkinnedMeshRenderer.mesh 运行时赋值是否生效、是否触发蒙皮重绑，未验证。
//   A3. renderer.material 有 getter/setter —— 同上文件 :81 有 renderer.material = ... 的用法，
//       但对蒙皮网格是否同样生效，未验证。
//   A4. 供体 mesh 子资产可拖到 @property({ type: Mesh }) 的槽位并被脚本读到 —— 未验证。
//   A5. SkeletalAnimation 在模型根节点上、可用 getComponentInChildren 找到、
//       .clips 可列出剪辑名、.play(name) 可逐个播放 —— play/crossFade 的用法见
//       本测试工程 SheepView.ts:261-262；但“播不存在的剪辑名时静默无操作”
//       （SheepView.ts:253 注释），所以脚本先核对 clips 名单再播，播不到的记“未测”
//       而不是当作通过。
//   A6. Enum + @property({ type: TestMode }) 的下拉写法 —— 未验证；
//       若 Inspector 不显示下拉，改用数字属性（0=T0，1=T1，2=T2）同样可用。
//   A7. 停止播放后运行时的赋值不持久化、场景恢复原状 —— Creator 常规行为，
//       本试验未验证；收尾仍须按 §7.1 四项确认逐项核对，不得省略。
//   A8. 六个剪辑名（idle / charge / sprint / landing / respawn_sheepish / intro）
//       与 V2.1 GLB 内的 clip.name 一致 —— 来源是上轮只读 GLB 解析（已确认事实），
//       但 Creator 导入后 State 名是否与 clip.name 完全一致，须以 T2 日志核对为准。
// ============================================================================

import { _decorator, Component, Enum, Material, Mesh, MeshRenderer, Node, SkeletalAnimation, SkinnedMeshRenderer } from 'cc';

const { ccclass, property } = _decorator;

/** 试验模式（Inspector 下拉选择；见文件头 A6）。 */
const TestMode = Enum({
    /** T0：自赋值冒烟——把 Mouth 当前 mesh 赋给它自己，只验证赋值动作本身。 */
    T0_SELF: 0,
    /** T1：跨 GLB 等几何替换——把 Mouth mesh 换成供体 A（mouth-donor-v2.1.glb 的 SmileCurveV21）。 */
    T1_DONOR: 1,
    /** T2：判别测试——T1 的替换 + 纯红测试材质，并依次播 6 个剪辑。 */
    T2_RED: 2,
});

/** T2 依次播放的 6 个剪辑（见文件头 A8；顺序与线 C 方案 §6 一致）。 */
const CLIP_NAMES = ['idle', 'charge', 'sprint', 'landing', 'respawn_sheepish', 'intro'];

const LOG = '[TestMeshSwap]';

/** 脚本结论：只写 '通过' / '不通过' / '未测' / '未判定' 四种之一；失败路径永不写 '通过'。 */
type Verdict = '通过' | '不通过' | '未测' | '未判定';

@ccclass('TestMeshSwap')
export class TestMeshSwap extends Component {

    @property({ type: TestMode, tooltip: 'T0=自赋值冒烟，T1=供体替换，T2=供体+红材质+六剪辑检查' })
    public testMode: number = TestMode.T0_SELF;

    @property({ type: Mesh, tooltip: 'T1/T2 用：供体 A（mouth-donor-v2.1.glb 导入后的 SmileCurveV21 mesh 子资产）。T0 留空。' })
    public donorMesh: Mesh | null = null;

    @property({ type: Material, tooltip: 'T2 用：按 red-test-material-guide.md 新建的纯红测试材质 TestRed_Mouth。T0/T1 留空。' })
    public testRedMaterial: Material | null = null;

    @property({ tooltip: 'T2 用：每个剪辑播放的秒数（默认 4 秒；须大于最长剪辑时长才看得到完整动作）' })
    public clipSeconds: number = 4;

    @property({ tooltip: 'T0/T1 用：开始时是否自动播 idle（默认开）' })
    public autoPlayIdle: boolean = true;

    private mouthNode: Node | null = null;
    private mouthRenderer: MeshRenderer | null = null;
    private skelAnim: SkeletalAnimation | null = null;
    private originalMesh: Mesh | null = null;
    private originalMaterial: Material | null = null;

    private clipIndex: number = -1;   // T2 当前剪辑下标；-1 = 未开始
    private clipTimer: number = 0;     // T2 当前剪辑已播秒数
    private t2Running: boolean = false;

    /** 严格失败即停止的状态位：一旦置 true，本次播放不再执行任何后续步骤。 */
    private failed: boolean = false;
    /** 本次播放的结论：只写 '通过' / '不通过' / '未测' / '未判定'；失败路径永不写 '通过'。 */
    private verdict: Verdict = '未判定';

    /**
     * 严格失败：记失败点与原因，标记已停下，后续步骤一律不再执行。
     * 结论只能是 '不通过' 或 '未测'，不允许误记通过。
     * @param tag 失败点（如 'T0 自赋值'、'T2 换材质'）
     * @param reason 失败原因（写清看到了什么、缺了什么）
     * @param verdict 结论，默认 '不通过'；剪辑因无动画组件而无法播放时传 '未测'
     */
    private fail(tag: string, reason: string, verdict: '不通过' | '未测' = '不通过') {
        this.failed = true;
        this.verdict = verdict;
        this.t2Running = false;
        console.error(`${LOG} T-FAIL [${tag}] ${reason} 已停止，不再继续后续步骤。结论：${verdict}。`);
    }

    onLoad() {
        console.log(`${LOG} ===== 开始，模式=${this.modeName()} =====`);

        // ---- 找 Mouth 节点（按名递归找，不假设它在 Prefab 里的层级深度）----
        this.mouthNode = this.findChildByName(this.node, 'Mouth');
        if (!this.mouthNode) {
            this.fail('Mouth 节点查找', '找不到名为 Mouth 的节点（在本羊实例下递归查找无结果）。');
            return;
        }
        console.log(`${LOG} 找到 Mouth 节点：${this.nodePath(this.mouthNode)}`);

        // ---- 取渲染器：先试 SkinnedMeshRenderer，再试 MeshRenderer；打印实际类型（A1）----
        const skinned = this.mouthNode.getComponent(SkinnedMeshRenderer);
        const plain = this.mouthNode.getComponent(MeshRenderer);
        this.mouthRenderer = skinned ?? plain;
        if (!this.mouthRenderer) {
            this.fail('渲染器查找', 'Mouth 节点上既无 SkinnedMeshRenderer 也无 MeshRenderer。');
            return;
        }
        console.log(`${LOG} Mouth 渲染器实际类型=${this.mouthRenderer.constructor.name}（SkinnedMeshRenderer=${!!skinned}，MeshRenderer=${!!plain}）。`);
        if (skinned) {
            // SkinnedMeshRenderer 才有 skeleton；只打印，不改它。
            console.log(`${LOG} skeleton 资产=${skinned.skeleton ? skinned.skeleton.name : '（空）'}。`);
        }

        // ---- 记录原始 mesh 与材质（供恢复与对照；A2/A3）----
        this.originalMesh = this.mouthRenderer.mesh;
        this.originalMaterial = this.mouthRenderer.material;
        console.log(`${LOG} 原始 mesh=${this.originalMesh ? this.originalMesh.name : '（空）'}；原始材质=${this.originalMaterial ? this.originalMaterial.name : '（空）'}。`);

        // ---- 守卫（本次修订新增 R4）：原始 mesh 为空即全模式停止 ----
        // 无嘴可换时，T1“外观零差异”判据没有对照物，继续测只会产出假结论；
        // T0 自赋值也无法验证（赋值前后均为 null）。停下，报回，等场景核对。
        if (!this.originalMesh) {
            this.fail('原始 mesh 记录', 'Mouth 渲染器的 mesh 为空（试验开始时就没有嘴网格）。');
            return;
        }

        // ---- 找骨骼动画（A5）；列出实际可播的剪辑名，与 CLIP_NAMES 核对 ----
        this.skelAnim = this.node.getComponentInChildren(SkeletalAnimation);
        if (!this.skelAnim) {
            console.warn(`${LOG} 本羊实例下找不到 SkeletalAnimation 组件；T0/T1 可继续（只看静态 mesh），T2 无法播剪辑，记 6 剪辑全部“未测”。`);
        } else {
            const names: string[] = (this.skelAnim.clips || []).map((c) => c.name);
            console.log(`${LOG} SkeletalAnimation 实际剪辑名单=[${names.join(', ')}]。`);
            for (const want of CLIP_NAMES) {
                if (names.indexOf(want) < 0) {
                    console.warn(`${LOG} 剪辑缺失：${want} 不在实际剪辑名单里；T2 中该剪辑记“未测”，不得记为通过或失败。`);
                }
            }
        }

        // ---- 按模式执行（任一步失败即停，不再进入下一步）----
        if (this.testMode === TestMode.T0_SELF) {
            this.doT0SelfAssign();
        } else if (this.testMode === TestMode.T1_DONOR) {
            this.doSwapDonor('T1');
        } else if (this.testMode === TestMode.T2_RED) {
            this.doSwapDonor('T2');
            if (!this.failed) { this.doRedMaterial(); }
            if (!this.failed) { this.startT2Cycle(); }
        } else {
            this.fail('模式选择', `未知 testMode=${this.testMode}。`);
            return;
        }

        // ---- 失败即停：不再自动播 idle，不再打印“正常结束” ----
        if (this.failed) {
            console.log(`${LOG} ===== onLoad 结束（已因失败停止），模式=${this.modeName()}，结论：${this.verdict} =====`);
            return;
        }

        if (this.testMode !== TestMode.T2_RED && this.autoPlayIdle) {
            this.playClip('idle');
        }
        console.log(`${LOG} ===== onLoad 结束，模式=${this.modeName()} =====`);
    }

    update(dt: number) {
        if (this.failed || !this.t2Running || !this.skelAnim) { return; }
        this.clipTimer += dt;
        if (this.clipTimer < this.clipSeconds) { return; }
        this.clipTimer = 0;
        this.clipIndex += 1;
        if (this.clipIndex >= CLIP_NAMES.length) {
            this.t2Running = false;
            console.log(`${LOG} T2 循环完成：6 个剪辑已全部播完。按方案 §6 逐项判定 24 格（见执行记录表），不要只看日志。`);
            this.playClip('idle');
            return;
        }
        const name = CLIP_NAMES[this.clipIndex];
        console.log(`${LOG} T2 剪辑 ${this.clipIndex + 1}/6：${name} 开始（近景观察红嘴是否跟随，见方案 §6 检查点 C1–C4）。`);
        this.playClip(name);
    }

    // ---------------- T0：自赋值冒烟 ----------------
    private doT0SelfAssign() {
        const before = this.mouthRenderer!.mesh;
        if (!before) {
            // 正常情况下 onLoad 的 R4 守卫已拦下；此处再拦一次，防止流程被改动后漏网。
            this.fail('T0 自赋值', '原始 mesh 为空，自赋值无法验证（赋值前后均为 null，不能证明赋值动作生效）。');
            return;
        }
        // A2：自赋值，验证“赋值这个动作本身”是否生效（不引入任何外部资产）。
        this.mouthRenderer!.mesh = before;
        const after = this.mouthRenderer!.mesh;
        console.log(`${LOG} T0 自赋值：赋值前 mesh=${before ? before.name : '（空）'}；赋值后 mesh=${after ? after.name : '（空）'}；同一对象=${before === after}。`);
        if (!after || after !== before) {
            this.fail('T0 自赋值', '自赋值后 mesh 丢失或变了。');
        } else {
            this.verdict = '通过';
            console.log(`${LOG} T0 通过：自赋值不报错、不丢 mesh。画面应与未试验时完全一致（嘴仍在原位、仍是深色）。`);
        }
    }

    // ---------------- T1/T2 共用：换供体 mesh ----------------
    private doSwapDonor(tag: string) {
        if (!this.donorMesh) {
            this.fail(`${tag} 换 mesh`, 'donorMesh 槽为空。请把供体 A 的 SmileCurveV21 mesh 子资产拖到 Inspector 的 donorMesh 槽再播（A4）。');
            return;
        }
        const before = this.mouthRenderer!.mesh;
        console.log(`${LOG} ${tag} 换 mesh：换前=${before ? before.name : '（空）'}；供体=${this.donorMesh.name}。`);
        // A2：跨 GLB 换 mesh；换后蒙皮是否仍指向同一 Head 骨架，是 T1 要回答的核心问题。
        this.mouthRenderer!.mesh = this.donorMesh;
        const after = this.mouthRenderer!.mesh;
        console.log(`${LOG} ${tag} 换 mesh 后：当前 mesh=${after ? after.name : '（空）'}；赋值生效=${after === this.donorMesh}。`);
        if (after !== this.donorMesh) {
            this.fail(`${tag} 换 mesh`, '赋值未生效（当前 mesh 不是供体）。');
        } else if (tag === 'T1') {
            this.verdict = '通过';
            console.log(`${LOG} T1 赋值已生效。目视判定：画面应与 T0 完全一致（嘴的位置、形状、颜色都不变）；有任何差异即记 T1 不通过。`);
        }
        // T2 不在这里下结论：T2 的结论由 24 格判定表给，脚本只负责把循环跑完。
    }

    // ---------------- T2：换纯红材质 ----------------
    private doRedMaterial() {
        if (!this.testRedMaterial) {
            this.fail('T2 换材质', 'testRedMaterial 槽为空。请按 red-test-material-guide.md 新建 TestRed_Mouth 并拖到槽里再播。');
            return;
        }
        // A3：只换材质，不动 mesh；红嘴出现即证明当前显示的是供体 mesh。
        this.mouthRenderer!.material = this.testRedMaterial;
        const after = this.mouthRenderer!.material;
        console.log(`${LOG} T2 换材质后：当前材质=${after ? after.name : '（空）'}。预期：一条纯红微笑弧线贴在脸盘原位。`);
        if (after !== this.testRedMaterial) {
            this.fail('T2 换材质', '材质赋值未生效（当前材质不是 TestRed_Mouth）。');
            return;
        }
        console.log(`${LOG} T2 换材质已生效。`);
    }

    // ---------------- T2：六剪辑循环 ----------------
    private startT2Cycle() {
        if (!this.skelAnim) {
            this.fail('T2 剪辑循环', '无 SkeletalAnimation，6 剪辑全部记“未测”。', '未测');
            return;
        }
        this.clipIndex = 0;
        this.clipTimer = 0;
        this.t2Running = true;
        console.log(`${LOG} T2 剪辑 1/6：${CLIP_NAMES[0]} 开始（近景观察红嘴是否跟随，见方案 §6 检查点 C1–C4）。`);
        this.playClip(CLIP_NAMES[0]);
    }

    /** 播一个剪辑；播之前先核对 clips 名单（A5：播不存在的名字会静默无操作，须记“未测”）。 */
    private playClip(name: string) {
        if (!this.skelAnim) { return; }
        const names: string[] = (this.skelAnim.clips || []).map((c) => c.name);
        if (names.indexOf(name) < 0) {
            console.warn(`${LOG} 剪辑 ${name} 不在实际名单里，本次播放跳过，记“未测”。`);
            return;
        }
        this.skelAnim.play(name);
        console.log(`${LOG} 播放剪辑：${name}。`);
    }

    /**
     * 手动恢复：把 mesh 与材质指回试验前的原始引用。
     * 空引用安全（本次修订 R3）：原始 mesh/材质为空时不抛错、不赋值、不把空引用当成
     * 有效恢复结果，逐项明确日志；恢复不完整时返回 false，须按方案 §9 人工核对，
     * 不得记为“已恢复”。完整恢复时返回 true。
     * 停止播放后 Creator 一般也会自动恢复（A7，未验证），收尾仍须按方案 §9 四项确认逐项核对。
     */
    public restoreOriginal(): boolean {
        if (!this.mouthRenderer) {
            console.error(`${LOG} 恢复失败：mouthRenderer 为空（Mouth 节点或渲染器未找到），无法恢复。结论：未测——请按方案 §9 人工核对。`);
            return false;
        }
        this.t2Running = false;
        let ok = true;
        if (this.originalMesh) {
            this.mouthRenderer.mesh = this.originalMesh;
            console.log(`${LOG} 已恢复 mesh=${this.mouthRenderer.mesh ? this.mouthRenderer.mesh.name : '（空）'}（原始引用：${this.originalMesh.name}）。`);
        } else {
            ok = false;
            console.warn(`${LOG} 恢复注意：试验开始时记录的原始 mesh 为空，无法恢复为有效 mesh；当前 mesh 保持不变，不把空引用当成有效恢复结果。请按方案 §9 人工核对 Mouth 的 mesh 是否指回 V2.1 原生 SmileCurveV21。`);
        }
        if (this.originalMaterial) {
            this.mouthRenderer.material = this.originalMaterial;
            console.log(`${LOG} 已恢复材质=${this.mouthRenderer.material ? this.mouthRenderer.material.name : '（空）'}（原始引用：${this.originalMaterial.name}）。`);
        } else {
            ok = false;
            console.warn(`${LOG} 恢复注意：试验开始时记录的原始材质为空，无法恢复为有效材质；当前材质保持不变，不把空引用当成有效恢复结果。请按方案 §9 人工核对 Mouth 的材质是否指回 DarkHoof。`);
        }
        if (ok) {
            console.log(`${LOG} 恢复完成：mesh 与材质均已指回原始引用。`);
        } else {
            console.warn(`${LOG} 恢复未完成：原始引用有空项（见上），须人工核对，不得记为“已恢复”。`);
        }
        return ok;
    }

    // ---------------- 小工具 ----------------
    private modeName(): string {
        if (this.testMode === TestMode.T0_SELF) { return 'T0 自赋值冒烟'; }
        if (this.testMode === TestMode.T1_DONOR) { return 'T1 供体替换'; }
        if (this.testMode === TestMode.T2_RED) { return 'T2 供体+红材质'; }
        return `未知(${this.testMode})`;
    }

    private findChildByName(root: Node, name: string): Node | null {
        if (root.name === name) { return root; }
        for (const child of root.children) {
            const found = this.findChildByName(child, name);
            if (found) { return found; }
        }
        return null;
    }

    private nodePath(node: Node): string {
        const parts: string[] = [];
        let cur: Node | null = node;
        while (cur) {
            parts.unshift(cur.name);
            cur = cur.parent;
        }
        return parts.join('/');
    }
}
