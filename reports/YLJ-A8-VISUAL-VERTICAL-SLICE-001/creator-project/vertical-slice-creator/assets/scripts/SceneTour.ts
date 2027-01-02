import { _decorator, Component, Node, Vec3, Vec4, director, profiler, Color, DirectionalLight, Camera, find, MeshRenderer, resources, Prefab, instantiate, input, Input, KeyCode, EventKeyboard } from 'cc';
const { ccclass, property } = _decorator;

// YLJ-A8-VISUAL-SYSTEM-REBUILD-001 Phase1 sample tour.
// Preset hemisphere ambient + warm sun + fog=horizon + sky-blue clear colour.
// Keys: 1=A, 2=B, 3=C, R=restart, T=toggle tour, B=download log.
// Blender (x,y,z) -> Creator glTF Y-up (x,z,-y); waypoints are Creator coords.
@ccclass('SceneTour')
export class SceneTour extends Component {
    @property duration = 60;
    private t = 0; private elapsed = 0; private frames = 0; private worst = 0;
    private auto = true; private variant = 'A';
    private island: Node | null = null;
    private fallsMats: any[] = [];
    private logLines: string[] = [];
    private waypoints: Vec3[] = [
        new Vec3(15.5, 10.5, 19.5), new Vec3(-0.5, 6.5, 13.5), new Vec3(-13, 7, 10),
        new Vec3(-16, 11, -4), new Vec3(0, 13, -17), new Vec3(15, 10, -11),
        new Vec3(13.5, 5.2, 10.5), new Vec3(0, 26, 30)];
    private targets: Vec3[] = [
        new Vec3(-1.2, 2.4, -0.5), new Vec3(-4.2, 2.6, 0.5), new Vec3(-6.6, 2.2, 2.5),
        new Vec3(-2, 2.5, -2), new Vec3(0, 2, 0), new Vec3(4, 2.5, 2),
        new Vec3(7.8, 2.2, 2.2), new Vec3(0, 1.5, -1)];
    private log(msg: string) {
        const line = `[A8-VISUAL-SAMPLE] ${msg}`;
        console.log(line); this.logLines.push(line);
    }
    start() {
        profiler.showStats();
        const scene = director.getScene();
        if (scene) {
            const amb: any = scene.globals.ambient;
            amb.skyColor = new Color(150, 198, 255, 255);
            amb.groundColor = new Color(126, 156, 98, 255);
            amb.skyIllum = 0.85;
            const fog: any = (scene.globals as any).fog;
            if (fog) {
                fog.enabled = true; fog.type = 0;
                fog.fogColor = new Color(205, 232, 250, 255);
                fog.fogStart = 70; fog.fogEnd = 220;
            }
            const skybox: any = (scene.globals as any).skybox;
            if (skybox) skybox.enabled = false;
        }
        const cam = this.node.getComponent(Camera);
        if (cam) cam.clearColor = new Color(140, 196, 245, 255);
        const lightNode = find('Main Light');
        const dl = lightNode ? lightNode.getComponent(DirectionalLight) : null;
        if (dl) {
            dl.color = new Color(255, 236, 205, 255);
            dl.illuminance = 65000; dl.shadowEnabled = true;
        }
        input.on(Input.EventType.KEY_DOWN, this.onKey, this);
        this.loadVariant('A');
        this.log('tour start preset applied keys 1=A 2=B 3=C R=restart T=tour B=log');
    }
    private onKey(e: EventKeyboard) {
        if (e.keyCode === KeyCode.DIGIT_1) this.loadVariant('A');
        else if (e.keyCode === KeyCode.DIGIT_2) this.loadVariant('B');
        else if (e.keyCode === KeyCode.DIGIT_3) this.loadVariant('C');
        else if (e.keyCode === KeyCode.KEY_R) { this.t = 0; this.frames = 0; this.worst = 0; this.auto = true; this.log('tour restarted'); }
        else if (e.keyCode === KeyCode.KEY_T) { this.auto = !this.auto; this.log(`auto tour ${this.auto}`); }
        else if (e.keyCode === KeyCode.KEY_B) this.downloadLog();
    }
    private loadVariant(v: string) {
        const name = 'vertical-slice-' + v.toLowerCase();
        resources.load(`${name}/${name}`, Prefab, (err, prefab) => {
            if (err || !prefab) { console.error('sample load failed', v, err); this.log(`LOAD FAILED ${v}`); return; }
            if (this.island) { this.island.destroy(); this.island = null; }
            this.variant = v;
            this.island = instantiate(prefab);
            this.island.name = `Sample${v}`;
            director.getScene()?.addChild(this.island);
            this.fallsMats = [];
            const walk = (n: Node) => {
                const mr = n.getComponent(MeshRenderer);
                if (mr && /sky|cloud|sea|mist|falls/.test(n.name)) {
                    mr.shadowCastingMode = MeshRenderer.ShadowCastingMode.OFF;
                }
                if (mr && /falls/.test(n.name)) {
                    const mats: any[] = (mr as any).materials || [];
                    mats.forEach((m) => { if (m) this.fallsMats.push(m); });
                }
                n.children.forEach(walk);
            };
            walk(this.island);
            this.log(`variant ${v} loaded fallsMats=${this.fallsMats.length}`);
        });
    }
    private downloadLog() {
        try {
            const blob = new Blob([this.logLines.join('\n')], { type: 'text/plain' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'a8-vertical-slice-log.txt'; a.click();
        } catch (err) { console.error('log download failed', err); }
    }
    update(dt: number) {
        this.frames++;
        if (dt > this.worst) this.worst = dt;
        this.elapsed += dt; const off = (this.elapsed * 0.55) % 1;
        for (const m of this.fallsMats) {
            try { m.setProperty('tilingOffset', new Vec4(1, 1, 0, -off)); } catch (e) { /* no tilingOffset */ }
        }
        if (!this.auto) return;
        this.t += dt;
        if (this.frames % 120 === 0) {
            this.log(`variant=${this.variant} t=${this.t.toFixed(1)}s fps=${(1 / dt).toFixed(1)} worstFrameMs=${(this.worst * 1000).toFixed(1)}`);
        }
        const seg = Math.min(this.waypoints.length - 2,
            Math.floor(this.t / this.duration * (this.waypoints.length - 1)));
        const local = (this.t / this.duration * (this.waypoints.length - 1)) - seg;
        const s = local * local * (3 - 2 * local);
        const pos = new Vec3(); Vec3.lerp(pos, this.waypoints[seg], this.waypoints[seg + 1], s);
        const tgt = new Vec3(); Vec3.lerp(tgt, this.targets[seg], this.targets[seg + 1], s);
        this.node.setWorldPosition(pos);
        this.node.lookAt(tgt);
        if (this.t >= this.duration) {
            this.log(`tour done variant=${this.variant} frames=${this.frames} avgFps=${(this.frames / this.t).toFixed(1)} worstFrameMs=${(this.worst * 1000).toFixed(1)}`);
            this.auto = false;
        }
    }
}
