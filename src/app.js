import {drawAssembly} from './render/drawing.js';
import {pickPart} from './render/pick.js';
import {wireControls} from './view/controls.js';
import {connectPointer} from './view/pointer.js';
import {createStudio,changeVisibility,changeGhost,clearGhost} from './view/studio-state.js';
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

function render() {
  const options = {...studio,...controls.read()};
  displayed = drawAssembly(studio.parts, options,canvas.width,canvas.height);
  paintSurface(canvas,displayed,`${views[options.view]}${options.section ? ` / ${options.axis.toUpperCase()}=${options.offset} mm` : ''}`);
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
  },(id,ghost)=> {
    changeGhost(studio,id,ghost);
    queue.schedule();
  });
}

connectPointer(canvas,{pan(dx,dy) {
  studio.pan = studio.pan.map((v,i)=>Math.max(-500,Math.min(500,v+(i ? dy : dx))));
  queue.schedule();
},pick(x,y,shift) {
  queue.flush();
  select(pickPart(displayed.frame,studio.parts,x,y,shift));
}});

$('recenter').onclick = () => {studio.pan=[0,0];queue.schedule();};
$('clearGhost').onclick = () => {
  clearGhost(studio);
  list();
  queue.flush();
};
$('export').onclick = async () => {
  queue.flush();
  try {await downloadCanvas(canvas,`${studio.id}-${controls.read().view}`);}
  catch (error) {$('report').textContent=error.message;}
};
list();
controls.change();
