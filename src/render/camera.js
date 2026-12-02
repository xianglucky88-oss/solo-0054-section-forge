import {cross,dot,mul,sub,unit} from '../geo/vector.js';

const directions = {iso:[1.4,-2,1.2],front:[0,-1,0],top:[0,0,1],side:[1,0,0]};

export function camera(view,width,height,zoom,pan=[0,0]) {
  const forward = unit(directions[view] ?? directions.iso);
  const right = unit(cross(Math.abs(forward[2])>.999 ? [0,1,0] : [0,0,1],forward));
  const up = cross(forward,right);
  const scale = Math.min(width,height)/185*zoom;
  const centerX = width/2+pan[0], centerY = height/2+pan[1];
  return {forward,right,up,scale,width,height,pan,centerX,centerY,
    project(v) {
      return [centerX+scale*dot(v,right),centerY-scale*dot(v,up),dot(v,forward)];
    },
    // 画布像素中心 (sx,sy) 对应的正交视线：P(t)=origin+t*forward，且深度即 t。
    // 圆件近看模式以像素中心为取样位置，渲染与拾取共用这一条视线。
    ray(sx,sy) {
      const a = (sx-centerX)/scale;
      const b = (centerY-sy)/scale;
      return {
        origin:[a*right[0]+b*up[0],a*right[1]+b*up[1],a*right[2]+b*up[2]],
        dir:forward,
      };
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
