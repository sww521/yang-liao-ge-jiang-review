// R3.3 pure group/mask readback evaluation. No cc import: runtime and
// E2 share this exact module. Inputs are REAL runtime getGroup/getMask
// readback values passed in by the caller; this module never invents
// them. Missing/non-finite readback is fail-closed (ok=false), and
// fail-closed only affects the verdict, never disables collision.
export interface GroupMask { group: number; mask: number }
export const EXPECTED_SHEEP_GROUP_MASK: GroupMask = { group: 2, mask: 5 };
export const EXPECTED_CUBE_GROUP_MASK: GroupMask = { group: 4, mask: 7 };
export interface GroupMaskVerdict {
  ok: boolean; sheepOk: boolean; cubeOk: boolean;
  sheepMaskIncludesCube: boolean; cubeMaskIncludesSheep: boolean;
  mutual: boolean; failures: string[];
}
const valid = (v: GroupMask | null | undefined): v is GroupMask =>
  !!v && Number.isFinite(v.group) && Number.isFinite(v.mask);
export function evaluateGroupMask(
    sheep: GroupMask | null | undefined,
    cube: GroupMask | null | undefined): GroupMaskVerdict {
  const failures: string[] = [];
  if (!valid(sheep)) failures.push('SHEEP-READBACK-INVALID');
  if (!valid(cube)) failures.push('CUBE-READBACK-INVALID');
  const sheepOk = valid(sheep)
    && sheep.group === EXPECTED_SHEEP_GROUP_MASK.group
    && sheep.mask === EXPECTED_SHEEP_GROUP_MASK.mask;
  const cubeOk = valid(cube)
    && cube.group === EXPECTED_CUBE_GROUP_MASK.group
    && cube.mask === EXPECTED_CUBE_GROUP_MASK.mask;
  if (valid(sheep) && !sheepOk) failures.push('SHEEP-GROUP-MASK-MISMATCH');
  if (valid(cube) && !cubeOk) failures.push('CUBE-GROUP-MASK-MISMATCH');
  const sheepMaskIncludesCube = valid(sheep) && valid(cube)
    && (sheep.mask & cube.group) !== 0;
  const cubeMaskIncludesSheep = valid(sheep) && valid(cube)
    && (cube.mask & sheep.group) !== 0;
  if (valid(sheep) && valid(cube) && !sheepMaskIncludesCube) failures.push('SHEEP-MASK-MISSES-CUBE');
  if (valid(sheep) && valid(cube) && !cubeMaskIncludesSheep) failures.push('CUBE-MASK-MISSES-SHEEP');
  const mutual = sheepMaskIncludesCube && cubeMaskIncludesSheep;
  return { ok: sheepOk && cubeOk && mutual, sheepOk, cubeOk,
    sheepMaskIncludesCube, cubeMaskIncludesSheep, mutual, failures };
}
