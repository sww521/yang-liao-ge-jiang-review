import { _decorator, Component, Node, Vec3, director, profiler } from 'cc';
const { ccclass, property } = _decorator;

// A8 candidate scene tour: 60s+ camera path + FPS logging for E3 evidence.
// Attach to the main Camera node. Scene GLB root at origin, sheep at (-42,-20,2) area
// in Blender coords -> Creator coords are (x, z, -y) after glTF Y-up import; verify visually.
@ccclass('SceneTour')
export class SceneTour extends Component {
    @property duration = 70;
    private t = 0;
    private frames = 0;
    private worst = 0;
    private waypoints: Vec3[] = [
        new Vec3(-52, 26, 42), new Vec3(-38, 12, 18), new Vec3(-28, 13, 4),
        new Vec3(-10, 17, -4), new Vec3(8, 14, 2), new Vec3(24, 17, 8),
        new Vec3(40, 20, -14), new Vec3(18, 15, 34), new Vec3(-8, 14, 38),
        new Vec3(-42, 10, 30),
    ];
    private targets: Vec3[] = [
        new Vec3(-6, 5, -4), new Vec3(-30, 4, 6), new Vec3(-18, 6, -9),
        new Vec3(-2, 8, -15), new Vec3(18, 5, -10), new Vec3(36, 10, -7),
        new Vec3(20, 4, 18), new Vec3(-10, 3, 24), new Vec3(-40, 3, 20),
        new Vec3(-42, 3, 20),
    ];
    start() {
        profiler.showStats();
        console.log('[A8-E3] tour start, duration', this.duration);
    }
    update(dt: number) {
        this.t += dt; this.frames++;
        if (dt > this.worst) this.worst = dt;
        if (this.frames % 120 === 0) {
            console.log(`[A8-E3] t=${this.t.toFixed(1)}s fps=${(1 / dt).toFixed(1)} worstFrameMs=${(this.worst * 1000).toFixed(1)}`);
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
            console.log(`[A8-E3] tour done frames=${this.frames} avgFps=${(this.frames / this.t).toFixed(1)} worstFrameMs=${(this.worst * 1000).toFixed(1)}`);
            this.enabled = false;
        }
    }
}
