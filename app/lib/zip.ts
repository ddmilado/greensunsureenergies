// Minimal ZIP writer (stored, no compression) for admin downloads.
// Server-only utility: builds a .zip archive in memory from named files.
// Stored method keeps this dependency-free and auditable; financing
// documents are already-compressed formats (PDF/JPEG/PNG) so compression
// would gain little.

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export type ZipEntry = { name: string; data: Uint8Array };

export function createZip(entries: ZipEntry[]): Uint8Array {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;

  const push = (chunk: Uint8Array) => {
    chunks.push(chunk);
    offset += chunk.length;
  };
  const u16 = (v: number) => {
    const b = new Uint8Array(2);
    new DataView(b.buffer).setUint16(0, v, true);
    return b;
  };
  const u32 = (v: number) => {
    const b = new Uint8Array(4);
    new DataView(b.buffer).setUint32(0, v >>> 0, true);
    return b;
  };

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const crc = crc32(entry.data);
    const size = entry.data.length;
    const localOffset = offset;

    // Local file header (store method, no data descriptor, UTF-8 flag).
    push(u32(0x04034b50));
    push(u16(20)); // version needed
    push(u16(0x0800)); // UTF-8 filename flag
    push(u16(0)); // method: store
    push(u16(0)); // mod time
    push(u16(0)); // mod date
    push(u32(crc));
    push(u32(size)); // compressed size (stored = same)
    push(u32(size)); // uncompressed size
    push(u16(nameBytes.length));
    push(u16(0)); // extra field length
    push(nameBytes);
    push(entry.data);

    // Central directory record.
    const rec: Uint8Array[] = [];
    const recPush = (c: Uint8Array) => rec.push(c);
    recPush(u32(0x02014b50));
    recPush(u16(20)); // version made by
    recPush(u16(20)); // version needed
    recPush(u16(0x0800));
    recPush(u16(0));
    recPush(u16(0));
    recPush(u16(0));
    recPush(u32(crc));
    recPush(u32(size));
    recPush(u32(size));
    recPush(u16(nameBytes.length));
    recPush(u16(0)); // extra
    recPush(u16(0)); // comment
    recPush(u16(0)); // disk number
    recPush(u16(0)); // internal attrs
    recPush(u32(0)); // external attrs
    recPush(u32(localOffset));
    recPush(nameBytes);
    central.push(Buffer.concat(rec));
  }

  const centralStart = offset;
  let centralSize = 0;
  for (const rec of central) {
    push(rec);
    centralSize += rec.length;
  }

  // End of central directory.
  push(u32(0x06054b50));
  push(u16(0));
  push(u16(0));
  push(u16(entries.length));
  push(u16(entries.length));
  push(u32(centralSize));
  push(u32(centralStart));
  push(u16(0));

  return Buffer.concat(chunks);
}
