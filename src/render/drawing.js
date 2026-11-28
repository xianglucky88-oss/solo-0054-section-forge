import {instanceOffset,shiftMesh} from '../geo/transform.js';
import {cutPart} from '../geo/cut-part.js';
import {sectionArea} from '../geo/area.js';
import {createPlane} from '../geo/plane.js';
import {frameBuffer} from './buffer.js';
import {camera} from './camera.js';
import {fillFace} from './face-fill.js';
import {shade,hatch} from './appearance.js';
import {traceLine} from './line-raster.js';

export function drawAssembly(parts, options, width, height) {
  const {axis,offset,reversed,view,zoom,pan,separation,selected,hidden,edgeStyle,section} = options;
  const cam = camera(view,width,height,zoom,pan);
  const plane = section ? createPlane(axis,offset,reversed) : null;
  const frame = frameBuffer(width,height);
  const statistics = [], lines = [];
  parts.forEach((part,index) => {
    if (hidden.has(part.id)) return;
    const id = index+1;
    const mesh = shiftMesh(part.mesh,instanceOffset(part,separation));
    const geometry = cutPart(mesh,plane,cam.forward);
    const focused = part.id === selected;
    for (const face of geometry.faces) {
      const color = shade(part.color,face.normal,focused);
      fillFace(frame,[face.polygon.map(cam.project)],id,()=>color);
    }
    if (plane) fillFace(frame,geometry.loops.map(loop=>loop.map(cam.project)),id,hatch(part.color,focused));
    statistics.push({id:part.id,loops:geometry.loops.length, unresolved:geometry.unresolved,
      area:plane ? sectionArea(geometry.loops,plane.index) : 0});
    for (const edge of geometry.edges) lines.push([edge.map(cam.project),id,'edge']);
    for (const cut of geometry.cuts) lines.push([cut.map(cam.project),id,'cut']);
  });
  for (const [line,id,kind] of lines) traceLine(frame,line,id,kind,edgeStyle,zoom);
  return {frame,statistics,scale:cam.scale};
}
