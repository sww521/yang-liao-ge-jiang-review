import { _decorator, Component, Node, Vec3, profiler, resources, Prefab, instantiate, input, Input, EventKeyboard, KeyCode, Camera, Color, DirectionalLight, find, MeshRenderer } from 'cc';
const { ccclass } = _decorator;
// Grass atlas E3 A/B: A=258 merged single mesh, B=258 independent meshes. Keys: A/B switch, 1 close 2 game 3 side, P profiler.
@ccclass('GrassABTest')
export class GrassABTest extends Component {
    private a: Node | null = null; private b: Node | null = null;
    private frames = 0; private acc = 0; private mode = 'A';
    start() {
        profiler.showStats();
        const cam = find('Main Camera'); if (cam) { cam.setPosition(9, 8, 11); cam.lookAt(new Vec3(0, 0.4, 0)); }
        const c = cam?.getComponent(Camera); if (c) c.clearColor = new Color(178, 224, 245, 255);
        resources.load('grass-merged', Prefab, (e, p) => { if (!e && p) { this.a = instantiate(p); this.node.scene.addChild(this.a); console.log('[GRASS-E3] A merged loaded'); } else console.error('[GRASS-E3] A load fail', e); });
        resources.load('grass-baseline', Prefab, (e, p) => { if (!e && p) { this.b = instantiate(p); this.b.active = false; this.node.scene.addChild(this.b); console.log('[GRASS-E3] B baseline loaded renderers=', this.b.getComponentsInChildren(MeshRenderer).length); } else console.error('[GRASS-E3] B load fail', e); });
        input.on(Input.EventType.KEY_DOWN, (ev: EventKeyboard) => {
            if (ev.keyCode === KeyCode.KEY_A) this.setMode('A');
            if (ev.keyCode === KeyCode.KEY_B) this.setMode('B');
            const cam2 = find('Main Camera'); if (!cam2) return;
            if (ev.keyCode === KeyCode.DIGIT_1) { cam2.setPosition(2.5, 1.6, 3.5); cam2.lookAt(new Vec3(0, 0.4, 0)); }
            if (ev.keyCode === KeyCode.DIGIT_2) { cam2.setPosition(9, 8, 11); cam2.lookAt(new Vec3(0, 0.4, 0)); }
            if (ev.keyCode === KeyCode.DIGIT_3) { cam2.setPosition(11, 1.2, 0); cam2.lookAt(new Vec3(0, 0.4, 0)); }
        });
    }
    setMode(m: string) { this.mode = m; if (this.a) this.a.active = m === 'A'; if (this.b) this.b.active = m === 'B'; this.frames = 0; this.acc = 0; console.log('[GRASS-E3] mode', m); }
    update(dt: number) { this.frames++; this.acc += dt; if (this.acc >= 2) { console.log(`[GRASS-E3] mode=${this.mode} fps=${(this.frames / this.acc).toFixed(1)} frames=${this.frames}`); this.frames = 0; this.acc = 0; } }
}
