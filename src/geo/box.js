import {add} from './vector.js';

export function box(center, [width,height,depth]) {
  const vertices = [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],
    [-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(([x,y,z]) => add(center,[x*width/2,y*height/2,z*depth/2]));
  const quads = [[3,2,1,0],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]];
  return {vertices, faces:quads.flatMap(([a,b,c,d]) => [[a,b,c],[a,c,d]])};
}
