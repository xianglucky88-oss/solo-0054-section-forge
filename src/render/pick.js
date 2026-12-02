function partAtId(parts,id) {
  return id>0 ? parts[id-1]?.id ?? null : null;
}

export function pickPart(frame,parts,x,y,preferGhost=false) {
  x = Math.floor(x); y = Math.floor(y);
  if (x<0 || x>=frame.width || y<0 || y>=frame.height) return null;
  const index = x+y*frame.width;
  // 槽位 0 即该像素最近的可见透件；无透件槽时为 null
  const ghost = frame.tCount?.[index]
    ? partAtId(parts,frame.tId[index*frame.ghostCapacity]) : null;
  const opaque = partAtId(parts,frame.ids[index]);
  // 按住 Shift：优先选前方最近的可见透件，没有透件时退回普通点击规则
  if (preferGhost) return ghost ?? opaque;
  // 普通点击：优先实际可见的不透明件；只看见透件时才选最近的透件。空背景不产生伪零件
  return opaque ?? ghost;
}
