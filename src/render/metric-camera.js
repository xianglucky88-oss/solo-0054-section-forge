import {cross,dot,unit} from '../geo/vector.js';

const directions = {iso:[1.4,-2,1.2],front:[0,-1,0],top:[0,0,1],side:[1,0,0]};

// 毫米空间的正交取景：投影坐标以 mm 为单位，与屏幕分辨率、缩放档位完全无关。
export function metricCamera(view) {
  const forward = unit(directions[view] ?? directions.iso);
  const right = unit(cross(Math.abs(forward[2])>.999 ? [0,1,0] : [0,0,1],forward));
  const up = cross(forward,right);
  return {view,forward,right,up,
    project(v) {return [dot(v,right),dot(v,up),dot(v,forward)];}};
}
