import { _decorator, Component, Node, Vec3, director, profiler, Color, DirectionalLight, find, MeshRenderer, resources, Prefab, instantiate } from 'cc';
const { ccclass, property } = _decorator;

// A8 candidate scene tour: 60s+ camera path + FPS logging for E3 evidence.
// Attach to the main Camera node. Scene GLB root at origin, sheep at (-42,-20,2) area
// in Blender coords -> Creator coords are (x, z, -y) after glTF Y-up import; verify visually.
@ccclass('SceneTour')
export class SceneTour extends Component {
    @property duration = 60;
    private t = 0;
    private frames = 0;
    private worst = 0;
    private waypoints: Vec3[] = [new Vec3(0,9,19),new Vec3(-13,6,10),new Vec3(-10,4,2),new Vec3(0,5,4),new Vec3(10,4,2),new Vec3(13,5,11),new Vec3(6.5,3,13),new Vec3(0,10,20)];
    private targets: Vec3[] = [new Vec3(0,1.8,0),new Vec3(-6,2,-2),new Vec3(-10,2.4,-3.5),new Vec3(0,2,-3),new Vec3(8,1.6,3),new Vec3(6.5,1.4,6.5),new Vec3(6.5,1.2,6.5),new Vec3(0,1.8,0)];
    start() {
        profiler.showStats();
        resources.load('family-combo/family-combo', Prefab, (err, prefab) => {
            if (err || !prefab) { console.error('family load failed', err); return; }
            const island = instantiate(prefab);
            island.name = 'Island';
            director.getScene()?.addChild(island);
            console.log('family loaded');
        });
        // Promo-quality runtime lighting: hemisphere ambient so shadow sides stay
        // sky-blue / warm-green instead of black; warm directional sun.
        const scene = director.getScene();
        if (scene) {
            const amb = scene.globals.ambient;
            amb.skyColor = new Color(168, 208, 255, 255);
            amb.groundColor = new Color(120, 150, 96, 255);
            amb.skyIllum = 0.85;
            // Aerial perspective: fog colour = horizon colour, far islands melt into sky.
            const fog = (scene.globals as any).fog;
            if (fog) {
                fog.enabled = true;
                fog.type = 0; // linear
                fog.fogColor = new Color(190, 220, 245, 255);
                fog.fogStart = 90;
                fog.fogEnd = 260;
            }
        }
        const lightNode = find('Main Light');
        const dl = lightNode ? lightNode.getComponent(DirectionalLight) : null;
        if (dl) {
            dl.color = new Color(255, 238, 214, 255);
            dl.illuminance = 65000;
            dl.shadowEnabled = true;
        }
        // Clouds / far islands / sea must not cast hard shadows on the island.
        const walk = (n: Node) => {
            if (/cloud|far_|sea/.test(n.name)) {
                const mr = n.getComponent(MeshRenderer);
                if (mr) mr.shadowCastingMode = MeshRenderer.ShadowCastingMode.OFF;
            }
            n.children.forEach(walk);
        };
        if (scene) scene.children.forEach(walk);
        console.log('[FINAL-CLOSE-E3] tour start, duration', this.duration);
    }
    update(dt: number) {
        this.t += dt; this.frames++;
        if (dt > this.worst) this.worst = dt;
        if (this.frames % 120 === 0) {
            console.log(`[FINAL-CLOSE-E3] t=${this.t.toFixed(1)}s fps=${(1 / dt).toFixed(1)} worstFrameMs=${(this.worst * 1000).toFixed(1)}`);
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
            console.log(`[FINAL-CLOSE-E3] tour done frames=${this.frames} avgFps=${(this.frames / this.t).toFixed(1)} worstFrameMs=${(this.worst * 1000).toFixed(1)}`);
            this.enabled = false;
        }
    }
}
