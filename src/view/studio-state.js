import {assemblies} from '../geo/assembly.js';

export function createStudio(id='journal') {
  return {id,parts:assemblies[id][1](),pan:[0,0],selected:null,hidden:new Set(),ghost:new Set()};
}

export function changeVisibility(studio,id,hidden) {
  if (hidden) studio.hidden.add(id);
  else studio.hidden.delete(id);
}

export function changeGhost(studio,id,ghost) {
  if (ghost) studio.ghost.add(id);
  else studio.ghost.delete(id);
}

export function clearGhost(studio) {
  studio.ghost.clear();
}
