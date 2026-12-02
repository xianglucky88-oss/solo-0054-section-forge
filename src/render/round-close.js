import {shade,hatch} from './appearance.js';

// 圆件近看模式：
// 内置圆管 / 圆环 / 实心轴都是绕 Z 轴的理想回转体，round 描述保留原始
// cx,cy、端面 z0/z1、外径 outer、孔径 inner（实心为 0）。这里不做多边形逼近：
// 每个画布像素以其中心构造正交视线，与理想圆件（含剖平面裁切）求交，
// 直接把最靠前的命中面写入同一个深度/标识缓冲，因此成图与拾取天然同一张图。

const EVENT_EPS = 1e-6;
const KEEP_EPS = 1e-7;

// 解 A t^2 + 2B t + C <= 0，返回闭区间 [lo,hi]；恒不成立返回 null。
function nonPositiveInterval(A,B,C) {
  if (Math.abs(A) < 1e-12) return C <= 1e-9 ? [-Infinity,Infinity] : null;
  const disc = B*B - A*C;
  if (disc < -1e-9) return null;
  const d = Math.sqrt(Math.max(0,disc));
  const t1 = (-B-d)/A, t2 = (-B+d)/A;
  return [Math.min(t1,t2),Math.max(t1,t2)];
}

// 求视线 P(t)=origin+t*dir 与单个圆件实体的最靠前命中。
// 返回 {t,P,surface,normal}；surface 为 wall / end / cut。
export function roundHit(cam, r, plane, sx, sy) {
  const {origin:O,dir:F} = cam.ray(sx,sy);
  const X0 = O[0]-r.cx, Y0 = O[1]-r.cy;
  const Fz = F[2];
  const A = F[0]*F[0]+F[1]*F[1];
  const B = X0*F[0]+Y0*F[1];
  const C = X0*X0+Y0*Y0;
  const R = r.outer, Ri = r.inner || 0;

  let lo = -Infinity, hi = Infinity;
  let tPlane = null;

  // 两端面之间的 Z 向板段。
  if (Math.abs(Fz) > 1e-12) {
    const tA = (r.z0-O[2])/Fz, tB = (r.z1-O[2])/Fz;
    lo = Math.max(lo,Math.min(tA,tB));
    hi = Math.min(hi,Math.max(tA,tB));
  } else if (O[2] < r.z0-1e-9 || O[2] > r.z1+1e-9) {
    return null; // 视线平行于端面且落在板段之外
  }

  // 剖平面保留侧：plane.distance(P(t)) = d0 + d1*t >= 0。
  if (plane) {
    const d0 = plane.distance(O);
    const d1 = -plane.side*F[plane.index];
    if (Math.abs(d1) < 1e-12) {
      if (d0 < -1e-9) return null;
    } else {
      tPlane = -d0/d1;
      if (d1 > 0) lo = Math.max(lo,tPlane);
      else hi = Math.min(hi,tPlane);
    }
  }

  if (lo > hi+1e-9) return null;

  // 外圆柱：rho(t)^2 <= R^2。
  const outer = nonPositiveInterval(A,B,C-R*R);
  if (!outer) return null;
  lo = Math.max(lo,outer[0]);
  hi = Math.min(hi,outer[1]);
  if (lo > hi+1e-9) return null;

  // 内孔：rho(t)^2 < Ri^2 的区间从实体区间中挖去（实心轴 Ri=0 无孔）。
  let intervals = [[lo,hi]];
  if (Ri > 0) {
    const bore = nonPositiveInterval(A,B,C-Ri*Ri);
    if (bore) {
      const [b0,b1] = bore;
      const carved = [];
      for (const [a,b] of intervals) {
        if (b1 <= a+1e-10 || b0 >= b-1e-10) carved.push([a,b]);
        else {
          if (b0 > a+1e-10) carved.push([a,Math.min(b,b0)]);
          if (b1 < b-1e-10) carved.push([Math.max(a,b1),b]);
        }
      }
      intervals = carved.filter(([a,b]) => b > a+1e-10);
    }
  }
  if (!intervals.length) return null;

  // 深度约定与帧缓冲一致：t 越大越靠前（buffer.write 保留最大深度）。
  intervals.sort((p,q) => q[1]-p[1]);
  const t = intervals[0][1];
  const P = [O[0]+F[0]*t,O[1]+F[1]*t,O[2]+F[2]*t];
  const rho = Math.hypot(P[0]-r.cx,P[1]-r.cy);

  let surface, normal = null;
  if (plane && tPlane !== null && Math.abs(t-tPlane) <= EVENT_EPS) {
    surface = 'cut';
  } else if (Math.abs(P[2]-r.z1) <= EVENT_EPS) {
    surface = 'end'; normal = [0,0,1];
  } else if (Math.abs(P[2]-r.z0) <= EVENT_EPS) {
    surface = 'end'; normal = [0,0,-1];
  } else if (Math.abs(rho-R) <= EVENT_EPS) {
    surface = 'wall';
    normal = [(P[0]-r.cx)/R,(P[1]-r.cy)/R,0];
  } else if (Ri > 0 && Math.abs(rho-Ri) <= EVENT_EPS) {
    surface = 'wall';
    normal = [-(P[0]-r.cx)/Ri,-(P[1]-r.cy)/Ri,0];
  } else if (plane && Math.abs(plane.distance(P)) <= 1e-4) {
    surface = 'cut';
  } else if (rho >= R-1e-4) {
    surface = 'wall';
    normal = [(P[0]-r.cx)/R,(P[1]-r.cy)/R,0];
  } else if (Ri > 0 && rho <= Ri+1e-4) {
    surface = 'wall';
    normal = [-(P[0]-r.cx)/Ri,-(P[1]-r.cy)/Ri,0];
  } else {
    surface = 'end';
    normal = [0,0,P[2] >= (r.z0+r.z1)/2 ? 1 : -1];
  }
  return {t,P,surface,normal,rho};
}

// 把单个圆件的解析成图写入帧缓冲（只写像素中心命中的最前表面）。
export function rasterizeRoundFill(frame, cam, r, id, color, plane, focused) {
  const R = r.outer;
  // 投影椭圆的轴对齐包围半宽：径向圆在屏幕两轴上的最大伸幅。
  const hx = cam.scale*R*Math.hypot(cam.right[0],cam.right[1]);
  const hy = cam.scale*R*Math.hypot(cam.up[0],cam.up[1]);
  const p0 = cam.project([r.cx,r.cy,r.z0]);
  const p1 = cam.project([r.cx,r.cy,r.z1]);
  const x0 = Math.max(0,Math.floor(Math.min(p0[0],p1[0])-hx-1));
  const x1 = Math.min(frame.width-1,Math.ceil(Math.max(p0[0],p1[0])+hx+1));
  const y0 = Math.max(0,Math.floor(Math.min(p0[1],p1[1])-hy-1));
  const y1 = Math.min(frame.height-1,Math.ceil(Math.max(p0[1],p1[1])+hy+1));
  const cutColor = hatch(color,focused);
  for (let py=y0; py<=y1; py++) {
    const sy = py+0.5;
    for (let px=x0; px<=x1; px++) {
      const hit = roundHit(cam,r,plane,px+0.5,sy);
      if (!hit) continue;
      const rgb = hit.surface === 'cut'
        ? cutColor(px,py)
        : shade(color,hit.normal,focused);
      frame.write(px,py,hit.t,id,rgb);
    }
  }
}

// ---- 精确棱线曲线（交给既有 traceLine 按像素落色，只改颜色不改标识） ----

function circleSamples(r,radius,z,count) {
  const pts = [];
  for (let i=0;i<count;i++) {
    const a = i*2*Math.PI/count;
    pts.push([r.cx+radius*Math.cos(a),r.cy+radius*Math.sin(a),z]);
  }
  return pts;
}

function circleCount(cam,radius) {
  // 让相邻采样的屏幕弧长不超过约 0.75 像素，折线相对理想曲线的弦偏差远小于半像素。
  const major = cam.scale*radius;
  return Math.max(72,Math.min(4096,Math.ceil(2*Math.PI*major/0.75)));
}

// 把一条三维采样曲线按剖平面保留侧裁切，并转成投影线段对。
function addClippedCurve(out, cam, plane, points, kind, closed) {
  const total = closed ? points.length : points.length-1;
  for (let i=0;i<total;i++) {
    const a = points[i];
    const b = points[(i+1)%points.length];
    const da = plane ? plane.distance(a) : 1;
    const db = plane ? plane.distance(b) : 1;
    const ka = !plane || da >= -KEEP_EPS;
    const kb = !plane || db >= -KEEP_EPS;
    if (ka && kb) {
      out[kind].push([cam.project(a),cam.project(b)]);
    } else if (ka !== kb && plane) {
      const t = da/(da-db);
      const c = [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
      if (ka) out[kind].push([cam.project(a),cam.project(c)]);
      else out[kind].push([cam.project(c),cam.project(b)]);
    }
  }
}

function planeCutCoord(plane) {
  // 与 geo/plane.js 的 effective = offset + side*1e-6 保持同一零面位置。
  return plane.offset + plane.side*1e-6;
}

// 生成圆件在当前（可能被剖的）装配状态下应有的真折角线：
// 端面与侧壁的整圆棱（按剖位裁切），以及截口与外/内圆柱、端面的交线。
export function roundRimSegments(cam, r, plane) {
  const out = {edge:[],cut:[]};
  const R = r.outer, Ri = r.inner || 0;

  // 1) 原端面圆棱：z0/z1 处的外径圆与孔径圆，剖平面裁掉落在去除侧的弧段。
  for (const z of [r.z0,r.z1]) {
    addClippedCurve(out,cam,plane,circleSamples(r,R,z,circleCount(cam,R)),'edge',true);
    if (Ri > 0) addClippedCurve(out,cam,plane,circleSamples(r,Ri,z,circleCount(cam,Ri)),'edge',true);
  }

  if (!plane) return out;
  const axis = plane.index;
  const c = planeCutCoord(plane);

  if (axis === 2) {
    // Z 向剖面与圆件轴垂直：截口是 z=c 处的理想圆/圆环（仅当剖面穿过端面板段）。
    if (c >= r.z0-1e-4 && c <= r.z1+1e-4) {
      addClippedCurve(out,cam,null,circleSamples(r,R,c,circleCount(cam,R)),'cut',true);
      if (Ri > 0) addClippedCurve(out,cam,null,circleSamples(r,Ri,c,circleCount(cam,Ri)),'cut',true);
    }
    return out;
  }

  // X/Y 向剖面与圆件轴平行：截口边界由圆柱母线（直线）与端面截线段组成。
  const normalAxis = axis;                 // 剖面法向轴 0=x / 1=y
  const uAxis = axis === 0 ? 1 : 0;       // 剖面内的水平轴
  const ca = normalAxis === 0 ? r.cx : r.cy;
  const cu = uAxis === 0 ? r.cx : r.cy;
  const d = c-ca;
  // 剖面在水平截面上必须切到外圆柱，否则该圆件不产生截口（与网格剖切一致）。
  if (Math.abs(d) > R+1e-9) return out;
  const point = (aCoord,u,z) => {
    const p = [0,0,z];
    p[normalAxis] = aCoord;
    p[uAxis] = u;
    return p;
  };
  const halfWidth = radius => Math.sqrt(Math.max(0,radius*radius-d*d));

  const addSegment = (p0,p1) => out.cut.push([cam.project(p0),cam.project(p1)]);
  // 外圆柱两条母线。
  const sR = halfWidth(R);
  addSegment(point(c,cu-sR,r.z0),point(c,cu-sR,r.z1));
  addSegment(point(c,cu+sR,r.z0),point(c,cu+sR,r.z1));
  // 内孔圆柱两条母线（剖面切到内孔时）。
  let sRi = 0;
  if (Ri > 0 && Math.abs(d) <= Ri+1e-9) {
    sRi = halfWidth(Ri);
    addSegment(point(c,cu-sRi,r.z0),point(c,cu-sRi,r.z1));
    addSegment(point(c,cu+sRi,r.z0),point(c,cu+sRi,r.z1));
  }
  // 截口与两个端面的交线（沿 u 方向的直线段，按环带分段）。
  const bands = Ri > 0 && Math.abs(d) < Ri-1e-9
    ? [[cu-sR,cu-sRi],[cu+sRi,cu+sR]]
    : [[cu-sR,cu+sR]];
  for (const z of [r.z0,r.z1]) {
    for (const [u0,u1] of bands) addSegment(point(c,u0,z),point(c,u1,z));
  }
  return out;
}
