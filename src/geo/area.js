function signedArea(loop) {
  let total = 0;
  for (let i=0;i<loop.length;i++) {
    const [x,y] = loop[i];
    const [u,v] = loop[(i+1)%loop.length];
    total += x*v-y*u;
  }
  return total/2;
}

function inside(loop,[x,y]) {
  let hit = false;
  for (let i=0;i<loop.length;i++) {
    const [a,b] = loop[i], [c,d] = loop[(i+1)%loop.length];
    if ((b>y)!==(d>y) && x < a+(c-a)*(y-b)/(d-b)) hit = !hit;
  }
  return hit;
}

export function sectionArea(loops,axis) {
  const flats = loops.map(loop=> loop.map(p=>p.filter((_,i)=>i!==axis)));
  let total = 0;
  for (const loop of flats) {
    const containers = flats.filter(other=>other!==loop && inside(other,loop[0])).length;
    total += (containers % 2 ? -1 : 1)*Math.abs(signedArea(loop));
  }
  return total;
}
