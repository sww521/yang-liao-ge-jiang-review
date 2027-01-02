import { _decorator, Component, Node, Vec3, Vec4, director, profiler, Color, DirectionalLight, Camera, find, MeshRenderer, Material, Texture2D, EffectAsset, resources, Prefab, instantiate, input, Input, KeyCode, EventKeyboard, primitives, utils } from 'cc';
const { ccclass, property } = _decorator;

// YLJ-WATER-VISUAL-PROTOTYPE-001 isolated Creator sample.
// Keys: 1=waterfall 2=sea/shore 3=sheep entry | 4=baseline 5=caustics 6=wetness 7=entry FX 8=combined
// R=replay entry state, N=next entry state, B=download log.
// Visual test event only: no swimming / fall判定 / physics / formal gameplay logic.
@ccclass('WaterPrototype')
export class WaterPrototype extends Component {
    @property duration = 60;
    private logLines: string[] = [];
    private frames = 0; private elapsed = 0; private worst = 0;
    private sceneRoot: Node | null = null;
    private sheep: Node | null = null;
    private causticMats: Material[] = [];
    private mode = 'combined';
    private sample = 0;
    private entryEnabled = true;
    private entryState = 0; // 0 low 1 high 2 diagonal 3 rest-again
    private entryT = 0; private entryFired = false;
    private poolPeak = 0;
    private ripples: { n: Node, t: number, life: number, max: number }[] = [];
    private splashes: { n: Node, v: Vec3, t: number, life: number }[] = [];
    private trails: { n: Node, t: number, life: number }[] = [];
    private texRipple: Texture2D | null = null;
    private texSplash: Texture2D | null = null;
    private texFoam: Texture2D | null = null;
    private cams = [
        { pos: new Vec3(-18, 5.5, 15), tgt: new Vec3(-18, 2.0, -0.8) },
        { pos: new Vec3(-8, 9, 12), tgt: new Vec3(0, 0.4, 1.0) },
        { pos: new Vec3(13.2, 5.2, 8.2), tgt: new Vec3(18, 0.6, 0.6) },
    ];
    private log(msg: string) { const l = `[WATER-PROTOTYPE] ${msg}`; console.log(l); this.logLines.push(l); }
    start() {
        profiler.showStats();
        const scene = director.getScene();
        if (scene) {
            const amb: any = scene.globals.ambient;
            amb.skyColor = new Color(160, 205, 255, 255);
            amb.groundColor = new Color(130, 160, 105, 255);
            amb.skyIllum = 0.9;
            const fog: any = (scene.globals as any).fog;
            if (fog) { fog.enabled = true; fog.type = 0; fog.fogColor = new Color(205, 232, 250, 255); fog.fogStart = 60; fog.fogEnd = 220; }
            const skybox: any = (scene.globals as any).skybox;
            if (skybox) skybox.enabled = false;
        }
        const cam = this.node.getComponent(Camera);
        if (cam) cam.clearColor = new Color(165, 212, 248, 255);
        const dlNode = find('Main Light');
        const dl = dlNode ? dlNode.getComponent(DirectionalLight) : null;
        if (dl) { dl.color = new Color(255, 238, 210, 255); dl.illuminance = 65000; dl.shadowEnabled = true; }
        input.on(Input.EventType.KEY_DOWN, this.onKey, this);
        this.setCam(0);
        this.loadAll();
        this.log('start keys 1/2/3 samples 4=baseline 5=caustics 6=wet 7=entry 8=combined R=replay N=next-entry B=log');
    }
    private setCam(i: number) {
        this.sample = i;
        const c = this.cams[i];
        this.applyFxVisibility();
        this.node.setPosition(c.pos);
        this.node.lookAt(c.tgt);
        this.log(`camera sample ${'ABC'[i]}`);
    }
    private onKey(e: EventKeyboard) {
        if (e.keyCode === KeyCode.DIGIT_1) this.setCam(0);
        else if (e.keyCode === KeyCode.DIGIT_2) this.setCam(1);
        else if (e.keyCode === KeyCode.DIGIT_3) this.setCam(2);
        else if (e.keyCode === KeyCode.DIGIT_4) this.setMode('baseline');
        else if (e.keyCode === KeyCode.DIGIT_5) this.setMode('caustics');
        else if (e.keyCode === KeyCode.DIGIT_6) this.setMode('wet');
        else if (e.keyCode === KeyCode.DIGIT_7) this.setMode('entry');
        else if (e.keyCode === KeyCode.DIGIT_8) this.setMode('combined');
        else if (e.keyCode === KeyCode.KEY_R) this.replayEntry();
        else if (e.keyCode === KeyCode.KEY_N) { this.entryState = (this.entryState + 1) % 4; this.replayEntry(); }
        else if (e.keyCode === KeyCode.KEY_B) this.downloadLog();
    }
    private setMode(m: string) {
        this.mode = m;
        const caustics = (m === 'caustics' || m === 'combined');
        const wet = (m === 'wet' || m === 'combined');
        this.entryEnabled = (m === 'entry' || m === 'combined');
        this.applyFxVisibility();
        if (!this.entryEnabled) this.clearPool();
        this.log(`mode=${m} caustics=${caustics} wet=${wet} entry=${this.entryEnabled}`);
    }
    private applyFxVisibility() {
        if (!this.sceneRoot) return;
        const caustics = (this.mode === 'caustics' || this.mode === 'combined');
        const wet = (this.mode === 'wet' || this.mode === 'combined');
        const tag = '_' + 'ABC'[this.sample] + '_';
        const walk = (n: Node) => {
            if (n.name.startsWith('FXC_') || n.name.startsWith('FXC2_')) n.active = caustics && n.name.includes(tag);
            if (n.name.startsWith('FXW_')) n.active = wet && (n.name.includes(tag) || n.name === 'FXW_wet');
            n.children.forEach(walk);
        };
        walk(this.sceneRoot);
    }
    private loadAll() {
        resources.load('water-scene/water-scene', Prefab, (err, prefab) => {
            if (err || !prefab) { console.error('water-scene load failed', err); this.log('LOAD FAILED water-scene'); return; }
            this.sceneRoot = instantiate(prefab);
            this.sceneRoot.name = 'WaterScene';
            director.getScene()?.addChild(this.sceneRoot);
            let nodes = 0; const walk = (n: Node) => { nodes++; n.children.forEach(walk); }; walk(this.sceneRoot);
            this.log(`water-scene loaded nodes=${nodes}`);
            this.applyCausticsEffect();
            this.setMode(this.mode);
        });
        resources.load('sheep-v10/sheep-v10', Prefab, (err, prefab) => {
            if (err || !prefab) { console.error('sheep load failed', err); this.log('LOAD FAILED sheep-v10'); return; }
            this.sheep = instantiate(prefab);
            this.sheep.name = 'SheepV10ReadOnly';
            director.getScene()?.addChild(this.sheep);
            this.log('sheep-v10 loaded (read-only frozen model)');
            this.replayEntry();
        });
        resources.load('ripple/texture', Texture2D, (e, t) => { if (!e && t) this.texRipple = t; });
        resources.load('splash/texture', Texture2D, (e, t) => { if (!e && t) this.texSplash = t; });
        resources.load('foam/texture', Texture2D, (e, t) => { if (!e && t) this.texFoam = t; });
    }
    private applyCausticsEffect() {
        resources.load('caustics/texture', Texture2D, (e1, tex) => {
            if (e1 || !tex) { this.log('caustics texture load failed, keep GLB material'); return; }
            resources.load('caustics-effect', EffectAsset, (e2, eff) => {
                const targets: Node[] = [];
                if (this.sceneRoot) { const walk = (n: Node) => { if (n.name.startsWith('FXC')) targets.push(n); n.children.forEach(walk); }; walk(this.sceneRoot); }
                for (const n of targets) {
                    const mr = n.getComponent(MeshRenderer); if (!mr) continue;
                    try {
                        const mat = new Material();
                        if (!e2 && eff) {
                            mat.initialize({ effectAsset: eff });
                            mat.setProperty('mainTexture', tex);
                            mat.setProperty('mainColor', new Color(190, 240, 255, 255));
                            mat.setProperty('params', new Vec4(0, 0, 0.85, 0));
                            this.causticMats.push(mat);
                        } else {
                            mat.initialize({ effectName: 'builtin-unlit', technique: 1, defines: { USE_TEXTURE: true } });
                            mat.setProperty('mainTexture', tex);
                            mat.setProperty('mainColor', new Color(190, 240, 255, 110));
                            this.log('caustics effect load failed, fallback builtin-unlit transparent');
                        }
                        mr.material = mat;
                        mr.shadowCastingMode = MeshRenderer.ShadowCastingMode.OFF;
                    } catch (err) { console.warn('caustics material skip', n.name, err); }
                }
                this.log(`caustics material applied nodes=${targets.length} customEffect=${!e2 && !!eff}`);
            });
        });
    }
    // ---- entry FX pool (bounded, recycled) ----
    private makePlane(tex: Texture2D | null, alpha: number): Node {
        const n = new Node('fx');
        const mr = n.addComponent(MeshRenderer);
        mr.mesh = utils.createMesh(primitives.plane({}));
        const mat = new Material();
        mat.initialize({ effectName: 'builtin-unlit', technique: 1, defines: { USE_TEXTURE: true } });
        if (tex) mat.setProperty('mainTexture', tex);
        mat.setProperty('mainColor', new Color(235, 250, 255, alpha));
        mr.material = mat;
        mr.shadowCastingMode = MeshRenderer.ShadowCastingMode.OFF;
        director.getScene()?.addChild(n);
        return n;
    }
    private clearPool() {
        for (const r of this.ripples) r.n.destroy();
        for (const s of this.splashes) s.n.destroy();
        for (const t of this.trails) t.n.destroy();
        this.ripples = []; this.splashes = []; this.trails = [];
    }
    private spawnEntry(pos: Vec3, speed: number, dir: Vec3) {
        if (!this.entryEnabled) return;
        const strength = Math.min(1, 0.35 + speed / 6);
        // ripples: 3 rings, capped pool 12
        for (let i = 0; i < 3 && this.ripples.length < 12; i++) {
            const n = this.makePlane(this.texRipple, 200);
            n.setPosition(pos.x, 0.06 + i * 0.012, pos.z);
            this.ripples.push({ n, t: -i * 0.22, life: 1.6, max: (1.6 + i * 1.1) * (0.7 + strength * 0.6) });
        }
        // splash droplets: capped pool 48, count by speed
        const count = Math.round(6 + strength * 16);
        for (let i = 0; i < count && this.splashes.length < 48; i++) {
            const n = this.makePlane(this.texSplash, 255);
            const a = Math.random() * Math.PI * 2;
            const r = 0.25 + Math.random() * 0.45;
            n.setPosition(pos.x + Math.cos(a) * r, 0.15, pos.z + Math.sin(a) * r * 0.75);
            n.setScale(0.27, 1, 0.4);
            n.setRotationFromEuler(65, 0, -a * 57.3);
            const v = new Vec3(Math.cos(a) * (0.5 + strength) + dir.x * speed * 0.18, 1.6 + Math.random() * 1.8 * strength, Math.sin(a) * (0.5 + strength) + dir.z * speed * 0.18);
            this.splashes.push({ n, v, t: 0, life: 0.75 });
        }
        // trail behind motion
        if (this.trails.length < 8) {
            const n = this.makePlane(this.texFoam, 150);
            n.setPosition(pos.x - dir.x * 1.1, 0.05, pos.z - dir.z * 1.1);
            n.setScale(2.2 * strength + 0.8, 1, 0.9);
            n.setRotationFromEuler(0, Math.atan2(dir.x, dir.z) * 57.3, 0);
            this.trails.push({ n, t: 0, life: 2.2 });
        }
        const total = this.ripples.length + this.splashes.length + this.trails.length;
        if (total > this.poolPeak) this.poolPeak = total;
        this.log(`entry FX spawn speed=${speed.toFixed(1)} ripples=${this.ripples.length} splash=${this.splashes.length} trails=${this.trails.length} peak=${this.poolPeak}`);
    }
    private replayEntry() {
        this.entryT = 0; this.entryFired = false;
        const names = ['low-speed', 'high-speed', 'diagonal', 'rest-again'];
        this.log(`entry replay state=${names[this.entryState]}`);
    }
    update(dt: number) {
        this.frames++; this.elapsed += dt; if (dt > this.worst) this.worst = dt;
        // caustics scroll (script-driven offset, no compute shader)
        const t = this.elapsed;
        for (const m of this.causticMats) {
            try { m.setProperty('params', new Vec4((t * 0.018) % 1, (t * 0.012) % 1, 0.55, 0)); } catch (e) { /* ignore */ }
        }
        // sheep entry test animation (visual event only)
        if (this.sheep) {
            this.entryT += dt;
            const dur = [3.2, 1.7, 2.4, 3.6][this.entryState];
            const p = Math.min(1, this.entryT / dur);
            const start = new Vec3(13.6, 0.55, 0.8);
            const end = new Vec3(17.6, 0.02, 0.8);
            if (this.entryState === 2) { start.set(14.2, 0.55, 3.2); end.set(17.4, 0.02, 0.4); }
            if (this.entryState === 3 && p < 0.35) { /* rest at shore */ }
            const q = this.entryState === 3 ? Math.max(0, (p - 0.35) / 0.65) : p;
            const x = start.x + (end.x - start.x) * q;
            const z = start.z + (end.z - start.z) * q;
            const y = start.y + (end.y - start.y) * q + Math.sin(q * Math.PI) * 0.45;
            this.sheep.setPosition(x, y, z);
            this.sheep.setRotationFromEuler(0, this.entryState === 2 ? -38 : -90, 0);
            if (!this.entryFired && q > 0.82) {
                this.entryFired = true;
                const speed = [2.0, 5.2, 3.4, 1.6][this.entryState];
                const dir = new Vec3(end.x - start.x, 0, end.z - start.z); dir.normalize();
                this.spawnEntry(new Vec3(end.x, 0, end.z), speed, dir);
            }
            if (p >= 1 && this.entryT > dur + 2.6) this.replayEntry();
        }
        // pool update + recycle
        const step = (arr: any[], fn: (o: any) => boolean) => {
            for (let i = arr.length - 1; i >= 0; i--) { if (fn(arr[i])) { arr[i].n.destroy(); arr.splice(i, 1); } }
        };
        step(this.ripples, (r) => {
            r.t += dt; if (r.t < 0) { r.n.active = false; return false; }
            r.n.active = true;
            const k = r.t / r.life; const s = 0.4 + (r.max - 0.4) * k;
            r.n.setScale(s, 1, s * 0.78);
            return k >= 1;
        });
        step(this.splashes, (s) => {
            s.t += dt; s.v.y -= 6.5 * dt;
            const p = s.n.position;
            s.n.setPosition(p.x + s.v.x * dt, Math.max(0.05, p.y + s.v.y * dt), p.z + s.v.z * dt);
            return s.t >= s.life;
        });
        step(this.trails, (tr) => { tr.t += dt; return tr.t >= tr.life; });
    }
    private downloadLog() {
        const avg = this.frames > 0 ? (this.elapsed / this.frames * 1000).toFixed(2) : '0';
        this.log(`summary frames=${this.frames} elapsed=${this.elapsed.toFixed(1)}s avgFrameMs=${avg} worstFrameMs=${(this.worst * 1000).toFixed(1)} poolPeak=${this.poolPeak} poolNow=${this.ripples.length + this.splashes.length + this.trails.length} mode=${this.mode}`);
        try {
            const blob = new Blob([this.logLines.join('\n')], { type: 'text/plain' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob); a.download = 'water-prototype-log.txt'; a.click();
        } catch (e) { console.warn('log download unsupported', e); }
    }
    onDestroy() { input.off(Input.EventType.KEY_DOWN, this.onKey, this); }
}
