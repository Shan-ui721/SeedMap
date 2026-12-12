/* ============================================================
   SeedMap 计算引擎 —— 基于 cubiomes (MIT) 官方算法移植
   Java: 48位LCG + region网格结构分布 + 要塞环带
   Bedrock: MT19937 + 区域网格
   ============================================================ */

// ---------- Java Random (48-bit LCG) ----------
const MASK48 = (1n << 48n) - 1n;
const MULT = 0x5deece66dn;
const ADD = 0xbn;
function jsetSeed(v) { return (v ^ MULT) & MASK48; }
function jnext(state, bits) {
  const s = (state * MULT + ADD) & MASK48;
  return [s, Number(s >> BigInt(48 - bits))];
}
function jnextInt(state, n) {
  if (n <= 0) return [state, 0];
  if ((n & (n - 1)) === 0) {
    const r = jnext(state, 31);
    const x = r[1] * n;
    return [r[0], Math.floor(x / 2147483648)];
  }
  let st = state, bits, val, m = n - 1;
  do {
    const r = jnext(st, 31); st = r[0]; bits = r[1];
    val = bits % n;
  } while ((bits - val + m) < 0);
  return [st, val];
}
function jnextLong(state) {
  const a = jnext(state, 32);
  const b = jnext(a[0], 32);
  return [b[0], (BigInt(a[1] >>> 0) << 32n) | BigInt(b[1] >>> 0)];
}
function jnextDouble(state) {
  const a = jnext(state, 26);
  const b = jnext(a[0], 27);
  const x = (BigInt(a[1]) << 27n) + BigInt(b[1]);
  return [b[0], Number(x) / 9007199254740992];
}

// ---------- 结构配置 (cubiomes getStructureConfig_default) ----------
// [salt, regionSize(chunk), chunkRange]
const STRUCT = {
  village:      { salt: 10387312, region: 34, range: 26, name: '村庄', icon: '🏠' },
  village117:   { salt: 10387312, region: 32, range: 24, name: '村庄(≤1.17)', icon: '🏠' },
  desertPyramid:{ salt: 14357617, region: 32, range: 24, name: '沙漠神殿', icon: '🏜️' },
  jungleTemple: { salt: 14357619, region: 32, range: 24, name: '丛林神殿', icon: '🌴' },
  witchHut:     { salt: 14357620, region: 32, range: 24, name: '女巫小屋', icon: '🧙' },
  igloo:        { salt: 14357618, region: 32, range: 24, name: '雪屋', icon: '❄️' },
  outpost:      { salt: 165745296, region: 32, range: 24, name: '掠夺者前哨站', icon: '🏹' },
  monument:     { salt: 10387313, region: 32, range: 27, name: '海底神殿', icon: '🌊' },
  mansion:      { salt: 10387319, region: 80, range: 60, name: '林地府邸', icon: '🏚️' },
  ruins:        { salt: 14357621, region: 20, range: 12, name: '水下遗迹', icon: '🛕' },
  shipwreck:    { salt: 165745295, region: 24, range: 20, name: '沉船', icon: '⛵' },
};

// 世界种子 -> 48位 (数字种子直接用低48位)
function seedTo48(seed) {
  let s = BigInt(seed);
  if (s < 0n) s = s & ((1n << 64n) - 1n);
  return s & MASK48;
}

// ---------- Java 结构生成点 (getRegPos) ----------
// 返回 region(regX,regZ) 里该结构的尝试生成点
function javaStructAt(worldSeed48, regX, regZ, cfg, triangular) {
  let raw = BigInt(regX) * 341873128712n + BigInt(regZ) * 132897987541n + worldSeed48 + BigInt(cfg.salt);
  raw = raw & ((1n << 64n) - 1n);
  let st = jsetSeed(raw);
  let offX, offZ;
  if (triangular) {
    // 三角分布: (nextInt+nextInt)/2 —— 更靠近 region 中心
    let r = jnextInt(st, cfg.range); st = r[0]; const ax = r[1];
    r = jnextInt(st, cfg.range); st = r[0]; const bx = r[1];
    let r2 = jnextInt(st, cfg.range); st = r2[0]; const az = r2[1];
    r2 = jnextInt(st, cfg.range); st = r2[0]; const bz = r2[1];
    offX = Math.floor((ax + bx) / 2);
    offZ = Math.floor((az + bz) / 2);
  } else {
    let r = jnextInt(st, cfg.range); st = r[0]; offX = r[1];
    r = jnextInt(st, cfg.range); st = r[0]; offZ = r[1];
  }
  return {
    x: (regX * cfg.region + offX) * 16,
    z: (regZ * cfg.region + offZ) * 16,
    chunkX: regX * cfg.region + offX,
    chunkZ: regZ * cfg.region + offZ
  };
}

// 扫描出生点附近若干 region，找某结构的尝试点
function findJavaStructs(seed, cfgKey, radiusRegions, triangular) {
  const cfg = STRUCT[cfgKey];
  const s48 = seedTo48(seed);
  const out = [];
  for (let rx = -radiusRegions; rx <= radiusRegions; rx++) {
    for (let rz = -radiusRegions; rz <= radiusRegions; rz++) {
      const p = javaStructAt(s48, rx, rz, cfg, !!triangular);
      out.push(p);
    }
  }
  return out;
}

// ---------- Java 要塞环带 (initFirstStronghold / nextStronghold) ----------
// 注意: 这里给的是"环带候选点"，精确点需在±112内按生物群系搜索(需噪声引擎)
function findJavaStrongholds(seed, count, version) {
  count = count || 12;
  const s48 = seedTo48(seed);
  const sh = {
    rnds: jsetSeed(s48),
    angle: 0, dist: 0,
    ringnum: 0, ringmax: 3, ringidx: 0, index: 0,
    nextapprox: { x: 0, z: 0 }
  };
  // initFirstStronghold
  let d = jnextDouble(sh.rnds); sh.rnds = d[0];
  sh.angle = 2 * Math.PI * d[1];
  d = jnextDouble(sh.rnds); sh.rnds = d[0];
  sh.dist = 4 * 32 + (d[1] - 0.5) * 32 * 2.5;
  sh.nextapprox = {
    x: Math.round(Math.cos(sh.angle) * sh.dist) * 16 + 8,
    z: Math.round(Math.sin(sh.angle) * sh.dist) * 16 + 8
  };
  const out = [];
  const PI2 = 2 * Math.PI;
  for (let k = 0; k < count; k++) {
    // 当前候选点 (近似)
    out.push({
      x: sh.nextapprox.x,
      z: sh.nextapprox.z,
      index: k + 1,
      approx: true
    });
    // 推进到下一个 (nextStronghold 的推进逻辑)
    sh.ringidx++;
    sh.angle += PI2 / sh.ringmax;
    if (sh.ringidx === sh.ringmax) {
      sh.ringnum++;
      sh.ringidx = 0;
      sh.ringmax = sh.ringmax + Math.floor(2 * sh.ringmax / (sh.ringnum + 1));
      if (sh.ringmax > 128 - sh.index) sh.ringmax = 128 - sh.index;
      const dd = jnextDouble(sh.rnds); sh.rnds = dd[0];
      sh.angle += dd[1] * PI2;
    }
    const dd = jnextDouble(sh.rnds); sh.rnds = dd[0];
    sh.dist = 4 * 32 + 6 * sh.ringnum * 32 + (dd[1] - 0.5) * 32 * 2.5;
    sh.nextapprox = {
      x: Math.round(Math.cos(sh.angle) * sh.dist) * 16 + 8,
      z: Math.round(Math.sin(sh.angle) * sh.dist) * 16 + 8
    };
    sh.index++;
  }
  return out;
}

// ---------- MT19937 (基岩版) ----------
class MT19937 {
  constructor(seed) {
    this.mt = new Uint32Array(624);
    this.idx = 624;
    let s = seed >>> 0;
    this.mt[0] = s;
    for (let i = 1; i < 624; i++) {
      s = (Math.imul(1812433253, (s ^ (s >>> 30))) + i) >>> 0;
      this.mt[i] = s;
    }
  }
  twist() {
    const mt = this.mt;
    for (let i = 0; i < 624; i++) {
      const y = (mt[i] & 0x80000000) | (mt[(i + 1) % 624] & 0x7fffffff);
      mt[i] = mt[(i + 397) % 624] ^ (y >>> 1) ^ ((y & 1) ? 0x9908b0df : 0);
    }
    this.idx = 0;
  }
  nextUint32() {
    if (this.idx >= 624) this.twist();
    let y = this.mt[this.idx++];
    y ^= y >>> 11;
    y ^= (y << 7) & 0x9d2c5680;
    y ^= (y << 15) & 0xefc60000;
    y ^= y >>> 18;
    return y >>> 0;
  }
}

// 基岩结构配置: [salt, spacing(chunk), spawnRange, triangular, name, icon]
const BEDROCK_STRUCT = {
  village:   { salt: 10387312, spacing: 27, range: 17, tri: true,  name: '村庄', icon: '🏠' },
  temple:    { salt: 14357617, spacing: 32, range: 24, tri: false, name: '神殿', icon: '🏛️' },
  monument:  { salt: 10387313, spacing: 32, range: 27, tri: true,  name: '海底神殿', icon: '🌊' },
  mansion:   { salt: 10387319, spacing: 80, range: 60, tri: true,  name: '林地府邸', icon: '🏚️' },
  outpost:   { salt: 165745296, spacing: 80, range: 56, tri: true,  name: '掠夺者前哨站', icon: '🏹' },
};

// 基岩结构生成点 (MT19937 + 区域网格)
// 参考 MCBEStructureFinder 的 areaSeed 计算
function findBedrockStructs(seed, cfgKey, radiusAreas) {
  const cfg = BEDROCK_STRUCT[cfgKey];
  const out = [];
  const worldSeed = seed >>> 0;
  for (let ax = -radiusAreas; ax <= radiusAreas; ax++) {
    for (let az = -radiusAreas; az <= radiusAreas; az++) {
      // areaSeed = salt - 245998635*az - 1724254968*ax  (uint32 wrap)
      const areaSeed = (cfg.salt - Math.imul(245998635, az) - Math.imul(1724254968, ax)) >>> 0;
      const mt = new MT19937((worldSeed + areaSeed) >>> 0);
      let vx, vz;
      if (cfg.tri) {
        const a = mt.nextUint32() % cfg.range;
        const b = mt.nextUint32() % cfg.range;
        const c = mt.nextUint32() % cfg.range;
        const d = mt.nextUint32() % cfg.range;
        vx = Math.floor((a + b) / 2);
        vz = Math.floor((c + d) / 2);
      } else {
        vx = mt.nextUint32() % cfg.range;
        vz = mt.nextUint32() % cfg.range;
      }
      const chunkX = ax * cfg.spacing + vx;
      const chunkZ = az * cfg.spacing + vz;
      out.push({ x: chunkX * 16, z: chunkZ * 16, chunkX, chunkZ });
    }
  }
  return out;
}

// ---------- 出生点 (Java 近似: 搜索 biome 中心，这里给 0,0 附近) ----------
function javaSpawn(seed) {
  // 精确出生点需 biome 引擎(ms.h 的 getSpawn)，这里返回原点作为近似
  return { x: 0, z: 0 };
}

// ---------- 字符串种子 -> Java hash (支持非数字种子) ----------
function javaSeedHash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  }
  return h;
}

// ---------- 导出 ----------
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    jsetSeed, jnext, jnextInt, jnextLong, jnextDouble, seedTo48,
    STRUCT, javaStructAt, findJavaStructs, findJavaStrongholds,
    MT19937, BEDROCK_STRUCT, findBedrockStructs, javaSpawn, javaSeedHash
  };
}
