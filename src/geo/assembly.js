import {box} from './box.js';
import {tube} from './tube.js';

function part(id,label,color,mesh,separate) {
  return {id,label,color,mesh,separate};
}

export function journalAssembly() {
  return [
    part('stand','检测底座',[116,152,164],box([0,0,-38],[112,88,14]),[0,0,-26]),
    part('housing','法兰套座',[142,180,182],tube([0,0],-30,19,35,23,48),[0,0,0]),
    part('bushing','内衬套',[224,177,101],tube([0,0],-30,26,21.5,13.5,48),[0,0,16]),
    part('pin','定位轴',[186,146,152],tube([0,0],-22,47,10,0,36),[0,0,28]),
    part('collar','止挡环',[196,188,118],tube([0,0],28,34,18,11,36),[0,0,42]),
    ...[[-43,-32],[43,-32],[-43,32],[43,32]].map(([x,y],i) =>
      part(`foot${i+1}`,`固定位 ${i+1}`,[130,174,194],tube([x,y],-30,-9,6.2,2.7,18),[x*.5,y*.5,4])),
  ];
}

export function couplingAssembly() {
  return [
    part('south','下半法兰',[139,167,185],tube([0,0],-34,-2,42,14,48),[0,0,-27]),
    part('north','上半法兰',[124,175,160],tube([0,0],2,34,42,14,48),[0,0,27]),
    part('shaft','通轴',[228,184,120],tube([0,0],-54,54,11,0,32),[0,0,0]),
    part('shoe','对位销',[205,151,145],tube([0,29],-2,2,5,0,24),[0,14,0]),
    part('lower','下定位环',[169,189,131],tube([0,0],-41,-35,20,12,24),[0,0,-44]),
    part('upper','上定位环',[169,189,131],tube([0,0],35,41,20,12,24),[0,0,44]),
  ];
}

export const assemblies = Object.freeze({journal:['滑动支座',journalAssembly],coupling:['对中联轴节',couplingAssembly]});
