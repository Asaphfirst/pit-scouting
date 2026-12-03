// Makes the two app icons (a white P on navy) with no extra libraries.
import fs from 'node:fs';
import zlib from 'node:zlib';
function png(size) {
  const px = Buffer.alloc(size * (size * 3 + 1));
  const navy = [0x00, 0x2f, 0x67], white = [255, 255, 255];
  const u = size / 20;
  const inRect = (x, y, x0, y0, x1, y1) => x >= x0 * u && x < x1 * u && y >= y0 * u && y < y1 * u;
  for (let y = 0; y < size; y++) {
    px[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      // stem, top bar, middle bar, right side of the bowl
      const on = inRect(x, y, 6, 4, 9, 16) || inRect(x, y, 6, 4, 14, 7) || inRect(x, y, 6, 9, 14, 12) || inRect(x, y, 11, 4, 14, 12);
      const c = on ? white : navy;
      const o = y * (size * 3 + 1) + 1 + x * 3;
      px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2];
    }
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(px)), chunk('IEND', Buffer.alloc(0))]);
}
fs.writeFileSync('public/icon-192.png', png(192));
fs.writeFileSync('public/icon-512.png', png(512));
console.log('icons made');
