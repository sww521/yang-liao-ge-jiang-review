declare module 'cc' {
  export const _decorator: any;
  export class Component { node: any; }
  export class Node { constructor(name?: string); name: string; children: any[]; setPosition(...a:any[]):void; setRotationFromEuler(...a:any[]):void; setScale(...a:any[]):void; addChild(n:any):void; getComponent(t:any):any; getComponentsInChildren(t:any):any[]; getComponentInChildren(t:any):any; addComponent(t:any):any; }
  export const resources: any; export class Prefab {}
  export function instantiate(p:any): any;
  export class AnimationClip { static WrapMode: any; wrapMode: any; }
  export class SkeletalAnimation {} export class Animation {}
  export class MeshRenderer { static ShadowReceivingMode: any; static ShadowCastingMode: any; }
  export class SkinnedMeshRenderer {} export class Material { initialize(o:any):void; setProperty(k:string,v:any):void; }
  export class Color { constructor(...a:any[]); }
  export const primitives: any; export const utils: any;
  export const input: any; export const Input: any; export class EventKeyboard { keyCode: number; }
  export const KeyCode: any;
}
