import {cross,dot,mul,sub,unit} from '../geo/vector.js';

const directions = {iso:[1.4,-2,1.2],front:[0,-1,0],top:[0,0,1],side:[1,0,0]};

export function camera(view,width,height,zoom,pan=[0,0]) {
  const forward = unit(directions[view] ?? directions.iso);
  const right = unit(cross(Math.abs(forward[2])>.999 ? [0,1,0] : [0,0,1],forward));
  const up = cross(forward,right);
  const scale = Math.min(width,height)/185*zoom;
  return {forward,scale, project(v) {
    return [width/2+pan[0]+scale*dot(v,right),height/2+pan[1]-scale*dot(v,up),dot(v,forward)];
  }};
}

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
