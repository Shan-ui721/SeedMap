const E = require('./engine.js');

console.log('=== 1. Java Random 基础 ===');
let st = E.jsetSeed(0n);
// Java: new Random(0).nextInt() 已知 = -1155484576
let r = E.jnext(st, 32);
console.log('  new Random(0) 的 32位输出(有符号):', (r[1] | 0), '期望 -1155484576');
st = r[0];
r = E.jnext(st, 32);
console.log('  第二个输出:', (r[1] | 0), '期望 -723955400');

console.log('\n=== 2. 村庄 region 尝试点 (已知答案) ===');
// 调研给: 1.18 seed 262, 某 region 村庄尝试点 (192,208)
// 找 seed=262 的所有村庄点里是否有 (192,208)
const villages = E.findJavaStructs(262, 'village', 2, false);
const found = villages.find(p => p.x === 192 && p.z === 208);
console.log('  找到 (192,208)?', found ? 'YES ✓' : 'NO');
console.log('  region(0,0) 村庄点:', E.javaStructAt(E.seedTo48(262), 0, 0, E.STRUCT.village, false));
console.log('  前8个村庄点:', villages.slice(0, 8).map(p => `(${p.x},${p.z})`).join(' '));

console.log('\n=== 3. 要塞环带 (第一要塞应距原点约 1408~2688 方块) ===');
const sh = E.findJavaStrongholds(262, 5);
sh.forEach((p, i) => {
  const dist = Math.round(Math.hypot(p.x, p.z));
  console.log(`  要塞${p.index}: (${p.x},${p.z}) 距原点≈${dist}`);
});

console.log('\n=== 4. 基岩 MT19937 标准测试 ===');
// MT19937(seed=5489) 首值 = 3499211612 (标准测试向量)
const mt = new E.MT19937(5489);
const seq = [mt.nextUint32(), mt.nextUint32(), mt.nextUint32()];
console.log('  MT19937(5489) 前3值:', seq.join(', '));
console.log('  标准期望: 3499211612, 581869302, 3890346734');

console.log('\n=== 5. 基岩村庄结构点样例 ===');
const bv = E.findBedrockStructs(12345, 'village', 1);
console.log('  前6个:', bv.slice(0, 6).map(p=>`(${p.x},${p.z})`).join(' '));

console.log('\n=== 6. 字符串种子 ===');
console.log('  javaSeedHash("hello") =', E.javaSeedHash('hello'));
