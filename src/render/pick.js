export function pickPart(frame,parts,x,y) {
  x = Math.floor(x); y = Math.floor(y);
  if (x<0 || x>=frame.width || y<0 || y>=frame.height) return null;
  return parts[frame.ids[x+y*frame.width]-1]?.id ?? null;
}
