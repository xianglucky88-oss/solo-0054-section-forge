export function sectionReport(node, stats, part, section) {
  const item = stats.find(v=>v.id===part?.id);
  if (!part) {
    node.textContent = section ? `可见剖环 ${stats.reduce((n,v)=>n+v.loops,0)}` : '未选择零件';
    return;
  }
  if (!item) {node.textContent = `${part.label} · 已隐藏`;return;}
  if (!section) {node.textContent = part.label;return;}
  node.textContent = `${part.label} · ${item.loops} 环 · ${item.area.toFixed(1)} mm²` +
    (item.unresolved ? ` · ${item.unresolved} 组未封口` : '');
}
