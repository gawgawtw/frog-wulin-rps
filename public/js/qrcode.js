// 輕量零依賴 QR Code SVG 生成器（支援 Byte Mode Version 1~6, ECC Level L，足以編碼 100+ 字元房間連結）
// 改編自標準 QR Code ISO/IEC 18004 規範，專為手機掃碼進房設計

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return EXP[LOG[a] + LOG[b]];
}

function rsGeneratorPoly(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], EXP[i]);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data, ecLen) {
  const gen = rsGeneratorPoly(ecLen);
  const res = new Uint8Array(data.length + ecLen);
  res.set(data, 0);
  for (let i = 0; i < data.length; i++) {
    const factor = res[i];
    if (factor !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], factor);
      }
    }
  }
  return res.slice(data.length);
}

// Version 1..6 (ECC L): [size, dataBytes, ecBytesPerBlock, blocks, alignPositions]
const VERSION_TABLE = [
  null,
  { size: 21, data: 19,  ec: 7,  blocks: 1, align: [] },
  { size: 25, data: 34,  ec: 10, blocks: 1, align: [6, 18] },
  { size: 29, data: 55,  ec: 15, blocks: 1, align: [6, 22] },
  { size: 33, data: 80,  ec: 20, blocks: 1, align: [6, 26] },
  { size: 37, data: 108, ec: 26, blocks: 1, align: [6, 30] },
  { size: 41, data: 136, ec: 18, blocks: 2, align: [6, 34] },
];

function buildMatrix(text) {
  const bytes = new TextEncoder().encode(text);
  let ver = 1;
  while (ver <= 6 && bytes.length + 2 > VERSION_TABLE[ver].data) ver++;
  if (ver > 6) return null;

  const spec = VERSION_TABLE[ver];
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);
  const maxBits = spec.data * 8;
  pushBits(0, Math.min(4, maxBits - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);

  const dataBytes = [];
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let j = 0; j < 8; j++) val = (val << 1) | bits[i + j];
    dataBytes.push(val);
  }
  let padToggle = 0;
  while (dataBytes.length < spec.data) {
    dataBytes.push(padToggle === 0 ? 0xec : 0x11);
    padToggle ^= 1;
  }

  // Split blocks & compute ECC
  const blockDataLen = Math.floor(spec.data / spec.blocks);
  const dataBlocks = [];
  const ecBlocks = [];
  for (let b = 0; b < spec.blocks; b++) {
    const slice = dataBytes.slice(b * blockDataLen, (b + 1) * blockDataLen);
    dataBlocks.push(slice);
    ecBlocks.push(Array.from(rsEncode(slice, spec.ec)));
  }

  const codewords = [];
  for (let i = 0; i < blockDataLen; i++) {
    for (let b = 0; b < spec.blocks; b++) codewords.push(dataBlocks[b][i]);
  }
  for (let i = 0; i < spec.ec; i++) {
    for (let b = 0; b < spec.blocks; b++) codewords.push(ecBlocks[b][i]);
  }

  const size = spec.size;
  const mod = Array.from({ length: size }, () => new Int8Array(size)); // 0 empty, 1 dark, -1 light
  const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

  const setFunc = (r, c, dark) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    mod[r][c] = dark ? 1 : -1;
    isFunc[r][c] = 1;
  };

  const drawFinder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr;
        const c = c0 + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const dark =
          (dr >= 0 && dr <= 6 && (dc === 0 || dc === 6)) ||
          (dc >= 0 && dc <= 6 && (dr === 0 || dr === 6)) ||
          (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4);
        setFunc(r, c, dark);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  // Alignment patterns
  for (const r of spec.align) {
    for (const c of spec.align) {
      if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setFunc(r + dr, c + dc, dark);
        }
      }
    }
  }

  // Reserve format info & dark module
  for (let i = 0; i < 9; i++) {
    if (!isFunc[8][i]) setFunc(8, i, false);
    if (!isFunc[i][8]) setFunc(i, 8, false);
  }
  for (let i = 0; i < 8; i++) {
    setFunc(8, size - 1 - i, false);
    setFunc(size - 1 - i, 8, false);
  }
  setFunc(size - 8, 8, true);

  // Place data bits (mask 0: (r + c) % 2 === 0)
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = right - dx;
        if (isFunc[r][c]) continue;
        let bit = 0;
        if (bitIdx < totalBits) {
          bit = (codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
          bitIdx++;
        }
        const maskedBit = ((r + c) % 2 === 0) ? (bit ^ 1) : bit;
        mod[r][c] = maskedBit ? 1 : -1;
      }
    }
    upward = !upward;
  }

  // Format bits for ECC L (01) + Mask 0 (000) -> 01000 -> BCH + XOR 0x5412 => 0x77c4 (15 bits)
  const formatBits = 0x77c4;
  for (let i = 0; i < 6; i++) setFunc(8, i, ((formatBits >> (14 - i)) & 1) === 1);
  setFunc(8, 7, ((formatBits >> 8) & 1) === 1);
  setFunc(8, 8, ((formatBits >> 7) & 1) === 1);
  setFunc(7, 8, ((formatBits >> 6) & 1) === 1);
  for (let i = 0; i < 6; i++) setFunc(5 - i, 8, ((formatBits >> (5 - i)) & 1) === 1);

  for (let i = 0; i < 8; i++) setFunc(8, size - 1 - i, ((formatBits >> i) & 1) === 1);
  for (let i = 0; i < 7; i++) setFunc(size - 7 + i, 8, ((formatBits >> (14 - i)) & 1) === 1);

  return { size, mod };
}

export function renderQRCodeSVG(text, pixelSize = 148) {
  const qr = buildMatrix(text);
  if (!qr) return '';
  const { size, mod } = qr;
  const quiet = 2;
  const total = size + quiet * 2;
  let rects = '';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (mod[r][c] === 1) {
        rects += `<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1" fill="#090d1f"/>`;
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${pixelSize}" height="${pixelSize}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" rx="2" fill="#f8fafc"/>${rects}</svg>`;
}
