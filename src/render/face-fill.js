import {planeDepth} from './camera.js';
import {scanSpans} from './spans.js';

export function fillFace(buffer, loops, id, colorAt) {
  if (!loops.length) return;
  const depthAt = loops.map(planeDepth).find(Boolean);
  if (!depthAt) return;
  scanSpans(loops,buffer.width,buffer.height,(a,b,y) => {
    for (let x=a;x<b;x++) buffer.write(x,y,depthAt(x+.5,y+.5),id,colorAt(x,y));
  });
}
