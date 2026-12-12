# SeedMap · 种子地图

输入 Minecraft 种子号，查询村庄、要塞、神殿等结构坐标，一键复制 `/tp` 指令。**纯前端离线运行**，无需联网、无需后端。

## 两种视觉风格

| 版本 | 网址 | 特点 |
|---|---|---|
| **扁平版**（默认） | https://shan-ui721.github.io/SeedMap/ | 纯色块、干净利落 |
| **液态玻璃版** | https://shan-ui721.github.io/SeedMap/liquid.html | 毛玻璃、折射光斑、色散高光 |

两个版本页面右上角都有切换按钮，可随时互相跳转；都支持暗色/亮色主题并记住选择。

## 功能

- **双版本**：Java 版 / 基岩版各自独立算法，一键切换
- **结构定位**：村庄、要塞、沙漠神殿、丛林神殿、海底神殿、林地府邸、女巫小屋、雪屋、沉船、掠夺者前哨站
- **可视化地图**：Canvas 散点图，可缩放、拖动、按类别筛选
- **一键复制 tp**：点列表项或地图点，生成 `tp @s X 120 Z`

## 准确性说明

算法移植自 [cubiomes](https://github.com/xpple/cubiomes)（MIT），并通过回归测试：Java 随机数与官方 `new Random(0)` 一致、村庄命中已知答案、基岩 MT19937 匹配标准测试向量。

但请注意：
- **要塞**为环带候选点，有 ±112 方块误差，到达后请用游戏内 `/locate stronghold` 精确定位
- **村庄/神殿**为结构生成尝试点，实际生成受生物群系影响，可用 `/locate structure` 确认
- 基岩版结果请以游戏内 `/locate` 为准

## 使用

打开网页 → 输入种子 → 选 Java/基岩 → 点「查找结构」→ 点结构项 → 复制 tp 指令。

种子支持数字（如 `262`）或任意文字（按 Java 字符串哈希转换）。

---
由 ima.copilot 构建


## 源码

完整构建源码在 [`src/`](src/) 目录，可下载后自行修改、重新构建：

| 文件 | 说明 |
|---|---|
| `engine.js` | 计算引擎（cubiomes 算法 JS 移植） |
| `template.html` | 页面模板（UI + 交互） |
| `flat.css` | 扁平风格样式 |
| `build_both.py` | 构建脚本：`python3 build_both.py` 生成两个版本 |
| `test_engine.js` / `test_e2e.js` | 回归测试与端到端校验 |

在本地 `src/` 目录下依次运行 `python3 build_both.py`、`node test_engine.js` 即可重新构建并验证。
