export function downloadCanvas(canvas, suffix) {
  return new Promise((resolve,reject) => canvas.toBlob(blob => {
    if (!blob) {reject(new Error('PNG 编码失败'));return;}
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `section-${suffix}.png`; a.click();
    setTimeout(() => URL.revokeObjectURL(url),30000);
    resolve();
  },'image/png'));
}
