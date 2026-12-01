// Cifra datos del radar para poder guardarlos en el repositorio, que es público.
//
//   node scripts/radar_semilla.mjs radar-semilla.json                   radar inicial
//   RADAR_CLAVE=... node scripts/radar_semilla.mjs nuevas.json agregar  suma a un radar que ya existe
//
// Escribe content/radar-semilla.enc o content/radar-agregar.enc (gzip + AES-256-GCM).
// Con RADAR_CLAVE en el entorno usa esa clave; si no, crea una nueva y la imprime: esa va
// en la variable RADAR_CLAVE de Railway. Sin la clave, los archivos no se pueden leer.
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
const destino = process.argv[3] === 'agregar' ? 'radar-agregar.enc' : 'radar-semilla.enc';
const dada = process.env.RADAR_CLAVE?.trim();
const clave = dada ? Buffer.from(dada, 'base64url') : crypto.randomBytes(32);
if (clave.length !== 32) {
  console.error('RADAR_CLAVE no tiene el largo correcto.');
  process.exit(1);
}
const iv = crypto.randomBytes(12);
const c = crypto.createCipheriv('aes-256-gcm', clave, iv);
const cifrado = Buffer.concat([c.update(zlib.gzipSync(Buffer.from(JSON.stringify(datos)), { level: 9 })), c.final()]);
const salida = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'content', destino);
fs.writeFileSync(salida, Buffer.concat([iv, c.getAuthTag(), cifrado]).toString('base64') + '\n');
console.error(`${datos.novedades.length} novedades y ${datos.acciones.length} acciones en content/${destino}`);
if (!dada) console.log(clave.toString('base64url'));
