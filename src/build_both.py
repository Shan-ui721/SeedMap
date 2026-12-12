#!/usr/bin/env python3
"""同时构建液态玻璃版和扁平版，两版互相可切换"""
import re, os

BASE = '/sandbox/workspace/seedmap'
OUT = '/sandbox/workspace/output'

tpl = open(f'{BASE}/template.html', encoding='utf-8').read()   # 液态模板（原始）
flat = open(f'{BASE}/flat.css', encoding='utf-8').read()        # 扁平样式
eng = open(f'{BASE}/engine.js', encoding='utf-8').read()
eng = re.sub(r'// ---------- 导出 ----------[\s\S]*$', '', eng)

# 风格切换按钮（放到 header 里，主题按钮前）
switcher = '''
    <a class="switch-btn" id="switchBtn" href="liquid.html" title="切换视觉风格">💧 液态</a>'''

# 切换按钮的样式（液态版 + 扁平版通用，追加到各自 style 末尾）
switch_css = '''
.switch-btn{height:46px;padding:0 14px;border-radius:13px;display:flex;align-items:center;gap:6px;
  justify-content:center;text-decoration:none;font-size:13px;font-weight:700;white-space:nowrap;
  border:1px solid var(--brd,var(--border));background:var(--glass,var(--surface));color:var(--txt,var(--text));
  transition:transform .15s,background .2s}
.switch-btn:active{transform:scale(.94)}
.switch-btn:hover{background:var(--glass-2,var(--surface2))}
@media(max-width:420px){.brand .tag{display:none}.switch-btn{padding:0 10px;font-size:12px}}
'''

def build(html, name, href, label, outfile):
    # 注入引擎
    h = html.replace('/*__ENGINE_CODE__*/', eng)
    # 加切换按钮到 header（主题按钮之前）
    h = h.replace('    <div class="theme-btn" id="themeBtn"', switcher.replace('href="liquid.html"', f'href="{href}"').replace('💧 液态', label) + '\n    <div class="theme-btn" id="themeBtn"')
    # 追加切换按钮样式
    h = h.replace('</style>', switch_css + '\n</style>', 1)
    # 改 theme-color
    open(outfile, 'w', encoding='utf-8').write(h)
    print(f'  {name}: {os.path.getsize(outfile)} 字节 -> {outfile}')

print('构建两个版本：')
# 液态版
build(tpl, '液态玻璃版', 'flat.html', '▦ 扁平', f'{OUT}/种子地图_SeedMap_液态.html')
# 扁平版（把原扁平成品的 style 换成 flat.css 重新构建）
flat_html = re.sub(r'<style>[\s\S]*?</style>', f'<style>\n{flat}\n</style>', tpl, count=1)
build(flat_html, '扁平版', 'liquid.html', '💧 液态', f'{OUT}/种子地图_SeedMap_扁平.html')

# 语法校验
import subprocess
for f in ['种子地图_SeedMap_液态.html','种子地图_SeedMap_扁平.html']:
    scripts = re.findall(r'<script>([\s\S]*?)</script>', open(f'{OUT}/{f}',encoding='utf-8').read())
    tmp='/tmp/check_'+f+'.js'
    open(tmp,'w',encoding='utf-8').write('\n'.join(scripts))
    r=subprocess.run(['node','--check',tmp],capture_output=True,text=True)
    print(f'  {f} 语法: {"✓" if r.returncode==0 else "✗ "+r.stderr[:80]}')
