import { _decorator, Component, Vec3, director, profiler, Color, DirectionalLight, Camera, find, resources, Prefab, instantiate, input, Input, KeyCode, EventKeyboard } from 'cc';
const { ccclass } = _decorator;
// YLJ-AI-SCENE-ART-PIPELINE-001 isolated Creator sample. Keys: 1=main 2=side B=download log.
@ccclass('AiComposition')
export class AiComposition extends Component {
    private logLines: string[] = [];
    private frames = 0; private elapsed = 0;
    private cams = [
        { pos: new Vec3(0, 15, 21), tgt: new Vec3(0, 1.2, 0) },
        { pos: new Vec3(-13, 9, 14), tgt: new Vec3(0, 1.0, 0) },
    ];
    private log(m: string) { const l = `[AI-COMPOSITION] ${m}`; console.log(l); this.logLines.push(l); }
    start() {
        profiler.showStats();
        const scene = director.getScene();
        if (scene) {
            const amb: any = scene.globals.ambient;
            amb.skyColor = new Color(165, 212, 250, 255);
            amb.groundColor = new Color(140, 175, 110, 255);
            amb.skyIllum = 0.95;
            const skybox: any = (scene.globals as any).skybox;
            if (skybox) skybox.enabled = false;
        }
        const cam = this.node.getComponent(Camera);
        if (cam) { cam.clearColor = new Color(150, 205, 248, 255); cam.far = 300; }
        const dlNode = find('Main Light');
        const dl = dlNode ? dlNode.getComponent(DirectionalLight) : null;
        if (dl) { dl.color = new Color(255, 240, 215, 255); dl.illuminance = 65000; dl.shadowEnabled = true; }
        input.on(Input.EventType.KEY_DOWN, this.onKey, this);
        this.setCam(0);
        resources.load('composition-scene', Prefab, (err, prefab) => {
            if (err || !prefab) { this.log(`composition-scene load FAILED ${err}`); return; }
            const node = instantiate(prefab);
            node.setPosition(0, 0, 0);
            director.getScene()?.addChild(node);
            this.log('composition-scene loaded');
        });
        this.log('start keys 1=main 2=side B=log');
    }
    private setCam(i: number) {
        const c = this.cams[i];
        this.node.setPosition(c.pos);
        this.node.lookAt(c.tgt);
        this.log(`camera ${i + 1}`);
    }
    private onKey(e: EventKeyboard) {
        if (e.keyCode === KeyCode.DIGIT_1) this.setCam(0);
        else if (e.keyCode === KeyCode.DIGIT_2) this.setCam(1);
        else if (e.keyCode === KeyCode.KEY_B) this.downloadLog();
    }
    update(dt: number) {
        this.frames++; this.elapsed += dt;
        if (this.elapsed >= 10) {
            this.log(`perf 10s avgFps=${(this.frames / this.elapsed).toFixed(1)}`);
            this.frames = 0; this.elapsed = 0;
        }
    }
    private downloadLog() {
        const blob = new Blob([this.logLines.join('\n')], { type: 'text/plain' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'ai-composition-log.txt';
        a.click();
    }
}
