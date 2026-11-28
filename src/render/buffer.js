export function frameBuffer(width,height) {
  const depth = new Float32Array(width*height).fill(-Infinity);
  const ids = new Uint16Array(width*height);
  const colors = new Uint8ClampedArray(width*height*4);
  const background = [21,30,33,255], line = [29,40,43,255];
  for (let y=0;y<height;y++) for (let x=0;x<width;x++) {
    colors.set(x%24===0 || y%24===0 ? line : background,(x+y*width)*4);
  }
  return {width,height,depth,ids,colors,write(x,y,z,id,rgb) {
    const i = x+y*width;
    if (z < depth[i]) return;
    depth[i] = z;
    ids[i] = id;
    colors[i*4] = rgb[0]; colors[i*4+1] = rgb[1]; colors[i*4+2] = rgb[2];
  }};
}
