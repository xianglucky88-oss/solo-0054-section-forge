import assert from 'node:assert/strict';
import {drawAssembly} from '/workspace/src/render/drawing.js';
import {pickPart} from '/workspace/src/render/pick.js';
import {journalAssembly,couplingAssembly} from '/workspace/src/geo/assembly.js';
import {createStudio,changeGhost,changeVisibility,clearGhost} from '/workspace/src/view/studio-state.js';

const nameOf = parts => id => (id>0 ? parts[id-1]?.id ?? null : null);

// 隐藏 + 透件：被隐藏的透件完全不参与
{
  const parts = journalAssembly();
  const studio = createStudio();
  changeGhost(studio,'housing',true);
  changeVisibility(studio,'housing',true);
  const opts = {axis:'z',offset:0,reversed:false,view:'top',zoom:1,pan:[0,0],
    separation:0,selected:null,edgeStyle:'visible',section:true,
    hidden:new Set(studio.hidden),ghost:new Set(studio.ghost)};
  const r = drawAssembly(parts,opts,320,220);
  assert(!r.statistics.some(s=>s.id==='housing'),'隐藏件不出现在统计');
  const name = nameOf(parts);
  let housingSlots = 0;
  for (let i=0;i<r.frame.tCount.length;i++) {
    const b=i*r.frame.ghostCapacity;
    for (let k=0;k<r.frame.tCount[i];k++) if (name(r.frame.tId[b+k])==='housing') housingSlots++;
  }
  assert.equal(housingSlots,0,'隐藏的透件不占透件槽');
  console.log('隐藏+透件互斥：通过');
}

// 取消隐藏后仍是透件（状态保留）
{
  const studio = createStudio();
  changeGhost(studio,'pin',true);
  changeVisibility(studio,'pin',true);
  changeVisibility(studio,'pin',false);
  assert(studio.ghost.has('pin'),'取消隐藏后透件设置保留');
  console.log('透件状态跨隐藏保留：通过');
}

// 对中联轴节装配体同样支持透件与拾取
{
  const parts = couplingAssembly();
  const ghost = new Set(['north']);
  const opts = {axis:'z',offset:0,reversed:false,view:'top',zoom:1,pan:[0,0],
    separation:0,selected:null,hidden:new Set(),edgeStyle:'visible',section:false,ghost};
  const r = drawAssembly(parts,opts,320,220);
  assert(r.frame.tCount.some(n=>n>0),'联轴节透件正常入槽');
  // 全画面任意有透件槽像素，Shift 拾取必返回一个零件且为最近槽
  const name = nameOf(parts);
  let tested = 0;
  for (let y=0;y<r.frame.height && tested<20;y++) for (let x=0;x<r.frame.width && tested<20;x++) {
    const i=x+y*r.frame.width;
    if (!r.frame.tCount[i]) continue;
    const want = name(r.frame.tId[i*r.frame.ghostCapacity]);
    const gotShift = pickPart(r.frame,parts,x,y,true);
    const gotNormal = pickPart(r.frame,parts,x,y,false);
    assert(gotShift !== null,'Shift 拾取不返回空');
    if (r.frame.ids[i]===0) assert.equal(gotNormal,want,'无不透明时普通点击取最近透件');
    tested++;
  }
  assert(tested>0,'联轴节存在透件像素');
  console.log('第二装配体透件拾取：通过');
}

// 清除透件后 studio 与画面恢复
{
  const studio = createStudio();
  changeGhost(studio,'housing',true);
  changeGhost(studio,'bushing',true);
  clearGhost(studio);
  assert.equal(studio.ghost.size,0);
  const parts = journalAssembly();
  const opts = {axis:'z',offset:0,reversed:false,view:'iso',zoom:1.2,pan:[3,-2],
    separation:.5,selected:'pin',hidden:new Set(),edgeStyle:'dashed',section:false,
    ghost:new Set(studio.ghost)};
  const r = drawAssembly(parts,opts,320,220);
  assert.equal(r.frame.tCount,undefined,'无透件时无透件缓冲');
  assert.equal(pickPart(r.frame,parts,10,10),null);
  console.log('清除后任意视图恢复：通过');
}

console.log('\n集成场景全部通过');
