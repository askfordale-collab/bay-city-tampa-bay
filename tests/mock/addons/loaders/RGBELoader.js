// Minimal Radiance .hdr reader for tests: flat and new-style RLE scanlines.
export class RGBELoader {
  setDataType() { return this; }
  parse(buf) {
    const b = new Uint8Array(buf); let i = 0, line = '', header = [];
    while (i < b.length) { const c = b[i++]; if (c === 10) { header.push(line); if (/^-Y \d+ \+X \d+/.test(line)) break; line = ''; } else line += String.fromCharCode(c); }
    const m = header[header.length - 1].match(/-Y (\d+) \+X (\d+)/), H = +m[1], W = +m[2], data = new Float32Array(W * H * 4), row = new Uint8Array(W * 4);
    for (let y = 0; y < H; y++) {
      if (b[i] === 2 && b[i + 1] === 2) { i += 4; for (let c = 0; c < 4; c++) { let x = 0; while (x < W) { let n = b[i++]; if (n > 128) { n -= 128; const v = b[i++]; for (let k = 0; k < n; k++) row[(x + k) * 4 + c] = v; } else { for (let k = 0; k < n; k++) row[(x + k) * 4 + c] = b[i++]; } x += n; } } }
      else { for (let k = 0; k < W * 4; k++) row[k] = b[i++]; }
      for (let x = 0; x < W; x++) { const e = row[x * 4 + 3], f = e ? Math.pow(2, e - 136) : 0, o = (y * W + x) * 4; data[o] = row[x * 4] * f; data[o + 1] = row[x * 4 + 1] * f; data[o + 2] = row[x * 4 + 2] * f; data[o + 3] = 1; }
    }
    return { width: W, height: H, data };
  }
}
