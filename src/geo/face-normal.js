import {sub,cross,unit} from './vector.js';

export function normal([a,b,c]) {
  return unit(cross(sub(b,a),sub(c,a)));
}
