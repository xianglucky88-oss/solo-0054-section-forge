function pixel(canvas,event) {
  const rect = canvas.getBoundingClientRect();
  return [(event.clientX-rect.left)*canvas.width/rect.width,(event.clientY-rect.top)*canvas.height/rect.height];
}

export function connectPointer(canvas,{pan,pick}) {
  let target;
  canvas.onpointerdown = e => {
    if (e.button !== 0 || target) return;
    canvas.setPointerCapture(e.pointerId);
    target = {id:e.pointerId, start:pixel(canvas,e), previous:pixel(canvas,e), moved:false, shift:e.shiftKey};
  };
  canvas.onpointermove = e => {
    if (!target || target.id!==e.pointerId) return;
    const point = pixel(canvas,e);
    if (!target.moved) target.moved = Math.hypot(point[0]-target.start[0],point[1]-target.start[1])>5;
    if (!target.moved) return;
    pan(point[0]-target.previous[0],point[1]-target.previous[1]);
    target.previous = point;
  };
  canvas.onpointerup = e => {
    if (!target || target.id!==e.pointerId) return;
    if (!target.moved) pick(...pixel(canvas,e),target.shift);
    target = null;
  };
  canvas.onlostpointercapture = () => {target=null;};
}
