export function scanSpans(loops,width,height,visit) {
  const points = loops.flat();
  const min = Math.max(0,Math.ceil(Math.min(...points.map(v=>v[1]))-.5));
  const max = Math.min(height,Math.ceil(Math.max(...points.map(v=>v[1]))-.5));
  for (let y=min;y<max;y++) {
    const sy = y+.5;
    const hits = [];
    for (const path of loops) {
      for (let j=0;j<path.length;j++) {
        const [x0,y0] = path[j];
        const [x1,y1] = path[(j+1)%path.length];
        if ((y0>sy)===(y1>sy)) continue;
        hits.push(x0+(x1-x0)*(sy-y0)/(y1-y0));
      }
    }
    hits.sort((a,b)=>a-b);
    for (let i=0;i+1<hits.length;i+=2) {
      const a = Math.max(0,Math.ceil(hits[i]-.5));
      const b = Math.min(width,Math.ceil(hits[i+1]-.5));
      if (b>a) visit(a,b,y);
    }
  }
}
