import {markScale} from './scale.js';
import {paintLinework} from './line-screen.js';

export function paintSurface(canvas,result,title) {
  const ctx = canvas.getContext('2d',{alpha:false});
  const {frame,scale,linework,framing} = result;
  ctx.putImageData(new ImageData(frame.colors,frame.width,frame.height),0,0);
  paintLinework(ctx,linework,framing,frame.width,frame.height);
  markScale(ctx,frame.width,frame.height,scale,title);
}
