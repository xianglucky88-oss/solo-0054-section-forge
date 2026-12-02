import {cross,length,sub,unit} from './vector.js';
import {normal} from './face-normal.js';

export const axes = Object.freeze({x:0,y:1,z:2});

// 轴向平面：保留原生产入口，剖位沿坐标轴、单位为装配空间毫米。
export function createPlane(axis, offset, reversed) {
  if (!Object.hasOwn(axes,axis) || !Number.isFinite(offset)) throw new RangeError('剖切基准无效');
  const index = axes[axis];
  // 与旧约定一致：未反向时保留坐标不大于剖位的一侧（法向指向负轴）。
  const n = [0,0,0];
  n[index] = reversed ? 1 : -1;
  return buildPlane(n, [0,0,0].map((_,i)=>i===index?offset:0), {index});
}

function finitePoint(point) {
  return Array.isArray(point) && point.length===3 && point.every(Number.isFinite);
}

// 三点定平面：三点为当前装配空间的毫米坐标，与相机无关。
// 点序 p1→p2→p3 按右手定则给出默认法向（保留侧），reversed 翻转保留侧。
// 重复点、近共线点或任何非有限输入直接抛错，由调用方保留上一张有效剖图。
export function createPlaneFromPoints(p1, p2, p3, reversed=false) {
  if (!finitePoint(p1) || !finitePoint(p2) || !finitePoint(p3)) {
    throw new RangeError('三点坐标必须都是有限毫米数');
  }
  if (length(sub(p2,p1)) < 1e-7 || length(sub(p3,p1)) < 1e-7 || length(sub(p3,p2)) < 1e-7) {
    throw new RangeError('三个点不能重合');
  }
  const e1 = sub(p2,p1), e2 = sub(p3,p1);
  // 叉积相对边长过小即两方向近共线：以夹角正弦约 1e-4（约 0.0057°）为界，
  // 低于此值无法稳定定义平面法向，直接拒绝。
  if (length(cross(e1,e2)) < length(e1)*length(e2)*1e-4) {
    throw new RangeError('三个点近共线，无法定平面');
  }
  let n = normal([p1,p2,p3]);
  if (reversed) n = n.map(v=>-v);
  const dominant = n.reduce((best,v,i)=>Math.abs(v)>Math.abs(n[best])?i:best,0);
  const index = Math.abs(n[dominant]) > 1-1e-9 ? dominant : -1;
  return buildPlane(n,p1,{index,points:[p1,p2,p3],reversed:!!reversed});
}

// 按控件模式解析剖切平面：轴向走剖位，斜剖走三点。
// 三点输入非法时抛 RangeError，调用方不得用它替换上一张有效剖图。
export function resolvePlane(options) {
  if (options.planeMode === 'points') {
    return createPlaneFromPoints(options.p1,options.p2,options.p3,options.reversed);
  }
  return createPlane(options.axis,options.offset,options.reversed);
}

// 统一平面形态：distance 返回纯有符号距离，轴向与斜剖共用同一套裁切/组环管线。
// 顶点恰好落在平面上（相切于顶点、棱或外端面）按在保留侧处理，但 da=0 的边不产生
// 交叉交点，因此相切不会伪造新截口，保留侧原有的端面仍然可见。
function buildPlane(n, point, extra) {
  const oriented = unit(n);
  return {
    ...extra,
    normal: oriented,
    point: point.map(Number),
    distance(vertex) {
      let d = 0;
      for (let i=0;i<3;i++) d += (vertex[i]-point[i])*oriented[i];
      return d;
    },
  };
}
