// Cifra el radar inicial para poder guardarlo en el repositorio, que es público.
//
//   node scripts/radar_semilla.mjs radar-semilla.json
//
// Escribe content/radar-semilla.enc (gzip + AES-256-GCM) e imprime una clave nueva.
// Esa clave va en la variable RADAR_CLAVE de Railway. Sin la clave, el archivo no se
// puede leer. La intranet lo usa solo la primera vez que arranca sin radar.json.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const entrada = process.argv[2];
if (!entrada) {
  console.error('Uso: node scripts/radar_semilla.mjs radar-semilla.json');
  process.exit(1);
}
const datos = JSON.parse(fs.readFileSync(entrada, 'utf8'));
if (!Array.isArray(datos.novedades) || !Array.isArray(datos.acciones)) {
  console.error('El JSON debe tener las listas "novedades" y "acciones".');
  process.exit(1);
}
const clave = crypto.randomBytes(32);
const iv = crypto.randomBytes(12);
const c = crypto.createCipheriv('aes-256-gcm', clave, iv);
const cifrado = Buffer.concat([c.update(zlib.gzipSync(Buffer.from(JSON.stringify(datos)), { level: 9 })), c.final()]);
const salida = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'content', 'radar-semilla.enc');
fs.writeFileSync(salida, Buffer.concat([iv, c.getAuthTag(), cifrado]).toString('base64') + '\n');
console.error(`${datos.novedades.length} novedades y ${datos.acciones.length} acciones en content/radar-semilla.enc`);
console.log(clave.toString('base64url'));
