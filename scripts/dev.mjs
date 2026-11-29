// `npm run dev`: start the API server and the Vite dev server together.
// No shell is used, so paths with spaces (e.g. C:\Program Files\nodejs) work on Windows.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const port = process.env.PORT ?? '3001';
const env = { ...process.env, PORT: port };
const run = (args) => spawn(process.execPath, args, { stdio: 'inherit', env });

const viteBin = require.resolve('vite/bin/vite.js');
const server = run(['server/index.js']);
const vite = run([viteBin]);
const stop = () => { server.kill(); vite.kill(); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
for (const child of [server, vite]) child.on('exit', (code) => { stop(); process.exit(code ?? 0); });
