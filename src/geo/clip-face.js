import {intersect} from './clip-edge.js';

export function clipFace(triangle,plane) {
  const polygon = [], cut = [];
  const distances = triangle.map(v => plane.distance(v));
  for (let i=0;i<3;i++) {
    const j = (i+1)%3;
    const a = triangle[i], b = triangle[j];
    if (distances[i] >= 0) polygon.push(a);
    if ((distances[i] >= 0) !== (distances[j] >= 0)) {
      const p = intersect(a,b,distances[i],distances[j]);
      polygon.push(p);
      cut.push(p);
    }
  }
  return {polygon, cut:cut.length===2 ? cut : null};
}
