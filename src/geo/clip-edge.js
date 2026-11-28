import {lerp} from './vector.js';

export function intersect(a,b,da,db) {
  return lerp(a,b,da/(da-db));
}

export function clipEdge(a,b,plane) {
  const da = plane.distance(a), db = plane.distance(b);
  if (da < 0 && db < 0) return null;
  if (da >= 0 && db >= 0) return [a,b];
  const point = intersect(a,b,da,db);
  return da < 0 ? [point,b] : [a,point];
}
