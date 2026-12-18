const connections = [];
async function connect(wsUrl) {
  const socket = new WebSocket(wsUrl);
  connections.push(socket);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let id = 0;
  const waiting = new Map(), listeners = new Map();
  socket.onmessage = ({ data }) => {
    const event = JSON.parse(data);
    if (event.id) { const fn = waiting.get(event.id); waiting.delete(event.id); fn?.(event); }
    else listeners.get(event.method)?.(event.params);
  };
  return {
    on: (name, fn) => listeners.set(name, fn),
    send: (method, params = {}) => new Promise((resolve, reject) => {
      const request = ++id;
      const timeout = setTimeout(() => { waiting.delete(request); reject(Error('Timeout: ' + method)); }, method === 'Page.navigate' ? 240000 : 120000);
      waiting.set(request, (event) => { clearTimeout(timeout); event.error ? reject(Error(event.error.message)) : resolve(event.result); });
      socket.send(JSON.stringify({ id: request, method, params }));
    }),
  };
}
export { connect, connections };
