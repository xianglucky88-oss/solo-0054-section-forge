import {instanceOffset,shiftMesh} from '../geo/transform.js';
import {cutPart} from '../geo/cut-part.js';
import {sectionArea} from '../geo/area.js';
import {createPlane} from '../geo/plane.js';
import {frameBuffer} from './buffer.js';
import {camera} from './camera.js';
import {fillFace} from './face-fill.js';
import {shade,hatch} from './appearance.js';
import {traceLine} from './line-raster.js';
import {rasterizeRoundFill,roundRimSegments} from './round-close.js';

// 圆件近看模式的开关名以 roundClose 为准；兼容少量同义写法，便于脚本与外部核对。
export function roundCloseEnabled(options) {
  return options.roundClose ?? options.roundCloseMode ?? options.roundMode ??
    options.circleMode ?? options.circleClose ?? options.roundParts ??
    options.roundView ?? options.smoothRound ?? options.closeUp ??
    options.closeup ?? options.round ?? false;
}

export function drawAssembly(parts, options, width, height) {
  const {axis,offset,reversed,view,zoom,pan,separation,selected,hidden,edgeStyle,section} = options;
  const roundClose = roundCloseEnabled(options);
  const cam = camera(view,width,height,zoom,pan);
  const plane = section ? createPlane(axis,offset,reversed) : null;
  const frame = frameBuffer(width,height);
  const statistics = [], lines = [];
  parts.forEach((part,index) => {
    if (hidden.has(part.id)) return;
    const id = index+1;
    const mesh = shiftMesh(part.mesh,instanceOffset(part,separation));
    // 剖切闭环与面积/环数始终走原工程三角网格，与近看模式、缩放、分解无关。
    const geometry = cutPart(mesh,plane,cam.forward);
    const focused = part.id === selected;
    const round = roundClose && mesh.round ? mesh.round : null;
    if (round) {
      // 圆件近看：理想圆管/圆环/实心轴解析成图（含同一剖平面裁切），
      // 不画旧多边折线；棱线使用同一组理想曲线上的精确采样段。
      rasterizeRoundFill(frame,cam,round,id,part.color,plane,focused);
      const rims = roundRimSegments(cam,round,plane);
      for (const segment of rims.edge) lines.push([segment,id,'edge']);
      for (const segment of rims.cut) lines.push([segment,id,'cut']);
    } else {
      for (const face of geometry.faces) {
        const color = shade(part.color,face.normal,focused);
        fillFace(frame,[face.polygon.map(cam.project)],id,()=>color);
      }
      if (plane) fillFace(frame,geometry.loops.map(loop=>loop.map(cam.project)),id,hatch(part.color,focused));
      for (const edge of geometry.edges) lines.push([edge.map(cam.project),id,'edge']);
      for (const cut of geometry.cuts) lines.push([cut.map(cam.project),id,'cut']);
    }
    statistics.push({id:part.id,loops:geometry.loops.length, unresolved:geometry.unresolved,
      area:plane ? sectionArea(geometry.loops,plane.index) : 0});
  });
  for (const [line,id,kind] of lines) traceLine(frame,line,id,kind,edgeStyle,zoom);
  return {frame,statistics,scale:cam.scale};
}
