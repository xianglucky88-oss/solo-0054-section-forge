import {cross,dot,mul,sub} from '../geo/vector.js';
import {metricCamera} from './metric-camera.js';

// 屏幕相机：在毫米取景上叠加图纸缩放和平移，投影输出仍带毫米深度 z。
export function camera(view,width,height,zoom,pan=[0,0]) {
  const metric = metricCamera(view);
  const scale = Math.min(width,height)/185*zoom;
  return {forward:metric.forward,right:metric.right,up:metric.up,scale,metric,
    project(v) {
      const [x,y,z] = metric.project(v);
      return [width/2+pan[0]+scale*x,height/2+pan[1]-scale*y,z];
    }};
}

// 由屏幕投影多边形反解其在视线深度上的仿射关系，深度单位为毫米。
export function planeDepth(coords) {
  const root = coords[0];
  for (let i=1;i+1<coords.length;i++) {
    const n = cross(sub(coords[i],root),sub(coords[i+1],root));
    if (Math.abs(n[2])>1e-8) {
      const [x,y,z] = mul(n,1/n[2]);
      const bias = root[2]+x*root[0]+y*root[1];
      return (sx,sy) => (bias-sx*x-sy*y)/z;
    }
  }
  return null;
}
