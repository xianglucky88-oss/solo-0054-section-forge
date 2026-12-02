export function traceLine(buffer,[a,b],id,kind,style,zoom,ghost=false) {
  const [x0,y0,z0] = a, [x1,y1,z1] = b;
  const dx = x1-x0, dy = y1-y0;
  const count = Math.ceil(Math.max(Math.abs(dx),Math.abs(dy)));
  const color = kind === 'cut' ? [248,214,143] : [29,48,52];
  for (let i=0;i<=count;i++) {
    const t = count ? i/count : 0;
    const x = Math.floor(x0+dx*t), y = Math.floor(y0+dy*t);
    if (x<0 || x>=buffer.width || y<0 || y>=buffer.height) continue;
    const at = x+y*buffer.width;
    const z = z0+(z1-z0)*t;
    const hidden = buffer.ids[at] !== id && z+.7/zoom < buffer.depth[at] ||
      buffer.ids[at] === id && z+1.5/zoom < buffer.depth[at];
    if (ghost) {
      // 透件只画真正可见的边，隐藏段不叠色；可见段 50% 叠一次
      if (hidden) continue;
      const idx = at*4;
      for (let c=0;c<3;c++) buffer.colors[idx+c] = buffer.colors[idx+c]*.5+color[c]*.5;
      continue;
    }
    if (hidden && (style!=='dashed' || i%9>=4)) continue;
    const idx = at*4;
    for (let c=0;c<3;c++) buffer.colors[idx+c] = hidden ? buffer.colors[idx+c]*.43+83 : color[c];
  }
}
