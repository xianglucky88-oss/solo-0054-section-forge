import {cross,dot,length,sub,unit} from './vector.js';

// 平面多边形的真实面积（平方毫米）：用 3D 叉积求和，与相机、投影方向无关。
function vectorArea(loop) {
  const root = loop[0];
  const acc = [0,0,0];
  for (let i=1;i+1<loop.length;i++) {
    const tri = cross(sub(loop[i],root),sub(loop[i+1],root));
    for (let k=0;k<3;k++) acc[k] += tri[k];
  }
  return length(acc)/2;
}

// 在剖平面自身的二维坐标里做点在环内判定，用于识别内孔（外环减孔）。
function basis(normal) {
  const reference = Math.abs(normal[2]) > .999 ? [1,0,0] : [0,0,1];
  const u = unit(cross(normal,reference));
  const v = cross(normal,u);
  return {u,v};
}

function pointInLoop2D(loop,point,u,v) {
  const xy = p => [dot(p,u),dot(p,v)];
  const [x,y] = xy(point);
  let hit = false;
  for (let i=0;i<loop.length;i++) {
    const [a,b] = xy(loop[i]);
    const [c,d] = xy(loop[(i+1)%loop.length]);
    if ((b>y)!==(d>y) && x < a+(c-a)*(y-b)/(d-b)) hit = !hit;
  }
  return hit;
}

// 任意剖平面的净面积：外环计入、被奇数层外环套住的孔环扣除。
// 全部使用平面内真实毫米尺度，正视/轴测切换不改变同一件的读数。
export function sectionAreaPlanar(loops, plane) {
  if (!loops.length) return 0;
  const {u,v} = basis(plane.normal);
  const areas = loops.map(vectorArea);
  let total = 0;
  for (let i=0;i<loops.length;i++) {
    const depth = loops.reduce((n,other,k) =>
      k!==i && pointInLoop2D(other,loops[i][0],u,v) ? n+1 : n,0);
    total += (depth%2 ? -1 : 1)*areas[i];
  }
  return total;
}

function signedArea(loop) {
  let total = 0;
  for (let i=0;i<loop.length;i++) {
    const [x,y] = loop[i];
    const [u,w] = loop[(i+1)%loop.length];
    total += x*w-y*u;
  }
  return total/2;
}

function inside(loop,[x,y]) {
  let hit = false;
  for (let i=0;i<loop.length;i++) {
    const [a,b] = loop[i], [c,d] = loop[(i+1)%loop.length];
    if ((b>y)!==(d>y) && x < a+(c-a)*(y-b)/(d-b)) hit = !hit;
  }
  return hit;
}

// 旧轴向入口：保持投影算法与历史读数，工作流核对仍走这里。
export function sectionArea(loops,axis) {
  const flats = loops.map(loop=> loop.map(p=>p.filter((_,i)=>i!==axis)));
  let total = 0;
  for (const loop of flats) {
    const containers = flats.filter(other=>other!==loop && inside(other,loop[0])).length;
    total += (containers % 2 ? -1 : 1)*Math.abs(signedArea(loop));
  }
  return total;
}
