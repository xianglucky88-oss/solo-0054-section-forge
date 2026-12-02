export function shiftMesh(mesh, offset) {
  const shifted = {vertices:mesh.vertices.map(vertex => vertex.map((v,i) => v + offset[i])),faces:mesh.faces};
  // 圆件描述随实例分解偏移一起平移，保证解析圆件与当前装配成图同位。
  if (mesh.round) {
    shifted.round = {
      ...mesh.round,
      cx: mesh.round.cx + offset[0],
      cy: mesh.round.cy + offset[1],
      z0: mesh.round.z0 + offset[2],
      z1: mesh.round.z1 + offset[2],
    };
  }
  return shifted;
}

export function instanceOffset(part, separation) {
  return part.separate.map(v => v*separation);
}
