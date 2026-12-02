export function frameBuffer(width,height,ghostCapacity=0) {
  const pixels = width*height;
  const depth = new Float32Array(pixels).fill(-Infinity);
  const ids = new Uint16Array(pixels);
  const colors = new Uint8ClampedArray(pixels*4);
  const background = [21,30,33,255], line = [29,40,43,255];
  for (let y=0;y<height;y++) for (let x=0;x<width;x++) {
    colors.set(x%24===0 || y%24===0 ? line : background,(x+y*width)*4);
  }
  const frame = {width,height,depth,ids,colors,ghostCapacity,
    write(x,y,z,id,rgb) {
      const i = x+y*width;
      if (z < depth[i]) return;
      depth[i] = z;
      ids[i] = id;
      colors[i*4] = rgb[0]; colors[i*4+1] = rgb[1]; colors[i*4+2] = rgb[2];
    }};
  if (ghostCapacity>0) {
    // 每个像素一组透件槽位：槽位 0 为最近透件，按深度由近及远排列
    const tCount = new Uint8Array(pixels);
    const tDepth = new Float32Array(pixels*ghostCapacity);
    const tId = new Uint16Array(pixels*ghostCapacity);
    const tColor = new Uint32Array(pixels*ghostCapacity);
    Object.assign(frame,{tCount,tDepth,tId,tColor,
      writeTransparent(x,y,z,id,rgb) {
        const i = x+y*width;
        // 被更近的不透明面挡住的透件不显色
        if (z < depth[i]) return;
        const base = i*ghostCapacity;
        let count = tCount[i], k = 0;
        // 同一透件在该像素只保留最靠前的可见表面（前后壁/三角分片/剖封面对齐去重）
        for (;k<count;k++) if (tId[base+k] === id) break;
        if (k<count) {
          // 已存表面更近或等近时，新的靠后表面直接丢弃
          if (z <= tDepth[base+k]) return;
          for (let m=k;m<count;m++) {
            tDepth[base+m] = tDepth[base+m+1];
            tId[base+m] = tId[base+m+1];
            tColor[base+m] = tColor[base+m+1];
          }
          count--;
        }
        // 由近及远插入；完全等深时零件序号小者（原图优先顺序）排在前
        let p = 0;
        for (;p<count;p++) {
          const d = tDepth[base+p];
          if (d<z || (d===z && tId[base+p]>id)) break;
        }
        if (count === ghostCapacity) {
          if (p === ghostCapacity) return;
          count = ghostCapacity-1;
        }
        for (let m=count;m>p;m--) {
          tDepth[base+m] = tDepth[base+m-1];
          tId[base+m] = tId[base+m-1];
          tColor[base+m] = tColor[base+m-1];
        }
        tDepth[base+p] = z;
        tId[base+p] = id;
        tColor[base+p] = rgb[0] | (rgb[1]<<8) | (rgb[2]<<16);
        tCount[i] = count+1;
      },
      compositeTransparent() {
        for (let i=0;i<pixels;i++) {
          const count = tCount[i];
          if (!count) continue;
          const base = i*ghostCapacity, idx = i*4;
          let r = colors[idx], g = colors[idx+1], b = colors[idx+2];
          // 由后向前，每个透件只叠一次 50%
          for (let k=count-1;k>=0;k--) {
            const packed = tColor[base+k];
            r = r*.5 + (packed & 255)*.5;
            g = g*.5 + ((packed>>8) & 255)*.5;
            b = b*.5 + ((packed>>16) & 255)*.5;
          }
          colors[idx] = r; colors[idx+1] = g; colors[idx+2] = b;
        }
      }});
  }
  return frame;
}
