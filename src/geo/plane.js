export const axes = Object.freeze({x:0,y:1,z:2});

export function createPlane(axis, offset, reversed) {
  if (!Object.hasOwn(axes,axis) || !Number.isFinite(offset)) throw new RangeError('剖切基准无效');
  const index = axes[axis];
  const side = reversed ? -1 : 1;
  const effective = offset+side*1e-6;
  return {index,offset,side, distance(vertex) {return (effective-vertex[index])*side;}};
}
