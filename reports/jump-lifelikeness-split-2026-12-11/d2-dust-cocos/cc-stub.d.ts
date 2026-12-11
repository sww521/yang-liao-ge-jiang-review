// cc-stub.d.ts —— DustParticles.ts 静态检查用的手写桩声明（D2，2026-12-11）
//
// 不是 Creator 官方 creator.d.ts；只覆盖 DustParticles.ts 用到的 API 形状，
// 按 Creator 3.8 常规写法与测试工程已有代码手写。tsc 通过只证明 TS 逻辑写得通，
// 不证明这些 API 名在 Creator 3.8.6 里存在——API 假设见 DustParticles.ts 末尾
// A1–A11，全部“待 T0 验证”，须在 Windows Creator 里逐项核对。
// 用法（测试工程自带 TypeScript 5.6.3，只运行二进制，不改测试工程）：
//   tsc --noEmit --strict --target ES2020 --module CommonJS --moduleResolution node \
//       --experimentalDecorators --lib ES2020,DOM --skipLibCheck \
//       cc-stub.d.ts DustParticles.ts

declare module 'cc' {
    export const _decorator: {
        ccclass(name: string): ClassDecorator;
        property(options?: Record<string, unknown>): PropertyDecorator;
    };

    export class Vec3 {
        constructor(x?: number, y?: number, z?: number);
        x: number;
        y: number;
        z: number;
    }

    export class Color {
        constructor(r?: number, g?: number, b?: number, a?: number);
        r: number;
        g: number;
        b: number;
        a: number;
    }

    export class Node {
        setPosition(v: Vec3): void;
    }

    export class Component {
        node: Node;
        onLoad(): void;
    }

    export class Texture2D {}

    export enum CurveRangeMode {
        CONSTANT = 0,
        TWO_CONSTANTS = 1,
        CURVE = 2,
        TWO_CURVES = 3,
    }

    export class CurveRange {
        mode: CurveRangeMode;
        constant: number;
        constantMin: number;
        constantMax: number;
    }

    export class Gradient {
        colorKeys: Array<{ time: number; color: Color }>;
        alphaKeys: Array<{ time: number; alpha: number }>;
    }

    export class ShapeModule {
        shapeType: number;
        radius: number;
        radiusThickness: number;
        arc: number;
        emitFrom: number;
        alignToDirection: boolean;
        randomDirection: boolean;
        randomPosition: boolean;
        radiusSpeed: number;
    }

    export class ForceOvertimeModule {
        x: CurveRange;
        y: CurveRange;
        z: CurveRange;
    }

    export class LimitVelocityOvertimeModule {
        limitX: CurveRange;
        limitY: CurveRange;
        limitZ: CurveRange;
        dampen: number;
    }

    export class ColorOvertimeModule {
        color: Gradient;
    }

    export class ParticleSystemRenderer {
        renderMode: number;
        mainTexture: Texture2D | null;
        mainMaterial: unknown;
    }

    export class ParticleSystem extends Component {
        static SimulationSpace: { LOCAL: number; WORLD: number };
        static ShapeType: { SPHERE: number; BOX: number; CONE: number; CIRCLE: number; RECTANGLE: number };
        static EmitFrom: { BASE: number; VOLUME: number; EDGE: number };
        static RenderMode: {
            BILLBOARD: number;
            STRETCHED_BILLBOARD: number;
            HORIZONTAL_BILLBOARD: number;
            VERTICAL_BILLBOARD: number;
            MESH: number;
        };
        duration: number;
        loop: boolean;
        prewarm: boolean;
        simulationSpace: number;
        simulationSpeed: number;
        useGPU: boolean;
        capacity: number;
        rateOverTime: number;
        rateOverDistance: number;
        startLifetime: CurveRange;
        startSpeed: CurveRange;
        startSize: CurveRange;
        gravityModifier: number;
        shapeModule: ShapeModule;
        forceOvertimeModule: ForceOvertimeModule;
        limitVelocityOvertimeModule: LimitVelocityOvertimeModule;
        colorOvertimeModule: ColorOvertimeModule;
        renderer: ParticleSystemRenderer;
        play(): void;
        stop(): void;
        pause(): void;
        clear(): void;
        emit(count: number): void;
    }
}
