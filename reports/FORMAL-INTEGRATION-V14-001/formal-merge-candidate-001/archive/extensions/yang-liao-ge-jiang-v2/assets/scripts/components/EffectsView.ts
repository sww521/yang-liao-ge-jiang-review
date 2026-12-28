// 特效表现组件（由 GameBootstrap 挂到 Game 节点上）
// 按 core/effects.ts 产出的 EffectEvent 播特效。
// 正式版说明：这里先用运行时创建的文字节点（💨/⭐/🪵 等）做占位粒子，
// 正式 3D 粒子（尘土、速度线、碎片）到位后，把 spawnText 换成粒子预制件，
// 调用方（GameFlow / SheepView）不用改——接口就是 playEffect。

import { _decorator, Component, Node, Label, Color, Vec3, tween, UITransform} from 'cc';
import { EffectEvent, EffectKind } from '../core/effects';

const { ccclass, property } = _decorator;

const EFFECT_TEXT: Record<EffectKind, string> = {
    dust: '💨',
    'speed-lines': '—',
    'collision-stars': '⭐',
    'crate-fragments': '🪵',
    'spring-compress': '⬇️',
    'spring-rebound': '⬆️',
    'wool-puff': '☁️',
    'land-squash': '💥',
    'charge-shake': '⚡',
    checkpoint: '✓ 检查点',
    'star-collect': '★ 隐藏奖励！',
    'fail-fell-checkpoint': '掉沟了，回到检查点！',
    'fail-fell-start': '掉沟了，回到出生点！',
    'fail-timeout-checkpoint': '超时了，回到检查点！',
    'fail-timeout-start': '超时了，回到出生点！',
    'fail-weak': '力度不够，再试一次！',
};

@ccclass('EffectsView')
export class EffectsView extends Component {
    @property({ type: Node, tooltip: '特效挂载根节点（不填就挂自己身上）' })
    public fxRoot: Node | null = null;

    private lastSpeedLineAt = -1;

    /** 播一个特效事件（core 层算好的位置和强度） */
    public playEffect(e: EffectEvent): void {
        // 速度线太密会刷屏：0.15 秒内只播一条
        if (e.kind === 'speed-lines') {
            if (this.lastSpeedLineAt >= 0 && e.at - this.lastSpeedLineAt < 0.15) return;
            this.lastSpeedLineAt = e.at;
        }
        this.spawnText(e);
    }

    /** 一次播一批（冲刺结束复盘时用） */
    public playEffects(effects: EffectEvent[]): void {
        for (const e of effects) this.playEffect(e);
    }

    /** 尘土：起跑/落地/推箱时在脚下扬起 */
    public dust(x: number, y: number, intensity = 0.7): void {
        this.playEffect({ kind: 'dust', x, y, intensity, at: 0 });
    }

    /** 碰撞星星：撞石柱/撞箱时头顶冒星 */
    public stars(x: number, y: number, intensity = 0.9): void {
        this.playEffect({ kind: 'collision-stars', x, y, intensity, at: 0 });
    }

    /** 弹簧：压扁再弹起（两个事件连着播） */
    public spring(x: number, y: number): void {
        this.playEffect({ kind: 'spring-compress', x, y, intensity: 0.8, at: 0 });
        this.playEffect({ kind: 'spring-rebound', x, y, intensity: 1.0, at: 0 });
    }

    /** 检查点：接地越过检查点时飘字（内部走公开的 playEffect） */
    public checkpoint(x: number, y: number): void {
        this.playEffect({ kind: 'checkpoint', x, y, intensity: 0.9, at: 0 });
    }

    /** 失败飘字 A1：掉沟 / 超时 / 拉太轻时在世界内飘一句反馈（内部走公开的 playEffect）。
     *  reason：失败原因；toCheckpoint：是否重生到检查点（false = 回出生点；too-weak 时忽略）。
     *  文案由 kind 固定，不接受任意字符串（与 EFFECT_TEXT 的设计一致）。 */
    public failFloat(reason: 'fell' | 'timeout' | 'too-weak', toCheckpoint: boolean, x: number, y: number): void {
        let kind: EffectKind;
        if (reason === 'fell') kind = toCheckpoint ? 'fail-fell-checkpoint' : 'fail-fell-start';
        else if (reason === 'timeout') kind = toCheckpoint ? 'fail-timeout-checkpoint' : 'fail-timeout-start';
        else kind = 'fail-weak';
        this.playEffect({ kind, x, y, intensity: 0.9, at: 0 });
    }

    /** 星星收集：够到隐藏星星时飘字（内部走公开的 playEffect） */
    public starCollected(x: number, y: number): void {
        this.playEffect({ kind: 'star-collect', x, y, intensity: 1.0, at: 0 });
    }

    private spawnText(e: EffectEvent): void {
        const root = this.fxRoot ?? this.node;
        const node = new Node(`fx-${e.kind}`);
        if (!node.getComponent(UITransform)) node.addComponent(UITransform); // 新增：守卫式添加
        node.setPosition(new Vec3(e.x, e.y, 0));
        const label = node.addComponent(Label);
        label.string = EFFECT_TEXT[e.kind] ?? '✦';
        label.fontSize = Math.round(28 + e.intensity * 28);
        label.color = new Color(255, 255, 255, 255);
        node.parent = root;
        // 飘起来后销毁（占位动画，正式粒子直接替换这里）
        tween(node)
            .by(0.45, { position: new Vec3(0, 50 + e.intensity * 40, 0) })
            .start();
        setTimeout(() => node.destroy(), 480);
    }
}
