// YLJ-FL-STAGE1-001 first-level stage-1 greybox: four zones, seven stages,
// one ring island. Frozen loop: outbound opening -> rescue at the end ->
// return escort, lamb rides on the back the whole return. Morning bell is
// a landmark placeholder only (bell/sluice causality OPEN). Hunter camp and
// cave are far scenery only. Water / crates / spring / geese are space
// placeholders, NO mechanism logic. Keyboard WASD + Space is a space-check
// stand-in, NOT the formal D1 touch control.
// Status: UNVERIFIED (E1/E2 only) until run in Creator 3.8.6 + Bullet (E3).
import { _decorator, Component, Node, Vec3, RigidBody, BoxCollider,
  CapsuleCollider, PhysicsSystem, ERigidBodyType, Label, Canvas, Camera,
  DirectionalLight, MeshRenderer, utils, Material, Color, input, Input,
  EventKeyboard, KeyCode, geometry, resources, Prefab, instantiate } from 'cc';
const { ccclass } = _decorator;

const MOVE_SPEED = 4.5;        // candidate, not frozen
const JUMP_VY = 5.6;           // candidate, not frozen
const SPRING_VY = 8.6;         // placeholder spring launch, not frozen
const MAX_FALL = -18;
const GROUND = 1, SHEEP = 2, PROP = 4;
const CAM_OFFSET = new Vec3(0, 16, 13); // oblique top-down follow
const CAP_R = 0.35, CAP_H = 0.6;
const GROUND_RAY = CAP_H / 2 + CAP_R + 0.18;
const SHEEP_MODEL_PATH = 'sheep/fluffy-sheep-runtime';
const SHEEP_MODEL_Y = -(CAP_H / 2 + CAP_R);
const LAMB_RESCUE_DIST = 3.0;

// Layout tables: identical copy in project/layout.json (test-verified).
// LAYOUT row: [name,zone,stage,kind,cx,cy,cz,sx,sy,sz,r,g,b,group,yawDeg]
const LAYOUT = [["IslandBase", "grassland", 1, "base", 0, -2.9, 0, 80, 1.0, 56, 150, 132, 96, 1, 0], ["CentralWater", "sluice-falls", 4, "water", 0, -1.8, 0, 30, 1.2, 16, 70, 150, 210, 1, 0], ["WaterChannel", "sluice-falls", 4, "water-channel", 17.5, -1.4, -6, 6, 0.8, 4.4, 80, 165, 220, 1, 0], ["Grassland", "grassland", 1, "platform", -26, -1.2, 14, 16, 2.4, 14, 110, 190, 95, 1, 0], ["GrasslandEast", "grassland", 1, "platform", -14, -1.0, 15, 8, 2.8, 12, 118, 196, 100, 1, 0], ["CrateField", "crate-field", 2, "platform", -2, -0.8, 15, 16, 3.2, 12, 170, 160, 105, 1, 0], ["CrateExit", "crate-field", 2, "platform", 10, -0.6, 14, 8, 3.6, 12, 178, 168, 110, 1, 0], ["SpringBase", "spring-bridge", 3, "platform", 18, -0.4, 12, 8, 4.0, 10, 150, 185, 140, 1, 0], ["SpringTerrace", "spring-bridge", 3, "platform", 26, 0.5, 6, 8, 5.8, 12, 140, 200, 150, 1, 0], ["SluiceShore", "sluice-falls", 4, "platform", 26, 0.3, -6, 10, 5.4, 12, 120, 175, 165, 1, 0], ["BellTerrace", "sluice-falls", 4, "platform", 20, 0.1, -14, 12, 5.0, 8, 135, 185, 160, 1, 0], ["GooseField", "goose-territory", 5, "platform", 4, -0.1, -16, 20, 4.6, 10, 125, 200, 110, 1, 0], ["RescueApproach", "rescue", 6, "platform", -12, -0.3, -16, 12, 4.2, 10, 160, 190, 130, 1, 0], ["RescuePlatform", "rescue", 6, "rescue-platform", -24, -0.5, -16, 12, 3.8, 10, 190, 205, 140, 1, 0], ["ReturnWestUpper", "return-west", 7, "platform", -28, -0.7, -6, 10, 3.4, 10, 145, 180, 125, 1, 0], ["ReturnWestMid", "return-west", 7, "platform", -28, -0.95, 3, 10, 2.9, 8, 135, 190, 120, 1, 0], ["StartMarker", "grassland", 1, "start-marker", -28, 0.0, 14, 3, 0.12, 3, 255, 220, 90, 1, 0], ["TreeTrunk0", "grassland", 1, "decor-tree", -32, 0.8, 9, 0.4, 1.6, 0.4, 120, 85, 55, 4, 0], ["TreeCanopy0", "grassland", 1, "decor-tree", -32, 2.2, 9, 1.8, 1.6, 1.8, 70, 160, 80, 4, 0], ["TreeTrunk1", "grassland", 1, "decor-tree", -20, 0.8, 19.5, 0.4, 1.6, 0.4, 120, 85, 55, 4, 0], ["TreeCanopy1", "grassland", 1, "decor-tree", -20, 2.2, 19.5, 1.8, 1.6, 1.8, 70, 160, 80, 4, 0], ["TreeTrunk2", "grassland", 1, "decor-tree", -31, 0.8, 19, 0.4, 1.6, 0.4, 120, 85, 55, 4, 0], ["TreeCanopy2", "grassland", 1, "decor-tree", -31, 2.2, 19, 1.8, 1.6, 1.8, 70, 160, 80, 4, 0], ["SignpostGrass", "grassland", 1, "signpost", -18, 0.95, 11.5, 0.25, 1.1, 0.25, 150, 110, 70, 4, 0], ["CrateNormal0", "crate-field", 2, "crate-normal", -7, 1.25, 11.3, 0.9, 0.9, 0.9, 205, 155, 85, 4, 0], ["CrateNormal1", "crate-field", 2, "crate-normal", -7, 1.25, 18.7, 0.9, 0.9, 0.9, 205, 155, 85, 4, 0], ["CrateNormal2", "crate-field", 2, "crate-normal", 0, 1.25, 11.3, 0.9, 0.9, 0.9, 205, 155, 85, 4, 0], ["CrateNormal3", "crate-field", 2, "crate-normal", 4, 1.25, 18.7, 0.9, 0.9, 0.9, 205, 155, 85, 4, 0], ["CrateNormalStack", "crate-field", 2, "crate-normal", -7, 2.15, 11.3, 0.9, 0.9, 0.9, 195, 145, 78, 4, 0], ["CrateHeavy0", "crate-field", 2, "crate-heavy", -2, 1.5, 18.5, 1.4, 1.4, 1.4, 130, 95, 60, 4, 0], ["CrateHeavy1", "crate-field", 2, "crate-heavy", 5, 1.5, 11.5, 1.4, 1.4, 1.4, 130, 95, 60, 4, 0], ["CrateMechanismCandidate", "crate-field", 2, "crate-mechanism", 2, 1.35, 11.2, 1.1, 1.1, 1.1, 235, 140, 60, 4, 0], ["PedalP0", "crate-field", 2, "pedal-p0", 2, 0.89, 18.2, 1.8, 0.18, 1.8, 240, 200, 70, 4, 0], ["SignpostCrate", "crate-field", 2, "signpost", -9, 1.4, 12, 0.25, 1.2, 0.25, 150, 110, 70, 4, 0], ["SpringPad", "spring-bridge", 3, "spring-pad", 20, 1.6, 12, 1.8, 0.3, 1.8, 255, 90, 90, 4, 0], ["SpringBridge", "spring-bridge", 3, "spring-bridge", 22, 2.65, 8.6, 6, 0.3, 1.4, 200, 170, 120, 4, 0], ["SignpostSpring", "spring-bridge", 3, "signpost", 15, 2.2, 9, 0.25, 1.2, 0.25, 150, 110, 70, 4, 0], ["SluiceGate", "sluice-falls", 4, "sluice-gate", 29.5, 4.2, -6, 0.5, 2.4, 5, 110, 130, 150, 4, 0], ["SluicePost0", "sluice-falls", 4, "sluice-post", 29.5, 4.4, -9, 0.7, 2.8, 0.7, 90, 105, 125, 4, 0], ["SluicePost1", "sluice-falls", 4, "sluice-post", 29.5, 4.4, -3, 0.7, 2.8, 0.7, 90, 105, 125, 4, 0], ["Waterfall", "sluice-falls", 4, "waterfall", 20.6, 0.9, -6, 0.4, 4.2, 4.4, 120, 200, 240, 4, 0], ["BellPillar0", "sluice-falls", 4, "bell-frame", 22.5, 4.1, -17, 0.5, 3.0, 0.5, 160, 120, 90, 4, 0], ["BellPillar1", "sluice-falls", 4, "bell-frame", 25.5, 4.1, -17, 0.5, 3.0, 0.5, 160, 120, 90, 4, 0], ["BellBeam", "sluice-falls", 4, "bell-frame", 24, 5.7, -17, 3.6, 0.4, 0.6, 140, 100, 70, 4, 0], ["MorningBell", "sluice-falls", 4, "morning-bell", 24, 4.8, -17, 1.2, 1.4, 1.2, 230, 190, 80, 4, 0], ["GooseRange", "goose-territory", 5, "goose-range", 4, 2.2, -16, 18, 0.12, 8, 240, 240, 200, 1, 0], ["Goose0", "goose-territory", 5, "goose", 8, 2.55, -19, 0.7, 0.7, 0.9, 250, 250, 248, 4, 0], ["GooseBeak0", "goose-territory", 5, "goose", 8.45, 2.75, -19, 0.25, 0.2, 0.3, 245, 150, 50, 4, 0], ["Goose1", "goose-territory", 5, "goose", 2, 2.55, -13, 0.7, 0.7, 0.9, 250, 250, 248, 4, 0], ["GooseBeak1", "goose-territory", 5, "goose", 2.45, 2.75, -13, 0.25, 0.2, 0.3, 245, 150, 50, 4, 0], ["Goose2", "goose-territory", 5, "goose", -2, 2.55, -19, 0.7, 0.7, 0.9, 250, 250, 248, 4, 0], ["GooseBeak2", "goose-territory", 5, "goose", -1.55, 2.75, -19, 0.25, 0.2, 0.3, 245, 150, 50, 4, 0], ["Goose3", "goose-territory", 5, "goose", 10, 2.55, -13.5, 0.7, 0.7, 0.9, 250, 250, 248, 4, 0], ["GooseBeak3", "goose-territory", 5, "goose", 10.45, 2.75, -13.5, 0.25, 0.2, 0.3, 245, 150, 50, 4, 0], ["Goose4", "goose-territory", 5, "goose", 6, 2.55, -19.5, 0.7, 0.7, 0.9, 250, 250, 248, 4, 0], ["GooseBeak4", "goose-territory", 5, "goose", 6.45, 2.75, -19.5, 0.25, 0.2, 0.3, 245, 150, 50, 4, 0], ["RescueGatePostA", "rescue", 6, "rescue-gate", -18, 2.4, -18.6, 1.2, 2.0, 1.2, 170, 150, 120, 4, 0], ["RescueGatePostB", "rescue", 6, "rescue-gate", -18, 2.4, -13.4, 1.2, 2.0, 1.2, 170, 150, 120, 4, 0], ["RescueWallSouth", "rescue", 6, "rescue-wall", -24, 2.4, -20.2, 12, 2.0, 1.2, 175, 160, 130, 4, 0], ["RescueWallNorth", "rescue", 6, "rescue-wall", -22, 2.4, -11.8, 8, 2.0, 1.2, 175, 160, 130, 4, 0], ["LambPlaceholder", "rescue", 6, "lamb", -26, 1.675, -16, 0.6, 0.55, 0.8, 255, 246, 230, 4, 0], ["LambHead", "rescue", 6, "lamb", -26, 1.925, -16.55, 0.35, 0.35, 0.35, 90, 75, 70, 4, 0], ["ReturnFunnelCrateA", "rescue", 6, "crate-normal", -29.3, 1.85, -13, 0.9, 0.9, 0.9, 205, 155, 85, 4, 0], ["ReturnFunnelCrateB", "rescue", 6, "crate-normal", -29.3, 1.85, -19, 0.9, 0.9, 0.9, 205, 155, 85, 4, 0], ["DeadTree0", "return-west", 7, "env-change-reserve", -31.5, 1.6, 2, 0.35, 2.2, 0.35, 110, 95, 85, 4, 0], ["DeadTree1", "return-west", 7, "env-change-reserve", -31.5, 2.1, -6, 0.35, 2.2, 0.35, 110, 95, 85, 4, 0], ["EnvChangeMarker", "return-west", 7, "env-change-reserve", -25, 0.5, 4, 3, 0.12, 3, 180, 160, 220, 1, 0], ["SignpostReturn", "return-west", 7, "signpost", -25, 1.6, -8, 0.25, 1.2, 0.25, 150, 110, 70, 4, 0], ["FarHunterTentA", "far", 7, "far-hunter-camp", 48, 1.3, -30, 4, 2.6, 4, 170, 120, 80, 4, 0], ["FarHunterTentB", "far", 7, "far-hunter-camp", 54, 1.1, -26, 3.4, 2.2, 3.4, 155, 110, 75, 4, 0], ["FarHunterFire", "far", 7, "far-hunter-camp", 51, 0.35, -33, 1, 0.7, 1, 255, 140, 60, 4, 0], ["FarCaveRock", "far", 7, "far-cave", -50, 3.0, -34, 10, 6, 7, 120, 118, 125, 4, 0], ["FarCaveMouth", "far", 7, "far-cave", -46.5, 1.8, -34, 1, 3.6, 3.4, 40, 38, 45, 4, 0], ["FarFloatIslandA", "far", 7, "far-floating-island", 44, 9.2, 14, 7, 1.6, 6, 130, 195, 120, 4, 0], ["FarFloatIslandB", "far", 7, "far-floating-island", -46, 11.2, 18, 6, 1.6, 5, 125, 190, 125, 4, 0], ["FarCloud0", "far", 7, "far-cloud", 30, 15.4, -34, 7, 1.2, 3.4, 248, 250, 255, 4, 0], ["FarCloud1", "far", 7, "far-cloud", -20, 17.4, -38, 7, 1.2, 3.4, 248, 250, 255, 4, 0], ["FarCloud2", "far", 7, "far-cloud", 0, 14.4, 34, 7, 1.2, 3.4, 248, 250, 255, 4, 0], ["FarCloud3", "far", 7, "far-cloud", -42, 16.4, -8, 7, 1.2, 3.4, 248, 250, 255, 4, 0], ["ReturnGate", "return-west", 7, "return-gate", -28, 1.25, 7, 10, 2.5, 0.6, 150, 90, 200, 4, 0], ["MarkerOut1", "route", 1, "route-marker", -25.0, 0.0, 14.0, 1.1, 0.12, 0.4, 255, 140, 40, 1, -0.0], ["MarkerOut2", "route", 1, "route-marker", -19.0, 0.2, 14.5, 1.1, 0.12, 0.4, 255, 140, 40, 1, -9.5], ["MarkerOut3", "route", 1, "route-marker", -13.0, 0.6, 15.0, 1.1, 0.12, 0.4, 255, 140, 40, 1, -0.0], ["MarkerOut4", "route", 1, "route-marker", -7.0, 0.8, 15.0, 1.1, 0.12, 0.4, 255, 140, 40, 1, -0.0], ["MarkerOut5", "route", 1, "route-marker", -1.0, 0.8, 15.0, 1.1, 0.12, 0.4, 255, 140, 40, 1, -0.0], ["MarkerOut6", "route", 1, "route-marker", 5.0, 1.0, 14.5, 1.1, 0.12, 0.4, 255, 140, 40, 1, 9.5], ["MarkerOut7", "route", 1, "route-marker", 11.0, 1.4, 13.0, 1.1, 0.12, 0.4, 255, 140, 40, 1, 18.4], ["MarkerOut8", "route", 1, "route-marker", 17.0, 1.675, 12.0, 1.1, 0.12, 0.4, 255, 140, 40, 1, -0.0], ["MarkerOut10", "route", 1, "route-marker", 26.0, 3.4, 5.0, 1.1, 0.12, 0.4, 255, 140, 40, 1, 90.0], ["MarkerOut11", "route", 1, "route-marker", 26.0, 3.2, -1.0, 1.1, 0.12, 0.4, 255, 140, 40, 1, 90.0], ["MarkerOut12", "route", 1, "route-marker", 25.5, 2.8, -7.5, 1.1, 0.12, 0.4, 255, 140, 40, 1, 98.1], ["MarkerOut13", "route", 1, "route-marker", 21.5, 2.6, -12.5, 1.1, 0.12, 0.4, 255, 140, 40, 1, 156.8], ["MarkerOut14", "route", 1, "route-marker", 15.0, 2.4, -15.0, 1.1, 0.12, 0.4, 255, 140, 40, 1, 161.6], ["MarkerOut15", "route", 1, "route-marker", 8.0, 2.2, -16.0, 1.1, 0.12, 0.4, 255, 140, 40, 1, -180.0], ["MarkerOut16", "route", 1, "route-marker", 0.0, 2.2, -16.0, 1.1, 0.12, 0.4, 255, 140, 40, 1, -180.0], ["MarkerOut17", "route", 1, "route-marker", -8.0, 2.0, -16.0, 1.1, 0.12, 0.4, 255, 140, 40, 1, -180.0], ["MarkerOut18", "route", 1, "route-marker", -15.5, 1.6, -16.0, 1.1, 0.12, 0.4, 255, 140, 40, 1, -180.0], ["MarkerOut19", "route", 1, "route-marker", -22.0, 1.4, -16.0, 1.1, 0.12, 0.4, 255, 140, 40, 1, -180.0], ["MarkerRet1", "route", 7, "route-marker", -26.5, 1.4, -14.0, 1.1, 0.12, 0.4, 60, 200, 230, 1, -126.9], ["MarkerRet2", "route", 7, "route-marker", -28.0, 1.2, -9.0, 1.1, 0.12, 0.4, 60, 200, 230, 1, -90.0], ["MarkerRet3", "route", 7, "route-marker", -28.0, 0.75, -2.0, 1.1, 0.12, 0.4, 60, 200, 230, 1, -90.0], ["MarkerRet4", "route", 7, "route-marker", -28.0, 0.25, 6.0, 1.1, 0.12, 0.4, 60, 200, 230, 1, -90.0], ["MarkerRet5", "route", 7, "route-marker", -28.0, 0.0, 12.0, 1.1, 0.12, 0.4, 60, 200, 230, 1, -90.0]];
// LAYOUT-END
// Route rows: [x, platformTopY, z, label]
const OUTBOUND = [[-28, 0, 14, "start-grassland"], [-22, 0, 14, "grassland"], [-16, 0.4, 15, "grassland-east"], [-10, 0.8, 15, "crate-field-entry"], [-4, 0.8, 15, "crate-field"], [2, 0.8, 15, "crate-field-east"], [8, 1.2, 14, "crate-exit"], [14, 1.6, 12, "spring-approach"], [20, 1.75, 12, "spring-pad"], [26, 3.4, 8, "spring-terrace-land"], [26, 3.4, 2, "spring-terrace"], [26, 3.0, -4, "sluice-shore"], [25, 2.6, -11, "bell-terrace"], [18, 2.6, -14, "bell-west"], [12, 2.2, -16, "goose-entry"], [4, 2.2, -16, "goose-field"], [-4, 2.2, -16, "goose-west"], [-12, 1.8, -16, "rescue-approach"], [-19, 1.4, -16, "rescue-channel"], [-25, 1.4, -16, "rescue-lamb"]];
// OUTBOUND-END
const RETURN = [[-25, 1.4, -16, "rescue-lamb"], [-28, 1.4, -12, "return-northwest"], [-28, 1.0, -6, "return-west-upper"], [-28, 0.5, 2, "return-west-mid"], [-28, 0, 10, "return-south"], [-28, 0, 14, "start-grassland"]];
// RETURN-END
// Zone rows: [id,label,stage,minX,maxX,minZ,maxZ] (first match wins)
const ZONES = [["rescue", "救援平台", 6, -30, -6, -21, -10], ["goose-territory", "大鹅领地", 5, -6, 14, -21, -10], ["sluice-falls", "水闸瀑布", 4, 14, 31, -18, 0], ["spring-bridge", "弹簧桥", 3, 14, 30, 0, 17], ["crate-field", "木箱区", 2, -10, 14, 8, 21], ["return-west", "返程西侧", 7, -33, -23, -11, 10], ["grassland", "起点草原", 1, -34, -10, 7, 21]];
// ZONES-END
const CHANNELS = [["rescue-gate", 4.0, "gate post inner faces"], ["return-corridor", 10, "return platform width"], ["spring-terrace-entry", 8, "terrace width"]];
// CHANNELS-END

@ccclass('Stage1Greybox')
export class Stage1Greybox extends Component {
  private runId = 'STAGE1-' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
    + '-' + Math.floor(Math.random() * 0xffff).toString(16).padStart(4, '0');
  private logs: string[] = [];
  private sheep!: Node; private sheepRb!: RigidBody; private visual!: Node;
  private boxPlaceholder: Node | null = null;
  private lambNode: Node | null = null;
  private returnGate: Node | null = null;
  private camTarget: Vec3 | null = null;
  private cam!: Node; private label!: Label;
  private keys = new Set<number>();
  private jumpQueued = false;
  private facing = 90;
  private rayOk: boolean | null = null;
  private zoneId = '';
  private rescued = false;
  private outboundDone = false;
  private returnDone = false;
  private springCooldown = 0;
  private tick = 0;
  private safePoint = new Vec3(-28, 1.2, 14);

  private log(tag: string, msg: string) {
    const line = `[${this.runId}] [${tag}] ${msg}`;
    this.logs.push(line); console.log(line);
  }

  onLoad() {
    this.log('STAGE1', 'greybox build start; keyboard WASD+Space is a space-check stand-in, NOT formal D1 touch');
    this.buildWorld();
    this.buildPlayer();
    this.buildHud();
    input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
    input.on(Input.EventType.KEY_UP, this.onKeyUp, this);
    this.log('STAGE1-STANDBY', 'world built, waiting for player input; follow ORANGE markers east (return gate closed until rescue); WASD/arrows move, Space jump, R reset, B export log');
  }
  onDestroy() {
    input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
    input.off(Input.EventType.KEY_UP, this.onKeyUp, this);
  }

  private onKeyDown(e: EventKeyboard) {
    if (e.keyCode === KeyCode.SPACE && !this.keys.has(KeyCode.SPACE)) this.jumpQueued = true;
    if (e.keyCode === KeyCode.KEY_B && !this.keys.has(KeyCode.KEY_B)) void this.exportLog();
    if (e.keyCode === KeyCode.KEY_R && !this.keys.has(KeyCode.KEY_R)) this.resetToSafe('manual-R');
    this.keys.add(e.keyCode);
  }
  private onKeyUp(e: EventKeyboard) { this.keys.delete(e.keyCode); }

  private mat(r: number, g: number, b: number): Material {
    const m = new Material(); m.initialize({ effectName: 'builtin-standard' });
    m.setProperty('mainColor', new Color(r, g, b, 255)); return m;
  }
  private boxMesh(sx: number, sy: number, sz: number): any {
    const u: any = utils as any; const fn = u?.MeshUtils?.createMesh ?? u?.createMesh;
    if (typeof fn !== 'function') { this.log('ENV', 'BLOCKED mesh API missing'); return null; }
    const x = sx / 2, y = sy / 2, z = sz / 2;
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
    const faces: [number[][], number[]][] = [
      [[[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]],[0,0,1]], [[[x,-y,-z],[-x,-y,-z],[-x,y,-z],[x,y,-z]],[0,0,-1]],
      [[[x,-y,z],[x,-y,-z],[x,y,-z],[x,y,z]],[1,0,0]], [[[-x,-y,-z],[-x,-y,z],[-x,y,z],[-x,y,-z]],[-1,0,0]],
      [[[-x,y,z],[x,y,z],[x,y,-z],[-x,y,-z]],[0,1,0]], [[[-x,-y,-z],[x,-y,-z],[x,-y,z],[-x,-y,z]],[0,-1,0]]];
    faces.forEach(([verts, n], f) => { verts.forEach(v => { pos.push(v[0],v[1],v[2]); nor.push(n[0],n[1],n[2]); });
      uv.push(0,0,1,0,1,1,0,1); const b = f * 4; idx.push(b,b+1,b+2,b,b+2,b+3); });
    return fn.call(u?.MeshUtils ?? u, { positions: pos, normals: nor, uvs: uv, indices: idx,
      minPos: {x:-x,y:-y,z:-z}, maxPos: {x,y,z} });
  }
  private setGM(col: any, group: number, mask: number) {
    try { col.setGroup(group); col.setMask(mask); } catch (e) { this.log('GM', `setGM threw ${e}`); }
  }

  private buildWorld() {
    const scene = this.node.parent;
    const sceneCam = scene?.getChildByName('Main Camera');
    if (sceneCam) this.cam = sceneCam;
    else { this.cam = new Node('Camera'); this.node.addChild(this.cam); this.cam.addComponent(Camera); }
    if (!scene?.getChildByName('Main Light')) {
      const light = new Node('Light'); light.setRotationFromEuler(-50, -30, 0);
      this.node.addChild(light); light.addComponent(DirectionalLight);
    }
    let built = 0;
    for (const row of LAYOUT as any[]) {
      const [name, , , kind, cx, cy, cz, sx, sy, sz, r, g, b, group, yaw] = row;
      const n = new Node(name); n.setPosition(cx, cy, cz);
      if (yaw) n.setRotationFromEuler(0, yaw, 0);
      this.node.addChild(n);
      const mr = n.addComponent(MeshRenderer);
      mr.mesh = this.boxMesh(sx, sy, sz); mr.setMaterial(this.mat(r, g, b), 0);
      // Flat markers / water / far scenery are visual only: a thin static
      // plate under the capsule causes step jitter and screen shake.
      const visualOnly = sy <= 0.12 || kind === 'water' || kind === 'water-channel'
        || String(kind).startsWith('far-');
      if (!visualOnly) {
        const col = n.addComponent(BoxCollider);
        col.size = new Vec3(sx, sy, sz);
        const rb = n.addComponent(RigidBody);
        rb.type = ERigidBodyType.STATIC; rb.useGravity = false;
        this.setGM(col, group, group === GROUND ? SHEEP | PROP : SHEEP | GROUND);
      }
      if (kind === 'lamb' && name === 'LambPlaceholder') this.lambNode = n;
      if (name === 'ReturnGate') this.returnGate = n;
      built++;
    }
    this.log('BUILD', `static boxes=${built} groups GROUND=1 SHEEP=2 PROP=4 channels=${JSON.stringify(CHANNELS)}`);
  }

  private buildPlayer() {
    this.sheep = new Node('Sheep');
    this.sheep.setPosition(-28, 1.2, 14);
    this.node.addChild(this.sheep);
    const cap = this.sheep.addComponent(CapsuleCollider);
    cap.radius = CAP_R; cap.cylinderHeight = CAP_H;
    this.sheepRb = this.sheep.addComponent(RigidBody);
    this.sheepRb.type = ERigidBodyType.DYNAMIC; this.sheepRb.mass = 5;
    this.sheepRb.angularFactor = new Vec3(0, 0, 0);
    this.setGM(cap, SHEEP, GROUND | PROP);
    this.visual = new Node('sheep-visual'); this.sheep.addChild(this.visual);
    // Box placeholder sheep, hidden only after the model loads.
    this.boxPlaceholder = new Node('box-placeholder'); this.visual.addChild(this.boxPlaceholder);
    const body = new Node('body'); body.setPosition(0, -0.1, 0); this.boxPlaceholder.addChild(body);
    const bmr = body.addComponent(MeshRenderer);
    bmr.mesh = this.boxMesh(0.72, 0.62, 0.95); bmr.setMaterial(this.mat(250, 244, 230), 0);
    const head = new Node('head'); head.setPosition(0, 0.18, -0.62); this.boxPlaceholder.addChild(head);
    const hmr = head.addComponent(MeshRenderer);
    hmr.mesh = this.boxMesh(0.42, 0.42, 0.42); hmr.setMaterial(this.mat(70, 60, 58), 0);
    try {
      resources.load(SHEEP_MODEL_PATH, Prefab, (err, prefab) => {
        if (err || !prefab) {
          this.log('MODEL', `MODEL-LOAD-FAILED path=${SHEEP_MODEL_PATH} error=${err} fallback=box-placeholder-visible`);
          return;
        }
        const inst = instantiate(prefab);
        inst.name = 'fluffy-sheep-runtime';
        inst.setPosition(0, SHEEP_MODEL_Y, 0);
        inst.setRotationFromEuler(0, 180, 0);
        inst.setScale(1, 1, 1);
        this.visual.addChild(inst);
        if (this.boxPlaceholder) this.boxPlaceholder.active = false;
        this.log('MODEL', 'MODEL-MOUNTED fluffy-sheep scale=1 y=-0.65 yaw=180 boxPlaceholderHidden=true');
      });
    } catch (e) {
      this.log('MODEL', `MODEL-LOAD-THREW error=${e} fallback=box-placeholder-visible`);
    }
  }

  private buildHud() {
    const canvas = new Node('Canvas'); this.node.addChild(canvas); canvas.addComponent(Canvas);
    const ln = new Node('StatusLabel'); canvas.addChild(ln); ln.setPosition(-380, 320, 0);
    this.label = ln.addComponent(Label); this.label.fontSize = 22;
    this.label.string = 'STANDBY: follow ORANGE markers east; WASD/Space, R reset, B export log';
  }

  private checkGrounded(): boolean {
    const ps: any = PhysicsSystem.instance;
    const p = this.sheep.worldPosition;
    if (ps && typeof ps.raycastClosest === 'function') {
      const ray = new geometry.Ray(p.x, p.y, p.z, 0, -1, 0);
      const hit = ps.raycastClosest(ray, GROUND | PROP, GROUND_RAY, false);
      if (this.rayOk === null) { this.rayOk = true; this.log('GROUND', 'mode=raycastClosest mask=GROUND|PROP'); }
      if (!hit) return false;
      const n = ps.raycastClosestResult?.hitNormal;
      return !n || n.y > 0.6;
    }
    if (this.rayOk === null) { this.rayOk = false; this.log('GROUND', 'BLOCKED raycastClosest unavailable; grounded=false'); }
    return false;
  }

  private inputDir(): Vec3 {
    const d = new Vec3();
    if (this.keys.has(KeyCode.KEY_A) || this.keys.has(KeyCode.ARROW_LEFT)) d.x -= 1;
    if (this.keys.has(KeyCode.KEY_D) || this.keys.has(KeyCode.ARROW_RIGHT)) d.x += 1;
    if (this.keys.has(KeyCode.KEY_W) || this.keys.has(KeyCode.ARROW_UP)) d.z -= 1;
    if (this.keys.has(KeyCode.KEY_S) || this.keys.has(KeyCode.ARROW_DOWN)) d.z += 1;
    if (d.lengthSqr() > 0) d.normalize();
    return d;
  }

  private updateZone(p: Vec3) {
    for (const z of ZONES as any[]) {
      if (p.x >= z[3] && p.x <= z[4] && p.z >= z[5] && p.z <= z[6]) {
        if (z[0] !== this.zoneId) {
          this.zoneId = z[0];
          this.log('STAGE1-ZONE', `enter zone=${z[0]} stage=${z[2]} pos=(${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)})`);
        }
        return;
      }
    }
  }

  private updateSafePoint(p: Vec3) {
    let best = 1e9;
    for (const route of [OUTBOUND, RETURN] as any[][]) {
      for (const w of route) {
        const d = Math.hypot(p.x - w[0], p.z - w[2]);
        if (d < best) { best = d; this.safePoint.set(w[0], w[1] + 1.2, w[2]); }
      }
    }
  }

  private stripPhysics(n: Node | null) {
    if (!n) return;
    // A static body reparented onto the sheep keeps colliding with the
    // capsule/ground and anchors it (2026-12-22 E3 stuck + camera shake).
    n.getComponent(BoxCollider)?.destroy();
    n.getComponent(RigidBody)?.destroy();
  }

  private resetToSafe(reason: string) {
    this.log('STAGE1-RESET', `${reason} reset to safe=(${this.safePoint.x},${this.safePoint.y},${this.safePoint.z})`);
    this.sheep.setWorldPosition(this.safePoint);
    this.sheepRb.setLinearVelocity(new Vec3(0, 0, 0));
    this.camTarget = null;
  }

  private tryRescue(p: Vec3) {
    if (this.rescued || !this.lambNode) return;
    const lp = this.lambNode.worldPosition;
    if (Math.hypot(p.x - lp.x, p.z - lp.z) <= LAMB_RESCUE_DIST) {
      this.rescued = true; this.outboundDone = true;
      // Visual only: lamb rides on the back for the whole return (frozen).
      // Strip its static collider/body BEFORE reparenting, else it anchors
      // the sheep in place (root cause of the 2026-12-22 stuck report).
      this.stripPhysics(this.lambNode);
      this.stripPhysics(this.node.getChildByName('LambHead'));
      this.lambNode.removeFromParent();
      this.visual.addChild(this.lambNode);
      this.lambNode.setPosition(0, 0.55, 0.15);
      this.lambNode.setScale(0.85, 0.85, 0.85);
      const head = this.node.getChildByName('LambHead');
      if (head) { head.removeFromParent(); this.visual.addChild(head); head.setPosition(0, 0.72, -0.35); }
      if (this.returnGate) { this.stripPhysics(this.returnGate); this.returnGate.active = false; }
      this.log('STAGE1-RESCUE', 'lamb on back (visual placeholder, physics stripped); return gate opened; OUTBOUND-COMPLETE, return escort begins');
    }
  }

  private async exportLog() {
    let text = this.logs.join('\n') + '\n';
    try {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      const hex = [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, '0')).join('');
      text += `[${this.runId}] [EXPORT-SHA256] ${hex}\n`;
    } catch (e) {
      text += `[${this.runId}] [EXPORT] sha256 unavailable in this runtime: ${e}\n`;
    }
    try {
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `stage1-greybox-log-${this.runId}.txt`;
      a.click();
      URL.revokeObjectURL(a.href);
      this.log('EXPORT', `log download started lines=${this.logs.length}`);
    } catch (e) {
      this.log('EXPORT', `download failed: ${e}; copy Console log manually`);
    }
  }

  update(dt: number) {
    if (!this.sheepRb) return;
    const p = this.sheep.worldPosition;
    if (p.y < -6) { this.resetToSafe(`fell y=${p.y.toFixed(1)}`); return; }
    const vel = new Vec3(); this.sheepRb.getLinearVelocity(vel);
    const grounded = this.checkGrounded() && vel.y <= 0.6;
    const dir = this.inputDir();
    let vy = Math.max(vel.y, MAX_FALL);
    this.springCooldown = Math.max(0, this.springCooldown - dt);
    // Placeholder spring: standing on the pad launches upward (space check).
    for (const row of LAYOUT as any[]) {
      if (row[3] !== 'spring-pad') continue;
      const top = row[5] + row[8] / 2;
      if (grounded && this.springCooldown <= 0 &&
          Math.abs(p.x - row[4]) <= row[7] / 2 && Math.abs(p.z - row[6]) <= row[9] / 2 &&
          Math.abs((p.y - 0.65) - top) < 0.6) {
        vy = SPRING_VY; this.springCooldown = 1.0;
        this.log('STAGE1-SPRING', `placeholder spring launch vy=${SPRING_VY} (not mechanism logic)`);
      }
    }
    if (this.jumpQueued && grounded) { vy = JUMP_VY; this.log('JUMP', `vy=${vy} grounded=true`); }
    this.jumpQueued = false;
    this.sheepRb.setLinearVelocity(new Vec3(dir.x * MOVE_SPEED, vy, dir.z * MOVE_SPEED));
    if (dir.lengthSqr() > 0) {
      const target = Math.atan2(-dir.x, -dir.z) * 180 / Math.PI;
      const diff = ((target - this.facing + 540) % 360) - 180;
      this.facing += diff * Math.min(1, dt * 12);
    }
    this.visual.setRotationFromEuler(0, this.facing, 0);
    if (grounded) this.updateSafePoint(p);
    this.updateZone(p);
    this.tryRescue(p);
    if (this.rescued && !this.returnDone &&
        Math.hypot(p.x - (-28), p.z - 14) <= 3) {
      this.returnDone = true;
      this.log('STAGE1-RETURN-COMPLETE', 'back at start grassland with lamb on back; press B to export log');
    }
    const k = 1 - Math.exp(-dt * 5);
    if (!this.camTarget) this.camTarget = new Vec3(p.x, p.y + 0.5, p.z);
    this.camTarget.set(this.camTarget.x + (p.x - this.camTarget.x) * k,
      this.camTarget.y + (p.y + 0.5 - this.camTarget.y) * k,
      this.camTarget.z + (p.z - this.camTarget.z) * k);
    const desired = new Vec3(this.camTarget.x + CAM_OFFSET.x,
      this.camTarget.y - 0.5 + CAM_OFFSET.y, this.camTarget.z + CAM_OFFSET.z);
    const cur = this.cam.worldPosition;
    this.cam.setWorldPosition(cur.x + (desired.x - cur.x) * k,
      cur.y + (desired.y - cur.y) * k, cur.z + (desired.z - cur.z) * k);
    this.cam.lookAt(this.camTarget);
    if (++this.tick % 240 === 0)
      this.log('TICK', `pos=(${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}) grounded=${grounded} zone=${this.zoneId} rescued=${this.rescued}`);
    this.label.string = `zone=${this.zoneId || '-'} rescued=${this.rescued} ${this.rescued ? 'follow BLUE markers back south' : 'follow ORANGE markers east'} WASD/Space R=reset B=log`;
  }
}
