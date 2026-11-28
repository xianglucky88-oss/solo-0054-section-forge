import {clipFace} from './clip-face.js';
import {clipEdge} from './clip-edge.js';
import {cutLoops} from './cut-loops.js';
import {normal} from './face-normal.js';
import {featureEdges} from './features.js';
import {dot} from './vector.js';

export function cutPart(mesh, plane, view) {
  const faces = [], cuts = [];
  for (const face of mesh.faces) {
    const vertices = face.map(i=>mesh.vertices[i]);
    const {polygon,cut} = plane ? clipFace(vertices,plane) : {polygon:vertices};
    if (polygon.length >= 3) faces.push({polygon,normal:normal(vertices)});
    if (cut) cuts.push(cut);
  }
  const edges = [];
  for (const e of featureEdges(mesh)) {
    const directions = e.normals.map(n=>dot(view,n));
    if (!e.sharp && !(Math.min(...directions)<-1e-8 && Math.max(...directions)>1e-8)) continue;
    const visible = plane ? clipEdge(...e.vertices,plane) : e.vertices;
    if (visible) edges.push(visible);
  }
  return {faces, edges, cuts, ...cutLoops(cuts)};
}
