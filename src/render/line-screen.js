// 将毫米空间线稿按当前取景映射到屏幕。实虚分法在毫米空间已经定死，
// 这里只做坐标换算，不再进行任何像素级遮挡判断。
export function paintLinework(ctx,linework,framing,width,height) {
  const {scale,pan} = framing;
  const toScreen = ([x,y]) => [width/2+pan[0]+scale*x,height/2+pan[1]-scale*y];
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  const stroke = (segments,color,dashed) => {
    if (!segments.length) return;
    ctx.beginPath();
    for (const seg of segments) {
      const [x0,y0] = toScreen(seg.a);
      const [x1,y1] = toScreen(seg.b);
      ctx.moveTo(x0,y0);
      ctx.lineTo(x1,y1);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.setLineDash(dashed ? [6,4] : []);
    ctx.stroke();
  };
  stroke(linework.filter(s=>s.style==='solid' && s.kind==='edge'),'#1d3034',false);
  stroke(linework.filter(s=>s.style==='solid' && s.kind==='cut'),'#f8d68f',false);
  stroke(linework.filter(s=>s.style==='dashed'),'rgba(120,148,154,.85)',true);
  ctx.setLineDash([]);
}
