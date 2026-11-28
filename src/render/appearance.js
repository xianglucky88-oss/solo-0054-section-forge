import {dot,unit} from '../geo/vector.js';

const light = unit([.45,-1,.65]);
export function shade(rgb,normal,selected) {
  const brightness = .62+Math.max(0,dot(normal,light))*.38;
  return rgb.map((c,i) => c*brightness + (selected ? [42,29,4][i] : 0));
}

export function hatch(rgb,selected) {
  const line = rgb.map((c,i) => .67*c+(selected ? [58,29,5][i] : 16));
  const fill = rgb.map((c,i) => .86*c+(selected ? [64,42,12][i] : 25));
  return (x,y) => (x-y+2048)%10 < 2 ? line : fill;
}
