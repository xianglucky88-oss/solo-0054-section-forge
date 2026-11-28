export function frameQueue(render) {
  let ticket;
  function flush() {
    if (ticket!==undefined) cancelAnimationFrame(ticket);
    ticket = undefined;
    render();
  }
  return {flush, schedule() {
    if (ticket===undefined) ticket = requestAnimationFrame(flush);
  }};
}
