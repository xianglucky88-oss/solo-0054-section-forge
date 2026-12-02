export function tube([cx,cy], start, end, outer, inner, n) {
  const ring = (r,z) => Array.from({length:n},(_,i) => {
    const a = (i+.5)*2*Math.PI/n;
    return [cx+r*Math.cos(a),cy+r*Math.sin(a),z];
  });
  const vertices = [...ring(outer,start),...ring(outer,end)];
  if (inner) vertices.push(...ring(inner,start),...ring(inner,end));
  else vertices.push([cx,cy,start],[cx,cy,end]);
  const faces = [];
  const quad = (a,b,c,d) => faces.push([a,b,c],[a,c,d]);
  for (let i=0;i<n;i++) {
    const j = (i+1)%n;
    quad(i,j,j+n,i+n);
    if (inner) {
      quad(j+2*n,i+2*n,i+3*n,j+3*n);
      quad(j,i,i+2*n,j+2*n);
      quad(i+n,j+n,j+3*n,i+3*n);
    } else {
      faces.push([2*n,j,i],[2*n+1,i+n,j+n]);
    }
  }
  // 理想圆件描述：与三角网格同一份原始外径、孔径和端面位置，供圆件近看模式做解析成图。
  // 网格本身（含段数 n 与相位）仍继续用于剖切环与面积计算，二者互不替代。
  const round = Object.freeze({
    kind:'z-round', cx, cy, z0:start, z1:end,
    outer, inner: inner || 0, segments:n,
  });
  return {vertices,faces,round};
}
