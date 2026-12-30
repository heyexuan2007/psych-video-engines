// 把捏好的形状算成网格，存进 mesh/*.bin：[顶点数, 索引数] + 位置 + 法线 + 索引
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), u = f => pathToFileURL(path.join(R, f)).href;
const { mesh } = await import(u('sdf.js')), { PARTS } = await import(u('shapes.js')); fs.mkdirSync(path.join(R, 'mesh'), { recursive: true });
const only = process.argv.slice(2);
for (const [k, [f, lo, hi, c]] of Object.entries(PARTS)) { if (only.length && !only.includes(k)) continue; const t = Date.now(), m = mesh(f, lo, hi, c), nv = m.P.length / 3; fs.writeFileSync(path.join(R, 'mesh', k + '.bin'), Buffer.concat([new Uint32Array([nv, m.I.length]), m.P, m.N, m.I].map(a => Buffer.from(a.buffer, a.byteOffset, a.byteLength)))); console.log(k, nv, 'verts', m.I.length / 3, 'tris', Date.now() - t + 'ms'); }
