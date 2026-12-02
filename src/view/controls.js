import {assemblies} from '../geo/assembly.js';
import {createPlaneFromPoints} from '../geo/plane.js';

const pointFields = ['p1','p2','p3'].map(p => [`${p}x`,`${p}y`,`${p}z`]);

export function wireControls(form, onEdit, onAssembly) {
  const fields = form.elements;
  for (const [value,[label]] of Object.entries(assemblies)) fields.assembly.add(new Option(label,value));
  const stats = [...form.querySelectorAll('.range output')];
  const status = form.querySelector('#planeStatus');
  // 已生效的三点：只有通过校验才更新，无效输入不替换上一张有效剖图。
  const committed = readPointInputs();

  function readPointInputs() {
    return pointFields.map(group => group.map(name => +fields.namedItem(name).value));
  }

  function read() {
    const options = {};
    for (const key of ['axis','view','edgeStyle','planeMode']) options[key] = fields.namedItem(key).value;
    for (const key of ['reversed','section']) options[key] = fields.namedItem(key).checked;
    for (const key of ['offset','zoom','separation']) options[key] = +fields.namedItem(key).value;
    // 渲染始终使用已生效的三点，输入框里未应用的草稿不参与剖切。
    [options.p1,options.p2,options.p3] = committed;
    return options;
  }

  function syncDisabled() {
    const sectionOn = fields.section.checked;
    const pointsMode = fields.planeMode.value === 'points';
    fields.offset.disabled = fields.axis.disabled = !sectionOn || pointsMode;
    fields.reversed.disabled = !sectionOn;
    // 不用 fieldset.disabled：那会连带锁死内部输入框，切回斜剖时无法编辑。
    const panel = form.querySelector('.point-plane');
    panel.classList.toggle('inactive', !sectionOn || !pointsMode);
    fields.applyPoints.disabled = !sectionOn || !pointsMode;
  }

  function change() {
    stats.forEach(output => {
      const input = fields.namedItem(output.dataset.field);
      output.value = `${input.value}${output.dataset.unit ?? ''}`;
    });
    syncDisabled();
    onEdit();
  }

  function applyPoints() {
    const draft = readPointInputs();
    try {
      // 用与渲染同一工厂预校验：重复点、近共线、非有限数都会在此被拒绝。
      createPlaneFromPoints(...draft,fields.reversed.checked);
    } catch (error) {
      status.textContent = error.message;
      return;
    }
    for (let i=0;i<3;i++) committed[i] = draft[i];
    status.textContent = `P1 ${formatPoint(committed[0])} · P2 ${formatPoint(committed[1])} · P3 ${formatPoint(committed[2])}`;
    change();
  }

  form.onsubmit = e => e.preventDefault();
  form.oninput = e => {
    if (e.target===fields.assembly) onAssembly(fields.assembly.value);
    change();
  };
  form.querySelector('#applyPoints').onclick = applyPoints;
  applyPoints();
  return {read,change};
}

function formatPoint([x,y,z]) {
  return `(${x}, ${y}, ${z})`;
}
