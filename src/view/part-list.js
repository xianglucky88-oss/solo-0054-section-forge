export function drawPartList(node,parts,state,onSelect,onHide,onGhost) {
  const items = parts.map(part => {
    const row = document.createElement('li');
    const toggle = document.createElement('input');
    toggle.type = 'checkbox';
    toggle.checked = !state.hidden.has(part.id);
    toggle.setAttribute('aria-label',`显示${part.label}`);
    toggle.onchange = () => onHide(part.id,!toggle.checked);
    const seeThrough = document.createElement('input');
    seeThrough.type = 'checkbox';
    seeThrough.className = 'ghost-toggle';
    seeThrough.checked = state.ghost.has(part.id);
    seeThrough.setAttribute('aria-label',`${part.label}以 50% 不透明度显示`);
    seeThrough.title = '50% 不透明度显示';
    seeThrough.onchange = () => onGhost(part.id,seeThrough.checked);
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = part.label;
    button.dataset.part = part.id;
    button.setAttribute('aria-pressed',part.id === state.selected);
    button.onclick = () => onSelect(part.id);
    const swatch = document.createElement('span');
    swatch.className = 'swatch';
    swatch.style.background = `rgb(${part.color.join(',')})`;
    row.append(toggle,seeThrough,swatch,button);
    return row;
  });
  node.replaceChildren(...items);
}

export function markSelection(node,id) {
  for (const btn of node.querySelectorAll('[data-part]')) btn.setAttribute('aria-pressed',btn.dataset.part===id);
}
