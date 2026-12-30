import type { AppDataset } from '../types';

const MAGIC = new Uint8Array([0x4c, 0x48, 0x44, 0x31]); // "LHD1"
const PBKDF2_ITERATIONS = 150000;

async function gunzip(bytes: Uint8Array): Promise<string> {
  const ds = new DecompressionStream('gzip');
  const writer = ds.writable.getWriter();
  writer.write(bytes as unknown as BufferSource);
  writer.close();

  const reader = ds.readable.getReader();
  const chunks: Uint8Array[] = [];
  let totalLen = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    totalLen += value.length;
  }

  const out = new Uint8Array(totalLen);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return new TextDecoder('utf-8').decode(out);
}

export async function decryptDatasetBinary(
  buffer: ArrayBuffer,
  passphrase: string,
): Promise<AppDataset> {
  const bytes = new Uint8Array(buffer);
  if (bytes.length < 4 + 16 + 12 + 16) {
    throw new Error('加密数据包格式损坏');
  }

  for (let i = 0; i < 4; i++) {
    if (bytes[i] !== MAGIC[i]) {
      throw new Error('加密数据包标识不匹配');
    }
  }

  const salt = bytes.slice(4, 20);
  const iv = bytes.slice(20, 32);
  const ciphertext = bytes.slice(32);

  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase.trim()),
    'PBKDF2',
    false,
    ['deriveKey'],
  );

  const aesKey = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt'],
  );

  let plainGzipBuf: ArrayBuffer;
  try {
    plainGzipBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      aesKey,
      ciphertext,
    );
  } catch {
    throw new Error('访问口令不正确，请重新输入');
  }

  const jsonText = await gunzip(new Uint8Array(plainGzipBuf));
  const parsed = JSON.parse(jsonText) as AppDataset;
  if (!parsed || !Array.isArray(parsed.artists)) {
    throw new Error('解密后的数据结构异常');
  }
  return parsed;
}
