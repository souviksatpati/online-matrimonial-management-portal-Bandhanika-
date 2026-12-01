import { spawn } from 'child_process';
import path from 'path';

console.log('\n🚀 Starting Bandhanika Portal (Server + Client)...\n');

const isWin = process.platform === 'win32';
const npxCmd = isWin ? 'npx.cmd' : 'npx';

const rootDir = process.cwd();

const server = spawn(npxCmd, ['tsx', 'watch', 'src/server.ts'], {
  cwd: path.join(rootDir, 'server'),
  stdio: ['ignore', 'inherit', 'inherit'],
  shell: true,
});

const client = spawn(npxCmd, ['vite', '--host', '0.0.0.0'], {
  cwd: path.join(rootDir, 'client'),
  stdio: ['ignore', 'inherit', 'inherit'],
  shell: true,
});

function cleanup() {
  try { server.kill(); } catch {}
  try { client.kill(); } catch {}
  process.exit();
}

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
