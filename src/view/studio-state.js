import {assemblies} from '../geo/assembly.js';

export function createStudio(id='journal') {
  return {id,parts:assemblies[id][1](),pan:[0,0],selected:null,hidden:new Set()};
}

export function changeVisibility(studio,id,hidden) {
  if (hidden) studio.hidden.add(id);
  else studio.hidden.delete(id);
}
