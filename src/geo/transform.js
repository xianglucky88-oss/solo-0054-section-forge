export function shiftMesh(mesh, offset) {
  return {vertices:mesh.vertices.map(vertex => vertex.map((v,i) => v + offset[i])),faces:mesh.faces};
}

export function instanceOffset(part, separation) {
  return part.separate.map(v => v*separation);
}
