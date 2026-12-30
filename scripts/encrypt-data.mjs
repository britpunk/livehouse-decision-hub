import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';

const MAGIC = Buffer.from('LHD1', 'ascii');
const PBKDF2_ITERATIONS = 150000;

const [, , inputPath, passphrase, outputPathArg] = process.argv;

if (!inputPath || !passphrase) {
  console.error('Usage: node scripts/encrypt-data.mjs <input.json> <passphrase> [output.bin]');
  process.exit(1);
}

const outPath = outputPathArg || path.resolve('public/data.enc.bin');
const rawJson = fs.readFileSync(inputPath, 'utf8');
// Validate JSON
const parsed = JSON.parse(rawJson);
if (!Array.isArray(parsed.artists)) {
  console.error('Invalid dataset: missing artists[]');
  process.exit(1);
}

const gzipped = zlib.gzipSync(Buffer.from(rawJson, 'utf8'), { level: 9 });
const salt = crypto.randomBytes(16);
const iv = crypto.randomBytes(12);
const key = crypto.pbkdf2Sync(passphrase.trim(), salt, PBKDF2_ITERATIONS, 32, 'sha256');

const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
const encrypted = Buffer.concat([cipher.update(gzipped), cipher.final()]);
const authTag = cipher.getAuthTag();

// Web Crypto AES-GCM expects ciphertext || authTag (16 bytes)
const output = Buffer.concat([MAGIC, salt, iv, encrypted, authTag]);

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, output);

console.log(
  `Encrypted ${parsed.artists.length} artists, ${parsed.predictions?.length ?? 0} predictions, ${parsed.requests?.length ?? 0} requests -> ${outPath} (${(output.length / 1024).toFixed(1)} KB)`,
);
