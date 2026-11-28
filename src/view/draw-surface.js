import {markScale} from './scale.js';

export function paintSurface(canvas,result,title) {
  const ctx = canvas.getContext('2d',{alpha:false});
  const {frame,scale} = result;
  ctx.putImageData(new ImageData(frame.colors,frame.width,frame.height),0,0);
  markScale(ctx,frame.width,frame.height,scale,title);
}
