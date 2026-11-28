function key(vertex) {
  return vertex.map(v => Math.round(v*1e8)).join(':');
}

export function cutLoops(segments) {
  const nodes = new Map();
  const point = new Map();
  const connect = (a,b) => {
    if (!nodes.has(a)) nodes.set(a,new Set());
    nodes.get(a).add(b);
  };
  for (const [a,b] of segments) {
    const ka = key(a), kb = key(b);
    if (ka === kb) continue;
    point.set(ka,a); point.set(kb,b);
    connect(ka,kb); connect(kb,ka);
  }
  const loops = [], visited = new Set();
  let unresolved = 0;
  for (const start of nodes.keys()) {
    if (visited.has(start)) continue;
    const component = [], pending = [start];
    visited.add(start);
    while (pending.length) {
      const u = pending.pop();
      component.push(u);
      for (const v of nodes.get(u)) {
        if (!visited.has(v)) {visited.add(v);pending.push(v);}
      }
    }
    if (component.length < 3 || component.some(u => nodes.get(u).size !== 2)) {
      unresolved++;
      continue;
    }
    const loop = [];
    let at = start, previous = null;
    do {
      loop.push(point.get(at));
      const next = [...nodes.get(at)].find(id => id !== previous);
      previous = at;
      at = next;
    } while (at !== start);
    loops.push(loop);
  }
  return {loops,unresolved};
}
