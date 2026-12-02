import {intersect} from './clip-edge.js';
import {sub,length} from './vector.js';

// 切线上两个交点若与某一端点重合（平面恰好经过顶点），属于退化段：
// 真实相切于顶点/棱时不应产生截口，只有真正跨平面的边才贡献截口。
function genuine(a,b) {
  return length(sub(a,b)) > 1e-9;
}

export function clipFace(triangle,plane) {
  const polygon = [], cut = [];
  const distances = triangle.map(v => plane.distance(v));
  for (let i=0;i<3;i++) {
    const j = (i+1)%3;
    const a = triangle[i], b = triangle[j];
    if (distances[i] >= 0) polygon.push(a);
    // 只有严格跨到负侧的边才产生截口；两端都在平面上（相切于棱/端面）不跨平面，
    // 其交点只会退化为端点，绝不能当作新截口。
    if (Math.min(distances[i],distances[j]) < 0 &&
        Math.max(distances[i],distances[j]) > 0) {
      const p = intersect(a,b,distances[i],distances[j]);
      polygon.push(p);
      cut.push(p);
    }
  }
  return {polygon, cut:cut.length===2 && genuine(cut[0],cut[1]) ? cut : null};
}
