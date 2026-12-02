import {instanceOffset,shiftMesh} from '../geo/transform.js';
import {cutPart} from '../geo/cut-part.js';
import {sectionArea} from '../geo/area.js';
import {createPlane} from '../geo/plane.js';
import {frameBuffer} from './buffer.js';
import {camera} from './camera.js';
import {fillFace} from './face-fill.js';
import {shade,hatch} from './appearance.js';
import {occlusionScene} from './occlusion.js';

// 画稿同时产出：像素帧（拾取与底色渲染）与毫米空间线稿（屏幕实线和 SVG 共用）。
export function drawAssembly(parts, options, width, height) {
  const {axis,offset,reversed,view,zoom,pan,separation,selected,hidden,edgeStyle,section} = options;
  const cam = camera(view,width,height,zoom,pan);
  const projectMetric = cam.metric.project;
  const plane = section ? createPlane(axis,offset,reversed) : null;
  const frame = frameBuffer(width,height);
  const statistics = [];
  const scene = occlusionScene();
  parts.forEach((part,index) => {
    if (hidden.has(part.id)) return;
    const id = index+1;
    const mesh = shiftMesh(part.mesh,instanceOffset(part,separation));
    const geometry = cutPart(mesh,plane,cam.forward);
    const focused = part.id === selected;
    const faceLoops = [];
    for (const face of geometry.faces) {
      const color = shade(part.color,face.normal,focused);
      fillFace(frame,[face.polygon.map(cam.project)],id,()=>color);
      faceLoops.push(face.polygon.map(projectMetric));
    }
    const capLoops = [];
    if (plane) {
      const caps = geometry.loops.map(loop=>loop.map(cam.project));
      fillFace(frame,caps,id,hatch(part.color,focused));
      capLoops.push(geometry.loops.map(loop=>loop.map(projectMetric)));
    }
    statistics.push({id:part.id,loops:geometry.loops.length, unresolved:geometry.unresolved,
      area:plane ? sectionArea(geometry.loops,plane.index) : 0});
    // 遮挡场景全程使用毫米坐标，保证实虚分法不受分辨率与缩放档位影响。
    scene.addPart(id,
      faceLoops,capLoops,
      geometry.edges.map(edge=>edge.map(projectMetric)),
      geometry.cuts.map(cut=>cut.map(projectMetric)));
  });
  const linework = scene.classify(edgeStyle);
  return {frame,statistics,scale:cam.scale,linework,
    framing:{width,height,pan:[...pan],scale:cam.scale}};
}
