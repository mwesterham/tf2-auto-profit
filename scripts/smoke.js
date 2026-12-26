const { spawn } = require('child_process');
const port = process.env.PORT || '3000';
const base = `http://127.0.0.1:${port}`;
const server = spawn('node', ['server.js'], {
  env: { ...process.env, PORT: port }, stdio: ['ignore', 'inherit', 'inherit'] });
let exited = false;
server.on('exit', (code) => { exited = true; console.error('server exited', code); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitUp() {
  for (let i = 0; i < 60; i++) {
    if (exited) throw new Error('server exited before listening');
    try { await fetch(base + '/', { redirect: 'manual' }); return; } catch { await sleep(500); }
  }
  throw new Error('server did not answer within 30s');
}
(async () => {
  try {
    await waitUp();
    const r = await fetch(base + '/', { redirect: 'manual' });
    if (r.status < 300 || r.status > 399 || !(r.headers.get('location') || '').includes('/index.htm'))
      throw new Error(`GET / expected redirect to /index.htm, got ${r.status}`);
    const p = await fetch(base + '/index.htm');
    const body = await p.text();
    if (p.status !== 200) throw new Error(`GET /index.htm expected 200, got ${p.status}`);
    if (!body.includes('<title>Backpack checker</title>')) throw new Error('title missing');
    console.log('smoke OK');
  } catch (e) { console.error('smoke FAILED:', e.message); process.exitCode = 1; }
  finally { server.kill(); }
})();
