import {drawAssembly} from './render/drawing.js';
import {pickPart} from './render/pick.js';
import {wireControls} from './view/controls.js';
import {connectPointer} from './view/pointer.js';
import {createStudio,changeVisibility} from './view/studio-state.js';
import {drawPartList,markSelection} from './view/part-list.js';
import {sectionReport} from './view/section-report.js';
import {paintSurface} from './view/draw-surface.js';
import {downloadCanvas} from './view/canvas-export.js';
import {frameQueue} from './view/view-queue.js';

const $ = id => document.getElementById(id);
const canvas = $('sheet');
const views = {iso:'轴测',front:'正视',top:'俯视',side:'侧视'};
let studio = createStudio();
let displayed;
const queue = frameQueue(render);
const controls = wireControls($('controls'),()=>queue.schedule(),id=> {
  studio = createStudio(id);
  list();
  queue.flush();
});

function sheetTitle(options) {
  if (!options.section) return views[options.view];
  if (options.planeMode === 'points') {
    const f = v => Number(v).toFixed(1);
    return `${views[options.view]} / 斜剖 P1(${options.p1.map(f).join(',')})`;
  }
  return `${views[options.view]} / ${options.axis.toUpperCase()}=${options.offset} mm`;
}

function render() {
  const options = {...studio,...controls.read()};
  try {
    displayed = drawAssembly(studio.parts, options,canvas.width,canvas.height);
  } catch (error) {
    // 三点非法时不替换上一张有效剖图：保留旧帧与旧读数，仅给出提示。
    $('planeStatus').textContent = error.message;
    return;
  }
  paintSurface(canvas,displayed,sheetTitle(options));
  sectionReport($('report'),displayed.statistics,studio.parts.find(p=>p.id===studio.selected),options.section);
}

function select(id) {
  studio.selected = id;
  markSelection($('parts'),id);
  queue.schedule();
}

function list() {
  drawPartList($('parts'),studio.parts,studio,select,(id,hidden)=> {
    changeVisibility(studio,id,hidden);
    queue.schedule();
  });
}

connectPointer(canvas,{pan(dx,dy) {
  studio.pan = studio.pan.map((v,i)=>Math.max(-500,Math.min(500,v+(i ? dy : dx))));
  queue.schedule();
},pick(x,y) {
  queue.flush();
  select(pickPart(displayed.frame,studio.parts,x,y));
}});

$('recenter').onclick = () => {studio.pan=[0,0];queue.schedule();};
$('export').onclick = async () => {
  queue.flush();
  try {await downloadCanvas(canvas,`${studio.id}-${controls.read().view}`);}
  catch (error) {$('report').textContent=error.message;}
};
list();
controls.change();
