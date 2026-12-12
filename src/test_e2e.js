/* 端到端逻辑测试：模拟页面 compute() 的数据流，并校验所有 DOM id 引用 */
const fs = require('fs');
const html = fs.readFileSync('/sandbox/workspace/output/种子地图_SeedMap.html','utf8');

console.log('=== 1. DOM id 引用完整性 ===');
const definedIds = new Set([...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]));
const usedIds = new Set([...html.matchAll(/\$\('([^']+)'\)/g)].map(m=>m[1]));
const missing = [...usedIds].filter(id=>!definedIds.has(id));
console.log('  定义的 id:', definedIds.size, ' 引用的 id:', usedIds.size);
console.log('  缺失的 id:', missing.length? missing.join(', ') : '无 ✓');

console.log('\n=== 2. 引擎函数存在性 ===');
const need = ['jsetSeed','findJavaStructs','findJavaStrongholds','findBedrockStructs','javaSeedHash','MT19937'];
need.forEach(n=>console.log('  ',n, html.includes('function '+n)||html.includes('class '+n)?'✓':'✗'));

console.log('\n=== 3. 占位符残留检查 ===');
console.log('  __ENGINE_CODE__ 残留:', html.includes('__ENGINE_CODE__')?'有 ✗':'无 ✓');
console.log('  module.exports 残留:', html.includes('module.exports')?'有 ✗':'无 ✓');

console.log('\n=== 4. 关键 CSS 效果 ===');
[['backdrop-filter','blur(28px)'],['噪点折射','feTurbulence'],['明暗主题','data-theme'],['动态光斑','@keyframes float']].forEach(([n,k])=>{
  console.log('  ',n, html.includes(k)?'✓':'✗');
});

console.log('\n=== 5. 数据链路（Java seed=262）===');
// 直接复用引擎
const E = require('./engine.js');
const seed = 262n;
const radius = 4;
let out=[];
findJava = E.findJavaStructs;
findJava(seed,'village',radius,false).forEach(p=>out.push({t:'村庄',x:p.x,z:p.z}));
findJava(seed,'desertPyramid',radius,false).forEach(p=>out.push({t:'沙漠神殿',x:p.x,z:p.z}));
const sh=E.findJavaStrongholds(seed,16);
sh.forEach(p=>out.push({t:'要塞'+p.index,x:p.x,z:p.z}));
out=out.map(p=>({...p,d:Math.round(Math.hypot(p.x,p.z))})).sort((a,b)=>a.d-b.d);
console.log('  结构总数:',out.length);
console.log('  最近5个:',out.slice(0,5).map(p=>`${p.t}(${p.x},${p.z})`).join(' '));
const v=out.find(p=>p.t==='村庄'&&p.x===192&&p.z===208);
console.log('  已知村庄(192,208)在结果中:',v?'✓':'✗');

console.log('\n=== 6. 数据链路（基岩 seed=12345）===');
let b=E.findBedrockStructs(12345,'village',2);
console.log('  基岩村庄数:',b.length,' 样例:',b.slice(0,3).map(p=>`(${p.x},${p.z})`).join(' '));
