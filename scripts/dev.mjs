// `npm run dev`: start the API server and the Vite dev server together.
import { spawn } from 'node:child_process';

const port = process.env.PORT ?? '3001';
const env = { ...process.env, PORT: port };
const run = (cmd, args) => spawn(cmd, args, { stdio: 'inherit', env, shell: process.platform === 'win32' });

const server = run(process.execPath, ['server/index.js']);
const vite = run('npx', ['vite']);
const stop = () => { server.kill(); vite.kill(); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
for (const child of [server, vite]) child.on('exit', (code) => { stop(); process.exit(code ?? 0); });
