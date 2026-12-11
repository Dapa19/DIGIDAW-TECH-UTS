const { spawn } = require('node:child_process');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const renderer = spawn(process.execPath, [path.join(root, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', '5174', '--strictPort'], { cwd: root, stdio: 'inherit' });
let electron;
let shuttingDown = false;

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  renderer.kill();
  if (electron && !electron.killed) electron.kill();
  process.exit(code);
}

async function waitForRenderer() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch('http://127.0.0.1:5174');
      if (response.ok) return;
    } catch { /* Vite belum siap */ }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('Vite tidak siap pada http://127.0.0.1:5174');
}

renderer.once('exit', (code) => shutdown(code || 0));
process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

waitForRenderer().then(() => {
  const electronBin = require('electron');
  const electronEnv = { ...process.env };
  delete electronEnv.ELECTRON_RUN_AS_NODE;
  electron = spawn(electronBin, ['.'], { cwd: root, stdio: 'inherit', env: electronEnv });
  electron.once('exit', (code) => shutdown(code || 0));
}).catch((error) => {
  console.error(error.message);
  shutdown(1);
});
