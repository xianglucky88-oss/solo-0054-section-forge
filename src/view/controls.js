import {assemblies} from '../geo/assembly.js';

export function wireControls(form, onEdit, onAssembly) {
  const fields = form.elements;
  for (const [value,[label]] of Object.entries(assemblies)) fields.assembly.add(new Option(label,value));
  const stats = [...form.querySelectorAll('output')];
  function read() {
    const options = {};
    for (const key of ['axis','view','edgeStyle']) options[key] = fields.namedItem(key).value;
    for (const key of ['reversed','section','roundClose']) options[key] = fields.namedItem(key).checked;
    for (const key of ['offset','zoom','separation']) options[key] = +fields.namedItem(key).value;
    return options;
  }
  function change() {
    stats.forEach(output => {
      const input = fields.namedItem(output.dataset.field);
      output.value = `${input.value}${output.dataset.unit ?? ''}`;
    });
    fields.offset.disabled = fields.axis.disabled = fields.reversed.disabled = !fields.section.checked;
    onEdit();
  }
  form.onsubmit = e => e.preventDefault();
  form.oninput = e => { if (e.target===fields.assembly) onAssembly(fields.assembly.value); change(); };
  return {read,change};
}
