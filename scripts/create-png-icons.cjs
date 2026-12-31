const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// Create PNG buffer from RGBA pixels
function createPNG(width, height, getPixelRGBA) {
  const bytesPerPixel = 4;
  const scanlineLength = 1 + width * bytesPerPixel;
  const rawData = Buffer.alloc(scanlineLength * height);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * scanlineLength;
    rawData[rowOffset] = 0; // Filter type 0 (None)
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = getPixelRGBA(x, y, width, height);
      const pxOffset = rowOffset + 1 + x * bytesPerPixel;
      rawData[pxOffset] = r;
      rawData[pxOffset + 1] = g;
      rawData[pxOffset + 2] = b;
      rawData[pxOffset + 3] = a;
    }
  }

  const deflated = zlib.deflateSync(rawData);

  function chunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const crcBuf = Buffer.alloc(4);
    
    // CRC calculation
    const crc = crc32(Buffer.concat([typeBuf, data]));
    crcBuf.writeUInt32BE(crc >>> 0, 0);
    return Buffer.concat([len, typeBuf, data, crcBuf]);
  }

  // Simple CRC32
  function crc32(buf) {
    let c = ~0;
    for (let i = 0; i < buf.length; i++) {
      c ^= buf[i];
      for (let j = 0; j < 8; j++) {
        c = (c >>> 1) ^ (0xEDB88320 & -(c & 1));
      }
    }
    return ~c;
  }

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // Bit depth
  ihdrData[9] = 6; // Color type RGBA
  ihdrData[10] = 0; // Compression
  ihdrData[11] = 0; // Filter
  ihdrData[12] = 0; // Interlace

  const ihdr = chunk('IHDR', ihdrData);
  const idat = chunk('IDAT', deflated);
  const iend = chunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdr, idat, iend]);
}

// Vintage Dollhouse Palette: Petal Glaze #EA9CAF (234, 156, 175), Dusty Orchid #D56989 (213, 105, 137), Sorbet Stem #C2DC80 (194, 220, 128), Background #F3EEF1 (243, 238, 241)
function vintageDollIconPixel(x, y, w, h) {
  const nx = (x / w) * 2 - 1;
  const ny = (y / h) * 2 - 1;
  const dist = Math.sqrt(nx * nx + ny * ny);

  // Rounded squircle background
  const p = 4;
  const squircle = Math.pow(Math.abs(nx), p) + Math.pow(Math.abs(ny), p);
  
  if (squircle > 0.95) {
    return [0, 0, 0, 0]; // Transparent outside corner
  }

  // Soft gradient background #FDE8EF to #F3EEF1
  let r = 243 + Math.floor((1 - ny) * 5);
  let g = 238 + Math.floor((1 - nx) * 5);
  let b = 241;
  
  // Inner white pearl circle
  if (dist < 0.75) {
    r = 255;
    g = 253;
    b = 250;
  }
  // Dotted ribbon ring
  if (dist >= 0.72 && dist <= 0.76) {
    const angle = Math.atan2(ny, nx);
    if (Math.sin(angle * 24) > 0) {
      r = 234; g = 156; b = 175; // #EA9CAF
    }
  }

  // Central Ribbon Bow
  // Top Bow knots
  const bx = nx * 1.5;
  const by = (ny + 0.2) * 1.5;
  const bowDist1 = Math.sqrt((bx + 0.35)*(bx + 0.35) + by*by);
  const bowDist2 = Math.sqrt((bx - 0.35)*(bx - 0.35) + by*by);

  if (bowDist1 < 0.28 || bowDist2 < 0.28) {
    r = 234; g = 156; b = 175; // Petal Glaze
  }
  // Center knot
  const knotDist = Math.sqrt(bx*bx + by*by);
  if (knotDist < 0.12) {
    r = 213; g = 105; b = 137; // Dusty Orchid
  }

  // Dumbbell bar below
  const dy = ny - 0.35;
  if (Math.abs(dy) < 0.05 && Math.abs(nx) < 0.5) {
    r = 213; g = 105; b = 137;
  }
  // Dumbbell weights
  if (Math.abs(dy) < 0.18 && (Math.abs(nx + 0.45) < 0.09 || Math.abs(nx - 0.45) < 0.09)) {
    r = 234; g = 156; b = 175;
  }
  // Green leaves
  if (Math.abs(dy + 0.08) < 0.06 && (Math.abs(nx + 0.2) < 0.06 || Math.abs(nx - 0.2) < 0.06)) {
    r = 194; g = 220; b = 128; // Sorbet Stem
  }

  return [Math.min(255, r), Math.min(255, g), Math.min(255, b), 255];
}

const publicDir = path.join(__dirname, '..', 'public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

console.log('Generating PWA compliant PNG icons...');
const icon192 = createPNG(192, 192, vintageDollIconPixel);
fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), icon192);

const icon512 = createPNG(512, 512, vintageDollIconPixel);
fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), icon512);
fs.writeFileSync(path.join(publicDir, 'pwa-maskable-512x512.png'), icon512);
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), icon192);
fs.writeFileSync(path.join(publicDir, 'favicon.ico'), icon192);

console.log('Successfully generated all PWA icons!');
