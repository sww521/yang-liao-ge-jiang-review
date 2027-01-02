import { _decorator, Component, Node, Vec3, Vec4, director, profiler, Color, DirectionalLight, Camera, find, MeshRenderer, Material, Texture2D, EffectAsset, resources, Prefab, instantiate, input, Input, KeyCode, EventKeyboard, primitives, utils } from 'cc';
const { ccclass, property } = _decorator;

// YLJ-FOREST-LOD-WATER-FLOW-PROTOTYPE-001 isolated Creator sample (3.8.6).
// Keys: 1=forest LOD  2=waterfall  3=creek FlowMap  4=combined wide
//       5/6/7/8 = waterfall stripes 0/8/12/16
//       Q/W/E = creek plain-UV / FlowMap / FlowMap+noise+foam
//       T = auto dolly tour (LOD switching demo) on/off, B = download log
// Visual sample only: no gameplay, no water physics, no formal project changes.
// Blender (x,y,z-up) -> Cocos (x,z,-y). Helper B() converts.
const B = (x: number, y: number, z: number) => new Vec3(x, z, -y);
const LOD_TH = [18, 34, 52]; const LOD_HY = 3;
export function pickLod(dist: number, cur: number): number {
    let lod = cur;
    while (lod < 3 && dist > LOD_TH[lod] + LOD_HY) lod++;
    while (lod > 0 && dist < LOD_TH[lod - 1] - LOD_HY) lod--;
    return lod;
}
interface TreeInst { root: Node; lods: Node[]; lod: number; pos: Vec3; }
@ccclass('ForestLodWaterFlow')
export class ForestLodWaterFlow extends Component {
    @property duration = 60;
    private logLines: string[] = [];
    private frames = 0; private elapsed = 0; private worst = 0; private time = 0;
    private trees: TreeInst[] = [];
    private stripeGroups: { [k: number]: Node[] } = { 0: [], 8: [], 12: [], 16: [] };
    private creekMat: Material | null = null;
    private fallsMats: Material[] = [];
    private creekMode = 2; private stripes = 12;
    private tour = false; private tourT = 0;
    private foamPool: { n: Node; v: number; off: number; life: number }[] = [];
    private foamTex: Texture2D | null = null;
    private lodCounts = [0, 0, 0, 0];
    private cams = [
        { pos: B(-16, -15, 17), tgt: B(-16, 16, 0) },
        { pos: B(13.5, -1.5, 4.6), tgt: B(15, 12, 2.7) },
        { pos: B(-5.5, -30, 9.5), tgt: B(2.5, -16, 0) },
        { pos: B(-2, -30, 24), tgt: B(0, 8, 1) },
    ];
    private log(msg: string) { const l = `[FOREST-LOD-WATER-FLOW] ${msg}`; console.log(l); this.logLines.push(l); }
    start() {
        profiler.showStats();
        const scene = director.getScene();
        if (scene) {
            const amb: any = scene.globals.ambient;
            amb.skyColor = new Color(160, 205, 255, 255);
            amb.groundColor = new Color(130, 160, 105, 255);
            amb.skyIllum = 0.9;
            const skybox: any = (scene.globals as any).skybox;
            if (skybox) skybox.enabled = false;
        }
        const cam = this.node.getComponent(Camera);
        if (cam) { cam.clearColor = new Color(165, 212, 248, 255); cam.far = 300; }
        const dlNode = find('Main Light');
        const dl = dlNode ? dlNode.getComponent(DirectionalLight) : null;
        if (dl) { dl.color = new Color(255, 238, 210, 255); dl.illuminance = 65000; dl.shadowEnabled = true; }
        input.on(Input.EventType.KEY_DOWN, this.onKey, this);
        this.setCam(0);
        this.loadAll();
        this.log('start keys 1 forest 2 falls 3 creek 4 combined | 5/6/7/8 stripes 0/8/12/16 | Q/W/E creek modes | T tour | B log');
    }
    private setCam(i: number) {
        this.tour = false;
        this.node.setPosition(this.cams[i].pos);
        this.node.lookAt(this.cams[i].tgt);
        this.log(`camera ${['forest', 'waterfall', 'creek', 'combined'][i]}`);
    }
    private onKey(e: EventKeyboard) {
        if (e.keyCode === KeyCode.DIGIT_1) this.setCam(0);
        else if (e.keyCode === KeyCode.DIGIT_2) this.setCam(1);
        else if (e.keyCode === KeyCode.DIGIT_3) this.setCam(2);
        else if (e.keyCode === KeyCode.DIGIT_4) this.setCam(3);
        else if (e.keyCode === KeyCode.DIGIT_5) this.setStripes(0);
        else if (e.keyCode === KeyCode.DIGIT_6) this.setStripes(8);
        else if (e.keyCode === KeyCode.DIGIT_7) this.setStripes(12);
        else if (e.keyCode === KeyCode.DIGIT_8) this.setStripes(16);
        else if (e.keyCode === KeyCode.KEY_Q) this.setCreekMode(0);
        else if (e.keyCode === KeyCode.KEY_W) this.setCreekMode(1);
        else if (e.keyCode === KeyCode.KEY_E) this.setCreekMode(2);
        else if (e.keyCode === KeyCode.KEY_T) { this.tour = !this.tour; this.tourT = 0; this.log(`tour=${this.tour}`); }
        else if (e.keyCode === KeyCode.KEY_B) this.downloadLog();
    }
    private setStripes(n: number) {
        this.stripes = n;
        for (const k of [8, 12, 16]) for (const node of this.stripeGroups[k]) node.active = (k === n);
        this.log(`waterfall stripes=${n} (0=curtain baseline)`);
    }
    private setCreekMode(m: number) {
        this.creekMode = m;
        this.log(`creek mode=${['plain-UV', 'FlowMap', 'FlowMap+noise+foam'][m]}`);
    }
    private loadAll() {
        resources.load('scene-base/scene-base', Prefab, (err, prefab) => {
            if (err || !prefab) { this.log(`scene-base load FAIL ${err}`); return; }
            const root = instantiate(prefab); this.node.parent!.addChild(root);
            const walk = (n: Node) => {
                const m = n.name.match(/^stripes(8|12|16)-/);
                if (m) this.stripeGroups[parseInt(m[1])].push(n);
                n.children.forEach(walk);
            };
            walk(root);
            this.setStripes(this.stripes);
            this.log(`scene-base loaded stripeNodes 8:${this.stripeGroups[8].length} 12:${this.stripeGroups[12].length} 16:${this.stripeGroups[16].length}`);
            this.applyEffects(root);
        });
        const species = ['oak', 'spruce'];
        const prefabs: { [k: string]: Prefab } = {};
        let pending = 8;
        for (const sp of species) for (let lod = 0; lod < 4; lod++) {
            const key = `${sp}-lod${lod}`;
            resources.load(`${key}/${key}`, Prefab, (err, prefab) => {
                if (err || !prefab) this.log(`${key} load FAIL ${err}`);
                else prefabs[key] = prefab;
                if (--pending === 0) this.buildForest(prefabs);
            });
        }
        resources.load('foam/texture', Texture2D, (e, t) => { if (!e && t) this.foamTex = t; });
    }
    private applyEffects(root: Node) {
        resources.load('creek-streak/texture', Texture2D, (e1, streak) => {
            resources.load('creek-flowmap/texture', Texture2D, (e2, flow) => {
                resources.load('creek-foam-mask/texture', Texture2D, (e3, foamMask) => {
                    resources.load('flowmap-creek-effect', EffectAsset, (e4, eff) => {
                        if (e4 || !eff) { this.log(`flowmap effect FAIL ${e4}`); return; }
                        const walk = (n: Node) => {
                            if (n.name === 'creek-water') {
                                const mr = n.getComponent(MeshRenderer);
                                if (mr) {
                                    const mat = new Material(); mat.initialize({ effectAsset: eff });
                                    if (streak) mat.setProperty('mainTexture', streak);
                                    if (flow) mat.setProperty('flowTexture', flow);
                                    if (foamMask) mat.setProperty('foamTexture', foamMask);
                                    mat.setProperty('mainColor', new Color(110, 190, 215, 235));
                                    mat.setProperty('params', new Vec4(0, this.creekMode, 0.16, 1.0));
                                    mr.material = mat; this.creekMat = mat;
                                    mr.shadowCastingMode = MeshRenderer.ShadowCastingMode.OFF;
                                    this.log('creek FlowMap effect applied (flowmap is data texture, preset import, no manual Inspector step)');
                                }
                            }
                            n.children.forEach(walk);
                        };
                        walk(root);
                    });
                });
            });
        });
        resources.load('waterfall-curtain/texture', Texture2D, (e1, curtainTex) => {
            resources.load('waterfall-stripe/texture', Texture2D, (e2, stripeTex) => {
                resources.load('waterfall-stripe-effect', EffectAsset, (e3, eff) => {
                    if (e3 || !eff) { this.log(`falls effect FAIL ${e3}`); return; }
                    const walk = (n: Node) => {
                        const isCurtain = n.name === 'falls-curtain';
                        const isStripe = /^stripes(8|12|16)-/.test(n.name);
                        if (isCurtain || isStripe) {
                            const mr = n.getComponent(MeshRenderer);
                            if (mr) {
                                const mat = new Material(); mat.initialize({ effectAsset: eff });
                                const tex = isCurtain ? curtainTex : stripeTex;
                                if (tex) mat.setProperty('mainTexture', tex);
                                mat.setProperty('mainColor', new Color(210, 240, 250, 255));
                                const speed = isCurtain ? 0.42 : 0.5 + (n.name.charCodeAt(n.name.length - 1) % 5) * 0.07;
                                mat.setProperty('params', new Vec4(0, speed, isCurtain ? 0.82 : 0.9, isCurtain ? 1.6 : 1.9));
                                mr.material = mat; this.fallsMats.push(mat);
                                mr.shadowCastingMode = MeshRenderer.ShadowCastingMode.OFF;
                            }
                        }
                        n.children.forEach(walk);
                    };
                    walk(root);
                    this.log(`waterfall effect applied mats=${this.fallsMats.length}`);
                });
            });
        });
    }
    private buildForest(prefabs: { [k: string]: Prefab }) {
        // deterministic seeded scatter, same layout family as Blender sample
        let seed = 20270102;
        const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
        const parent = new Node('forest'); this.node.parent!.addChild(parent);
        const positions: [number, number][] = [];
        let attempts = 0;
        while (positions.length < 46 && attempts++ < 1400) {
            const x = -36 + rnd() * 38, y = 4 + rnd() * 30;
            if (y > 18 && x > -27 && x < -2) continue;
            if (positions.some(p => Math.hypot(x - p[0], y - p[1]) < 5.6)) continue;
            positions.push([x, y]);
        }
        // LOD comparison rows (always lod0..3 left to right)
        for (let lod = 0; lod < 4; lod++) {
            this.addTree(parent, prefabs, 'oak', -24 + lod * 6.2, 27, 1.0, 0.3, lod, true);
            this.addTree(parent, prefabs, 'spruce', -24 + lod * 6.2, 20.5, 1.0, -0.2, lod, true);
        }
        for (const [x, y] of positions) {
            const sp = rnd() < 0.58 ? 'oak' : 'spruce';
            this.addTree(parent, prefabs, sp, x, y, 0.52 + rnd() * 0.26, rnd() * 6.28, 2, false);
        }
        this.log(`forest built trees=${this.trees.length} (8 fixed row + ${positions.length} LOD-switched)`);
        this.buildFoamPool();
    }
    private addTree(parent: Node, prefabs: { [k: string]: Prefab }, sp: string, bx: number, by: number,
                    scale: number, rot: number, fixedLod: number, fixed: boolean) {
        const root = new Node(`tree-${sp}`); parent.addChild(root);
        const pos = B(bx, by, 0); root.setPosition(pos);
        root.setRotationFromEuler(0, -rot * 180 / Math.PI, 0);
        root.setScale(scale, scale, scale);
        const lods: Node[] = [];
        for (let lod = 0; lod < 4; lod++) {
            const pf = prefabs[`${sp}-lod${lod}`];
            const n = pf ? instantiate(pf) : new Node(`missing-${sp}-lod${lod}`);
            n.active = (lod === fixedLod); root.addChild(n); lods.push(n);
        }
        this.trees.push({ root, lods, lod: fixedLod, pos });
        if (fixed) (this.trees[this.trees.length - 1] as any).fixed = true;
    }
    private foamMerged: Node | null = null;
    private foamMat: Material | null = null;
    private buildFoamPool() {
        // REFINE: 24 foam quads merged into ONE mesh (1 DrawCall instead of 24).
        // Positions baked downstream of the 3 stones; whole-mesh alpha pulse +
        // small downstream offset keeps motion readable without per-quad nodes.
        const parent = new Node('creek-foam-merged'); this.node.parent!.addChild(parent);
        const positions: number[] = []; const uvs: number[] = []; const indices: number[] = [];
        let vi = 0;
        for (let i = 0; i < 24; i++) {
            const stoneV = [0.30, 0.55, 0.78][i % 3];
            const v = stoneV + 0.01 + (i % 8) * 0.012;
            const off = [-0.03, 0.05, -0.04][i % 3];
            const cx = 0.5 + 0.20 * Math.sin(2 * Math.PI * 1.15 * v + 0.4) + off;
            const bx = 2 + (cx - 0.5) * 10, by = -17 + (v - 0.5) * 28;
            const w = 0.35 + (i % 4) * 0.09, h = 0.25 + (i % 3) * 0.07;
            // Blender (x,y,z-up) -> Cocos (x,z,-y); quad flat at z=0.09
            const corners: [number, number][] = [[bx-w,by-h],[bx+w,by-h],[bx+w,by+h],[bx-w,by+h]];
            for (const [x,y] of corners) positions.push(x, 0.09, -y);
            uvs.push(0,0, 1,0, 1,1, 0,1);
            indices.push(vi, vi+2, vi+1, vi, vi+3, vi+2); vi += 4;
        }
        const mr = parent.addComponent(MeshRenderer);
        mr.mesh = utils.createMesh({ positions, uvs, indices } as any);
        const mat = new Material(); mat.initialize({ effectName: 'builtin-unlit' });
        mat.setProperty('mainColor', new Color(255, 255, 255, 190));
        if (this.foamTex) mat.setProperty('mainTexture', this.foamTex);
        mr.material = mat; mr.shadowCastingMode = MeshRenderer.ShadowCastingMode.OFF;
        this.foamMerged = parent; this.foamMat = mat;
        this.log('creek foam merged mesh quads=24 drawcalls=1 (was 24 nodes)');
    }
    update(dt: number) {
        this.time += dt; this.frames++; this.elapsed += dt;
        if (dt > this.worst && this.frames > 30) this.worst = dt;
        if (this.tour) {
            this.tourT += dt;
            const phase = (Math.sin(this.tourT * 0.16) + 1) / 2; // 0 far .. 1 near
            const dist = 46 - phase * 36;
            this.node.setPosition(B(-16, 10 - dist, 3.4 + dist * 0.16));
            this.node.lookAt(B(-16, 12, 2.4));
        }
        // LOD switching with hysteresis, checked every frame (64 trees, trivial cost)
        const camPos = this.node.worldPosition;
        const counts = [0, 0, 0, 0];
        for (const t of this.trees) {
            if ((t as any).fixed) { counts[t.lod]++; continue; }
            const dist = Vec3.distance(camPos, t.pos);
            const nl = pickLod(dist, t.lod);
            if (nl !== t.lod) {
                t.lods[t.lod].active = false; t.lods[nl].active = true; t.lod = nl;
            }
            counts[t.lod]++;
        }
        if (counts.join() !== this.lodCounts.join()) {
            this.lodCounts = counts;
            this.log(`LOD counts lod0=${counts[0]} lod1=${counts[1]} lod2=${counts[2]} lod3=${counts[3]}`);
        }
        if (this.creekMat) {
            try { this.creekMat.setProperty('params', new Vec4(this.time, this.creekMode, 0.16, 1.0)); } catch (e) { /* ignore */ }
        }
        for (const m of this.fallsMats) {
            try {
                const p: any = (m as any).getProperty ? (m as any).getProperty('params') : null;
                const speed = p ? p.y : 0.5, op = p ? p.z : 0.85, rep = p ? p.w : 1.6;
                m.setProperty('params', new Vec4(this.time, speed, op, rep));
            } catch (e) { /* ignore */ }
        }
        // foam merged mesh: alpha pulse + slight downstream drift, mode 2 only
        if (this.foamMerged) {
            const showFoam = this.creekMode === 2;
            this.foamMerged.active = showFoam;
            if (showFoam && this.foamMat) {
                const a = 150 + Math.round(55 * (0.5 + 0.5 * Math.sin(this.time * 1.7)));
                try { this.foamMat.setProperty('mainColor', new Color(255, 255, 255, a)); } catch (e) { /* ignore */ }
                this.foamMerged.setPosition(0, 0, -0.06 * (0.5 + 0.5 * Math.sin(this.time * 0.9)));
            }
        }
        if (this.elapsed >= 10) {
            this.log(`perf 10s frames=${this.frames} avgFps=${(this.frames / this.elapsed).toFixed(1)} worstFrameMs=${(this.worst * 1000).toFixed(1)} stripes=${this.stripes} creekMode=${this.creekMode}`);
            this.frames = 0; this.elapsed = 0; this.worst = 0;
        }
    }
    private downloadLog() {
        try {
            const blob = new Blob([this.logLines.join('\n')], { type: 'text/plain' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob); a.download = 'forest-lod-water-flow-log.txt'; a.click();
        } catch (e) { console.warn('log download unsupported', e); }
    }
    onDestroy() { input.off(Input.EventType.KEY_DOWN, this.onKey, this); }
}
