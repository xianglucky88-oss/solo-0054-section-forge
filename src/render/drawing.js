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
  const ghostSet = options.ghost ?? new Set();
  const cam = camera(view,width,height,zoom,pan);
  const plane = section ? createPlane(axis,offset,reversed) : null;
  const frame = frameBuffer(width,height,ghostSet.size);
  const statistics = [], lines = [];
  const records = [];
  parts.forEach((part,index) => {
    if (hidden.has(part.id)) return;
    const id = index+1;
    const mesh = shiftMesh(part.mesh,instanceOffset(part,separation));
    const geometry = cutPart(mesh,plane,cam.forward);
    records.push({part,id,geometry,ghost:ghostSet.has(part.id)});
    statistics.push({id:part.id,loops:geometry.loops.length, unresolved:geometry.unresolved,
      area:plane ? sectionArea(geometry.loops,plane.index) : 0});
    for (const edge of geometry.edges) lines.push([edge.map(cam.project),id,'edge',ghostSet.has(part.id)]);
    for (const cut of geometry.cuts) lines.push([cut.map(cam.project),id,'cut',ghostSet.has(part.id)]);
  });
  // 第一遍：不透明件建立深度与零件标识，透件只进入独立槽位，不污染深度/标识
  for (const {part,id,geometry,ghost} of records) {
    const focused = part.id === selected;
    for (const face of geometry.faces) {
      const color = shade(part.color,face.normal,focused);
      fillFace(frame,[face.polygon.map(cam.project)],id,()=>color,ghost);
    }
    if (plane) fillFace(frame,geometry.loops.map(loop=>loop.map(cam.project)),id,hatch(part.color,focused),ghost);
  }
  // 透件按真实远近各叠一次，被不透明面遮挡的像素在写入时已剔除
  frame.compositeTransparent?.();
  for (const [line,id,kind,isGhost] of lines) traceLine(frame,line,id,kind,edgeStyle,zoom,isGhost);
  return {frame,statistics,scale:cam.scale};
}
