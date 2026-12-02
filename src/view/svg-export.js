// SVG 线图导出：1 个用户单位即 1 毫米，打印为实际尺寸时标尺与实物等长。
// 图中只含矢量描边，无底色、无材质填充、无像素图；实虚分法与屏幕实线模式
// 来自同一份毫米空间线稿，文件独立打开后保持一致。
const INK = '#1d3034';
const STROKE = 0.25; // mm，工程细线
const DASH = '2 1.4'; // mm

function pathData(linework,style) {
  return linework
    .filter(seg => seg.style===style)
    .map(seg => `M${seg.a[0].toFixed(3)} ${(-seg.a[1]).toFixed(3)}L${seg.b[0].toFixed(3)} ${(-seg.b[1]).toFixed(3)}`)
    .join('');
}

export function buildSvg(linework,framing) {
  const {width,height,scale,pan} = framing;
  // 取景框的毫米边界，导出当时的取景即裁边。
  const halfW = width/(2*scale), halfH = height/(2*scale);
  const minX = -pan[0]/scale-halfW;
  const maxX = -pan[0]/scale+halfW;
  const minY = pan[1]/scale-halfH;
  const maxY = pan[1]/scale+halfH;
  const sheetW = width/scale; // mm
  const sheetH = height/scale; // mm
  const solid = pathData(linework,'solid');
  const dashed = pathData(linework,'dashed');
  const margin = 6;
  const barY = -minY-margin; // 屏幕底边翻到 SVG 坐标后的位置
  const barX = minX+margin;
  const textY = barY-2.2;
  const clip = `<clipPath id="sheetclip"><rect x="${minX.toFixed(3)}" y="${(-maxY).toFixed(3)}" width="${sheetW.toFixed(3)}" height="${sheetH.toFixed(3)}"/></clipPath>`;
  return `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${sheetW.toFixed(3)}mm" height="${sheetH.toFixed(3)}mm" viewBox="${minX.toFixed(3)} ${(-maxY).toFixed(3)} ${sheetW.toFixed(3)} ${sheetH.toFixed(3)}">
${clip}
<g fill="none" stroke="${INK}" stroke-width="${STROKE}" stroke-linecap="round" stroke-linejoin="round" clip-path="url(#sheetclip)">
<path d="${solid}"/>${dashed ? `\n<path d="${dashed}" stroke-dasharray="${DASH}"/>` : ''}
</g>
<g stroke="${INK}" stroke-width="${STROKE}" fill="none">
<path d="M${barX.toFixed(3)} ${(barY-1.5).toFixed(3)}L${barX.toFixed(3)} ${barY.toFixed(3)}L${(barX+10).toFixed(3)} ${barY.toFixed(3)}L${(barX+10).toFixed(3)} ${(barY-1.5).toFixed(3)}"/>
</g>
<text x="${barX.toFixed(3)}" y="${textY.toFixed(3)}" font-family="sans-serif" font-size="3" fill="${INK}" stroke="none">10 mm</text>
</svg>`;
}

export function downloadSvg(linework,framing,suffix) {
  const svg = buildSvg(linework,framing);
  const blob = new Blob([svg],{type:'image/svg+xml'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `section-${suffix}.svg`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url),30000);
}
