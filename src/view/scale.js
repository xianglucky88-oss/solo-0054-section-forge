export function markScale(ctx,width,height,scale,view) {
  const target = width*.15/scale;
  const factor = 10**Math.floor(Math.log10(target));
  const meters = ([5,2,1].find(n=>n*factor<=target) ?? 1)*factor;
  const px = meters*scale;
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#c6d7d9';
  ctx.beginPath();
  ctx.moveTo(24,height-38);ctx.lineTo(24,height-28);
  ctx.lineTo(px+24,height-28);ctx.lineTo(px+24,height-38);ctx.stroke();
  ctx.fillStyle = '#c6d7d9'; ctx.font = '13px monospace';
  ctx.fillText(`${meters} mm`,24,height-11);
  ctx.textAlign = 'right';
  ctx.fillText(view,width-20,height-11);
  ctx.textAlign = 'start';
}
