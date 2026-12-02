import assert from 'node:assert/strict';
import {drawAssembly} from '/workspace/src/render/drawing.js';
import {frameBuffer} from '/workspace/src/render/buffer.js';
import {pickPart} from '/workspace/src/render/pick.js';
import {journalAssembly} from '/workspace/src/geo/assembly.js';
import {createStudio,changeGhost,clearGhost} from '/workspace/src/view/studio-state.js';

const parts = journalAssembly();
const base = {axis:'z',offset:0,reversed:false,view:'top',zoom:1,pan:[0,0],
  separation:0,selected:null,hidden:new Set(),edgeStyle:'visible',section:true};
const draw = (ghost=new Set(),extra={}) =>
  drawAssembly(parts,{...base,...extra,ghost:new Set(ghost)},320,220);
const rgba = (f,x,y) => {const i=(x+y*f.width)*4;return [f.colors[i],f.colors[i+1],f.colors[i+2]];};
const name = id => (id>0 ? parts[id-1]?.id ?? null : null);

// ---------- 1. 无透件：画面与拾取与原不透明图完全一致 ----------
{
  const a = draw();
  const b = drawAssembly(parts,base,320,220); // 完全不传 ghost
  assert.deepEqual(Array.from(a.frame.colors),Array.from(b.frame.colors),'无透件颜色应与原图一致');
  assert.deepEqual(Array.from(a.frame.ids),Array.from(b.frame.ids),'无透件标识应与原图一致');
  assert.equal(a.frame.tCount,undefined,'无透件不应分配透件槽');
  assert.equal(pickPart(a.frame,parts,160,110),'pin');
  assert.equal(pickPart(a.frame,parts,160,110,true),'pin','无透件时 Shift 退回普通规则');
  assert.equal(pickPart(a.frame,parts,10,10),null,'空背景不产生伪零件');
  assert.equal(pickPart(a.frame,parts,10,10,true),null,'Shift 空背景同样为 null');
  console.log('1 无透件恢复原图：通过');
}

// ---------- 2. 单件透件：实体壁像素被 50% 叠色一次；空背景不变 ----------
{
  const plain = draw();
  const g = draw(['housing']);
  const f = g.frame;
  const idx = 120+110*f.width;
  // 套座实体壁像素：housing 作为透件出现在槽位 0
  assert.equal(f.tCount[idx],1,'该像素恰有一个透件槽');
  assert.equal(name(f.tId[idx*f.ghostCapacity]),'housing','槽位 0 为透件 housing');
  // 不透明标识让位给其后的不透明件（深度关系保持），但深度不得越过透件
  assert(f.depth[idx] <= f.tDepth[idx*f.ghostCapacity],'不透明面不比透件更近');
  const before = rgba(plain.frame,120,110), after = rgba(f,120,110);
  assert.notDeepEqual(before,after,'透件处颜色应变化');
  // 透件槽中确实保存了它自己的表面色
  const packed = f.tColor[idx*f.ghostCapacity];
  assert(packed>0,'透件表面色应写入槽位');
  // 背景像素完全不变
  assert.deepEqual(rgba(f,10,10),rgba(plain.frame,10,10),'空背景不被透件染色');
  assert.equal(f.tCount[10+10*f.width],0,'背景无透件槽');
  console.log('2 单件 50% 叠色且背景不染：通过');
}

// ---------- 2b. 缓冲层单元：去重、深度排序、等深次序、精确 50% 叠色、遮挡剔除 ----------
{
  const W=4,H=1, cap=3;
  const bf = frameBuffer(W,H,cap);
  const px = x => x;
  // 像素 0：不透明面 z=5（id 1），透件 id 2 在 z=4（被挡，不得入槽），id 3 在 z=8
  bf.write(px(0),0,5,1,[10,10,10]);
  bf.writeTransparent(px(0),0,4,2,[200,0,0]);
  bf.writeTransparent(px(0),0,8,3,[0,200,0]);
  assert.equal(bf.tCount[0],1,'被更近不透明面挡住的透件不显色');
  assert.equal(bf.tId[0*cap],3);
  // 同一件 id 3 再来一个更靠前表面 z=9：替换并仍只占一槽（z 越大越近）
  bf.writeTransparent(px(0),0,9,3,[0,220,0]);
  assert.equal(bf.tCount[0],1,'同一透件只保留一个表面');
  assert.equal(bf.tDepth[0*cap],9,'保留最靠前表面');
  // 同一件 id 3 更靠后的表面 z=8.5：直接丢弃
  bf.writeTransparent(px(0),0,8.5,3,[0,10,0]);
  assert.equal(bf.tDepth[0*cap],9,'靠后的重复表面不覆盖');
  // id 4 等深 z=9：零件序号大的排后（原图优先顺序）
  bf.writeTransparent(px(0),0,9,4,[0,0,200]);
  assert.equal(bf.tId[0*cap],3,'等深时序号小者在前');
  assert.equal(bf.tId[0*cap+1],4);
  // id 5 更近 z=10：插到最前
  bf.writeTransparent(px(0),0,10,5,[50,50,50]);
  assert.deepEqual([...bf.tId.slice(0,3)],[5,3,4]);
  assert.deepEqual([...bf.tDepth.slice(0,3)],[10,9,9]);
  // 像素 1：两个透件 z=7(红,id2)、z=6(蓝,id3)，底为不透明 z=2 白
  bf.write(px(1),0,2,1,[255,255,255]);
  bf.writeTransparent(px(1),0,7,2,[200,0,0]);
  bf.writeTransparent(px(1),0,6,3,[0,0,200]);
  assert.deepEqual([...bf.tId.slice(cap,cap+2)],[2,3],'按真实深度由近及远');
  // 合成：白 → 先叠远的蓝(50%) → 再叠近的红(50%)
  bf.compositeTransparent();
  const i1 = px(1)*4;
  const stepBlue = [Math.round(255*.5),Math.round(255*.5),Math.round(255*.5+200*.5)]; // [128,128,228]
  const finalRgb = [Math.round(stepBlue[0]*.5+200*.5),Math.round(stepBlue[1]*.5),Math.round(stepBlue[2]*.5)];
  assert.deepEqual([bf.colors[i1],bf.colors[i1+1],bf.colors[i1+2]],finalRgb,'每件只叠一次且各 50%');
  // 像素 2：无透件，合成后保持不透明底色
  bf.write(px(2),0,3,1,[7,8,9]);
  bf.compositeTransparent();
  assert.deepEqual([bf.colors[8],bf.colors[9],bf.colors[10]],[7,8,9],'无透件像素不变');
  // 像素 3：纯背景 + 透件，透件直接 50% 叠在背景上
  const bg3 = [bf.colors[12],bf.colors[13],bf.colors[14]];
  bf.writeTransparent(px(3),0,1,2,[100,100,100]);
  bf.compositeTransparent();
  const got3 = [bf.colors[12],bf.colors[13],bf.colors[14]];
  const want3 = bg3.map(c=>c*.5+50);
  assert(got3.every((v,k)=>Math.abs(v-want3[k])<=1),'透件叠在背景上仍为 50%');
  console.log('2b 缓冲层去重/排序/等深/50% 叠色/遮挡：通过');
}

// ---------- 3. 同一件多表面去重：每像素每透件只占一个槽（取最靠前表面）----------
{
  const f = draw(['housing']).frame;
  let maxSlots = 0;
  for (let i=0;i<f.tCount.length;i++) {
    maxSlots = Math.max(maxSlots,f.tCount[i]);
    if (f.tCount[i]) {
      const b = i*f.ghostCapacity;
      const ids = [];
      for (let k=0;k<f.tCount[i];k++) ids.push(name(f.tId[b+k]));
      assert.equal(new Set(ids).size,ids.length,'同一透件在一个像素只允许一个槽');
    }
  }
  assert.equal(maxSlots,1,'只有一个透件时每像素槽数不超过 1');
  console.log('3 单件前后壁/分片/剖封面去重：通过');
}

// ---------- 4. 两件透件：按真实远近排序、各叠一次、等深按零件表次序 ----------
{
  // 分解轴测图中 (151,99) 同时落在衬套与套座投影上，且二者均无更近不透明遮挡
  const f = draw(['bushing','housing'],{view:'iso',separation:1}).frame;
  const i = 99*f.width+151;
  const count = f.tCount[i];
  assert(count>=2,'该像素应同时看到两个透件');
  const b = i*f.ghostCapacity;
  const seq = [];
  for (let k=0;k<count;k++) seq.push({id:name(f.tId[b+k]),z:f.tDepth[b+k]});
  // 槽位由近及远
  for (let k=1;k<count;k++) assert(seq[k-1].z>=seq[k].z,'透件槽须按真实深度由近及远');
  assert.deepEqual(seq.map(s=>s.id),['bushing','housing'],'近者为衬套，远者为套座');
  // 各 id 只出现一次
  assert.equal(new Set(seq.map(s=>s.id)).size,count,'每件只叠一次');
  console.log('4 双透件按深度排序、各叠一次：通过',JSON.stringify(seq.map(s=>`${s.id}@${s.z.toFixed(1)}`)));

  // 等深情形：全画面扫描任一存在双槽且深度相等的像素，验证序号小者在前
  let tieChecked = false;
  for (let p=0;p<f.tCount.length && !tieChecked;p++) {
    if (f.tCount[p]<2) continue;
    const bb = p*f.ghostCapacity;
    for (let k=1;k<f.tCount[p];k++) {
      if (f.tDepth[bb+k-1]===f.tDepth[bb+k]) {
        assert(f.tId[bb+k-1]<f.tId[bb+k],'等深时按原图零件序号优先');
        tieChecked = true; break;
      }
    }
  }
  console.log(`5 等深优先顺序：${tieChecked?'找到自然等深并验证':'本视图无自然等深（单元测试 2b 已覆盖等深分支）'}`);
}

// ---------- 6. 被更近不透明面挡住的透件不显色 ----------
{
  // pin 设为透件；中心处 pin 原本就是最近面，仍应显色。
  // 改为把 housing 设透件，pin 保持不透明：中心被不透明 pin 挡住的 housing 不得出现透件槽
  const f = draw(['housing']).frame;
  const i = 160+110*f.width;
  const b = i*f.ghostCapacity;
  const ids = [];
  for (let k=0;k<f.tCount[i];k++) ids.push(name(f.tId[b+k]));
  assert(!ids.includes('housing'),'中心被不透明 pin 遮挡，housing 不得显色');
  // 而套座实体壁处 housing 是最前面，应显色
  assert.equal(f.tCount[120+110*f.width],1);
  assert.equal(name(f.tId[(120+110*f.width)*f.ghostCapacity]),'housing');
  console.log('6 不透明遮挡剔除透件：通过');
}

// ---------- 7. 普通点击 vs Shift 点击 ----------
{
  // housing 透件、pin 不透明的中心：普通选 pin（不透明优先），Shift 选最近透件
  let f = draw(['housing']).frame;
  assert.equal(pickPart(f,parts,160,110),'pin','普通点击优先不透明件');
  assert.equal(pickPart(f,parts,160,110,true),'pin','该点无透件可见，Shift 退回不透明件');

  // pin 透件：中心孔处不透明标识落到后方底座 stand，普通点击优先 stand；Shift 选前方透件 pin
  f = draw(['pin']).frame;
  assert(f.tCount[160+110*f.width]>=1,'中心存在透件 pin 的槽');
  assert.equal(name(f.ids[160+110*f.width]),'stand','不透明标识为后方底座');
  assert.equal(pickPart(f,parts,160,110),'stand','普通点击优先可见不透明件 stand');
  assert.equal(pickPart(f,parts,160,110,true),'pin','Shift 越过不透明件选最近透件 pin');

  // housing 与 bushing 都透（分解轴测的双透件像素）：普通与 Shift 都选最近透件
  const fg = draw(['housing','bushing'],{view:'iso',separation:1}).frame;
  const gi = 99*fg.width+151;
  const nearest = name(fg.tId[gi*fg.ghostCapacity]);
  assert.equal(nearest,'bushing');
  assert.equal(pickPart(fg,parts,151,99),nearest,'全无不透明时普通点击取最近透件');
  assert.equal(pickPart(fg,parts,151,99,true),nearest,'Shift 取最近透件');

  // 只有透件可见的像素（无任何不透明面）：普通点击也选最近透件
  assert.equal(fg.ids[gi],0,'该像素无不透明标识');
  assert.equal(pickPart(fg,parts,151,99),'bushing','仅透件可见时普通点击选最近透件');

  // 交替指认：同一点，housing 不透+pin 透时普通选不透明 stand（pin 让位），Shift 选透件 pin
  f = draw(['pin']).frame;
  const opaqueId = name(f.ids[160+110*f.width]);
  assert.equal(opaqueId,'stand');
  assert.equal(pickPart(f,parts,160,110),opaqueId,'普通点击跟随不透明标识');
  assert.equal(pickPart(f,parts,160,110,true),'pin','Shift 选前方最近透件 pin');

  // 隐藏线不接管：在套座实体壁像素，标识即 housing，两种点击都不得返回背景或其他
  f = draw(['bushing']).frame;
  assert.equal(pickPart(f,parts,120,110),'housing');
  assert.equal(pickPart(f,parts,120,110,true),'housing','该点无透件，Shift 退回不透明 housing');
  console.log('7 普通/Shift 拾取规则：通过');
}

// ---------- 8. 改剖位 / 分解后按新前后关系工作 ----------
{
  const f1 = draw(['housing','pin'],{separation:1,view:'iso'}).frame;
  const f2 = draw(['housing','pin'],{separation:0,view:'iso'}).frame;
  assert.notDeepEqual(Array.from(f1.tDepth),Array.from(f2.tDepth),'分解改变透件深度关系');
  const f3 = draw(['housing','pin'],{offset:40}).frame;
  assert(f3.tCount.some(n=>n>0),'改剖位后透件仍参与显示');
  // 每个透件像素的槽依旧按深度有序
  for (let p=0;p<f1.tCount.length;p++) {
    if (f1.tCount[p]<2) continue;
    const bb=p*f1.ghostCapacity;
    for (let k=1;k<f1.tCount[p];k++) assert(f1.tDepth[bb+k-1]>=f1.tDepth[bb+k]);
  }
  console.log('8 剖位/分解后重算前后关系：通过');
}

// ---------- 9. 清除所有透件：画面与点选原样恢复 ----------
{
  const studio = createStudio();
  changeGhost(studio,'housing',true);
  changeGhost(studio,'pin',true);
  assert.equal(studio.ghost.size,2);
  const withGhost = drawAssembly(parts,{...base,ghost:new Set(studio.ghost)},320,220);
  clearGhost(studio);
  assert.equal(studio.ghost.size,0);
  const cleared = drawAssembly(parts,{...base,ghost:new Set(studio.ghost)},320,220);
  const original = drawAssembly(parts,base,320,220);
  assert.deepEqual(Array.from(cleared.frame.colors),Array.from(original.frame.colors),'清除后颜色恢复原图');
  assert.deepEqual(Array.from(cleared.frame.ids),Array.from(original.frame.ids),'清除后标识恢复原图');
  assert.equal(cleared.frame.tCount,undefined,'清除后不再分配透件槽');
  assert.notDeepEqual(Array.from(withGhost.frame.colors),Array.from(original.frame.colors),'透件期间画面确实不同');
  assert.equal(pickPart(cleared.frame,parts,160,110),'pin');
  console.log('9 清除透件原样恢复：通过');
}

console.log('\n全部透件规则验证通过');
