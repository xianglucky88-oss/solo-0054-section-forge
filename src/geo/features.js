import {normal} from './face-normal.js';
import {dot} from './vector.js';

export function featureEdges(mesh) {
  const table = new Map();
  for (const face of mesh.faces) {
    const n = normal(face.map(i=>mesh.vertices[i]));
    for (let i=0;i<3;i++) {
      const a=face[i], b=face[(i+1)%3];
      const key = `${Math.min(a,b)}:${Math.max(a,b)}`;
      if (!table.has(key)) table.set(key,{indices:[a,b], normals:[]});
      table.get(key).normals.push(n);
    }
  }
  return [...table.values()].map(edge => ({vertices:edge.indices.map(i=>mesh.vertices[i]),normals:edge.normals,
    sharp:edge.normals.length!==2 || dot(...edge.normals)<Math.cos(Math.PI/6)}));
}
