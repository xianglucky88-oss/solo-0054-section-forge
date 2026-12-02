import {planeDepth} from './camera.js';

// 共面容差（毫米）。贴在自身可见面上的轮廓与该面深度相等，不得判虚；
// 任何真实壁厚（本装配体最小壁厚也在毫米级）都远大于该容差。
const COPLANAR = 1e-6;
const T_EPS = 1e-9;

function pointInLoops(loops,x,y) {
  let inside = false;
  for (const path of loops) {
    for (let i=0;i<path.length;i++) {
      const [x0,y0] = path[i];
      const [x1,y1] = path[(i+1)%path.length];
      if ((y0>y)!==(y1>y) && x < x0+(x1-x0)*(y-y0)/(y1-y0)) inside = !inside;
    }
  }
  return inside; // 多环按奇偶处理：内环即孔洞
}

// 求参数区间 t∈[0,1] 中，投影线段严格落在遮挡面投影多边形内的部分。
function insideIntervals(loops,a,b) {
  const [ax,ay] = a, [bx,by] = b;
  const dx = bx-ax, dy = by-ay;
  const cuts = [0,1];
  for (const path of loops) {
    for (let i=0;i<path.length;i++) {
      const [cx,cy] = path[i], [ex,ey] = path[(i+1)%path.length];
      const exx = ex-cx, eyy = ey-cy;
      const denom = dx*eyy-dy*exx;
      if (Math.abs(denom)<1e-12) continue;
      const tx = ((cx-ax)*eyy-(cy-ay)*exx)/denom;
      const u = ((cx-ax)*dy-(cy-ay)*dx)/denom;
      if (tx>0 && tx<1 && u>=0 && u<=1) cuts.push(tx);
    }
  }
  cuts.sort((p,q)=>p-q);
  const spans = [];
  for (let i=0;i+1<cuts.length;i++) {
    const lo = cuts[i], hi = cuts[i+1];
    if (hi-lo<T_EPS) continue;
    const mid = (lo+hi)/2;
    if (pointInLoops(loops,ax+dx*mid,ay+dy*mid)) spans.push([lo,hi]);
  }
  return spans;
}

// 解析隐藏线消除场景：遮挡面与待分类轮廓都以毫米投影坐标（含视线深度）登记。
export function occlusionScene() {
  const occluders = [], edges = [];

  return {
    // faceLoops：单环点环数组，每个面即一个遮挡面；
    // capLoops：多环封口数组，每项是一个外环加若干内孔的环列表。
    // partEdges/cutLoops：[起点,终点] 形式的毫米投影轮廓。
    addPart(id,faceLoops,capLoops,partEdges,cutLoops) {
      const faceSets = faceLoops
        .filter(loop=>loop.length>=3)
        .map(loop=>({loops:[loop],depthLoop:loop}));
      const capSets = capLoops
        .filter(loops=>loops.length && loops.some(loop=>loop.length>=3))
        .map(loops=>({loops,depthLoop:loops.find(loop=>loop.length>=3)}));
      for (const set of [...faceSets,...capSets]) {
        // 深度只需任一非退化环即可定出该平面的仿射深度关系（单位为毫米）。
        const depthAt = planeDepth(set.depthLoop);
        if (!depthAt) continue;
        const points = set.loops.flat();
        const xs = points.map(p=>p[0]), ys = points.map(p=>p[1]);
        occluders.push({id,loops:set.loops,depthAt,
          bbox:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]});
      }
      for (const pair of partEdges) edges.push({id,kind:'edge',a:pair[0],b:pair[1]});
      for (const pair of cutLoops) edges.push({id,kind:'cut',a:pair[0],b:pair[1]});
    },

    // 对每条轮廓按真实投影深度做分段：solid 为可见段，dashed 为被遮挡段。
    // 断点只来自 3D 几何求交，与截图锯齿、当前缩放像素无关。
    classify(edgeStyle) {
      const segments = [];
      for (const edge of edges) {
        const a = edge.a, b = edge.b;
        const dx = b[0]-a[0], dy = b[1]-a[1];
        if (Math.hypot(dx,dy)<T_EPS) continue;
        const hiddenRanges = [];
        for (const occ of occluders) {
          if (a[0]<occ.bbox[0] && b[0]<occ.bbox[0]) continue;
          if (a[0]>occ.bbox[2] && b[0]>occ.bbox[2]) continue;
          if (a[1]<occ.bbox[1] && b[1]<occ.bbox[1]) continue;
          if (a[1]>occ.bbox[3] && b[1]>occ.bbox[3]) continue;
          for (const [lo,hi] of insideIntervals(occ.loops,a,b)) {
            const samples = [lo,hi,(lo+hi)/2];
            const blocked = samples.some(t => {
              const x = a[0]+dx*t, y = a[1]+dy*t;
              const edgeDepth = a[2]+(b[2]-a[2])*t;
              // 共面（含贴在自身可见面上的轮廓）不算遮挡；
              // 只有更靠前的真实几何才能把这段压成隐藏线。
              return occ.depthAt(x,y)-edgeDepth > COPLANAR;
            });
            if (blocked) hiddenRanges.push([lo,hi]);
          }
        }
        const ranges = mergeRanges(hiddenRanges);
        let cursor = 0;
        for (const [lo,hi] of ranges) {
          if (lo>cursor+T_EPS) segments.push(pack(edge,a,b,cursor,lo,'solid'));
          if (edgeStyle==='dashed') segments.push(pack(edge,a,b,lo,hi,'dashed'));
          cursor = Math.max(cursor,hi);
        }
        if (cursor<1-T_EPS) segments.push(pack(edge,a,b,cursor,1,'solid'));
      }
      return mergeCoincident(segments);
    },
  };
}

function mergeRanges(ranges) {
  const sorted = ranges.filter(([lo,hi])=>hi-lo>T_EPS).sort((p,q)=>p[0]-q[0]);
  const out = [];
  for (const [lo,hi] of sorted) {
    const last = out[out.length-1];
    if (last && lo<=last[1]+T_EPS) last[1] = Math.max(last[1],hi);
    else out.push([lo,hi]);
  }
  return out;
}

function pack(edge,a,b,t0,t1,style) {
  const at = t => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  return {id:edge.id,kind:edge.kind,style,a:at(t0),b:at(t1)};
}

// 二维直线归一化键：同一无限直线上的所有分段归为一组，用于重合去重。
function lineKey(seg) {
  const [ax,ay] = seg.a, [bx,by] = seg.b;
  const len = Math.hypot(bx-ax,by-ay);
  let ux = (bx-ax)/len, uy = (by-ay)/len;
  let px = -uy, py = ux;
  if (Math.abs(py)>Math.abs(px) ? py<0 : px<0) {px=-px;py=-py;ux=-ux;uy=-uy;}
  const offset = px*ax+py*ay;
  const q = v => Math.round(v*1e7)/1e7;
  return {ux:q(ux),uy:q(uy),px:q(px),py:q(py),offset:q(offset)};
}

// 两件在图上完全重合时只保留一条线，不允许叠出加粗双线；
// 可见段优先于隐藏段（共面轮廓保持实线）。
function mergeCoincident(segments) {
  const groups = new Map();
  for (const seg of segments) {
    const key = lineKey(seg);
    const name = `${key.ux}|${key.uy}|${key.px}|${key.py}|${key.offset}`;
    if (!groups.has(name)) groups.set(name,{key,solid:[],dashed:[],segs:[]});
    const group = groups.get(name);
    const [ax,ay] = seg.a;
    const t0 = key.ux*ax+key.uy*ay;
    const t1 = key.ux*seg.b[0]+key.uy*seg.b[1];
    group[seg.style==='solid' ? 'solid' : 'dashed'].push([Math.min(t0,t1),Math.max(t0,t1)]);
    group.segs.push(seg);
  }
  const out = [];
  for (const group of groups.values()) {
    const {key,solid,dashed,segs} = group;
    const solidRanges = mergeRanges(solid);
    const anchor = segs[0].a;
    const base = key.ux*anchor[0]+key.uy*anchor[1];
    const point = t => [anchor[0]+key.ux*(t-base),anchor[1]+key.uy*(t-base)];
    for (const [lo,hi] of solidRanges) {
      if (hi-lo<T_EPS) continue;
      out.push({...pick(segs,'solid'),a:point(lo),b:point(hi),style:'solid'});
    }
    for (const [lo,hi] of mergeRanges(dashed)) {
      // 被实线覆盖的隐藏部分不再输出，避免同位置虚实叠加。
      const covered = solidRanges.some(([s,e]) => lo>=s-T_EPS && hi<=e+T_EPS);
      if (covered || hi-lo<T_EPS) continue;
      out.push({...pick(segs,'dashed'),a:point(lo),b:point(hi),style:'dashed'});
    }
  }
  return out;
}

function pick(segs,style) {
  const found = segs.find(s=>s.style===style) ?? segs[0];
  return {id:found.id,kind:found.kind};
}
