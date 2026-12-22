# ROBOT DREAM ISLAND — 技术说明书

> 面向对象：接手的工程师，以及需要快速建立上下文的 AI 助手。
> 快照日期：2026-12-09（`game.js` 4911 行 / `style.css` 1164 行 / `index.html` 250 行 / `models/model-library.js` 540 行）
> 建议阅读路径：**§0 速览 → §2 文件地图 → §6 每帧循环 → §8 不变量**。只想改数值看 §3 和 §9；要改玩法看 §7。

---

## 0. 30 秒速览

```yaml
project:      ROBOT DREAM ISLAND（浏览器 3D 小游戏，单页）
stack:        HTML + CSS + 原生 JavaScript + Three.js r149（UMD 全局版）
build:        无。没有 npm / 打包器 / 框架 / TypeScript / 测试框架
entry:        index.html
main_logic:   game.js（单文件，约 4900 行，按注释分区）
assets:       lib/（Three + GLTFLoader）、models/（GLB + 模型配置）
runtime:      必须通过 http(s) 打开；file:// 下 GLB 会被浏览器拦截
save:         无存档。刷新即重置，重开由 restartGame() 完成；个人记忆日志也无 localStorage
render:       WebGLRenderer + 两遍离屏 bloom（失败自动降级为普通渲染）
```

核心事实，先记住这六条：

1. **只有一个全局命名空间**。所有脚本都是传统 `<script>`，共享 `window`；没有模块、没有 import/export。
2. **`game.js` 是唯一的状态所有者**。HTML 只负责静态骨架，CSS 只负责外观，逻辑改一处即可。
3. **玩家 = 一个 `THREE.Group`**（`player`）。碰撞、相机、交互、任务判定全部读 `player.position` / `player.rotation`，与"长什么样"解耦。
4. **能量只能通过 `addEnergy()` 增加**。它是任务推进的唯一漏斗，绕过它就等于绕过任务系统。
5. **`models/` 里的 GLB 只替换外观**。模型加载失败时，代码里原有的几何体占位物继续工作，玩法不受影响。
6. **个人记忆日志是与任务、能量完全独立的一条副线**。六个事实由 `discoverPersonalFact()` 统一解锁，绝不碰能量与任务进度（见 §7.9）。

---

## 1. 运行与验证

```bash
cd treasure-island
python3 -m http.server 8000
# 打开 http://localhost:8000
```

为什么要起服务器：浏览器安全策略禁止 `file://` 页面用 fetch/XHR 读取本地 `.glb`。代码在检测到 `file:` 协议时会在控制台打印提示，但模型会加载失败（游戏仍可玩，只是用回几何体占位）。

无构建步骤，改完文件直接刷新页面。语法自检（本仓库约定的最低验证）：

```bash
node --check game.js
node --check models/model-library.js
```

---

## 2. 文件地图

| 路径 | 行数 | 职责 | 加载顺序 |
|---|---:|---|---|
| `index.html` | 250 | 页面骨架：canvas 容器 + 全部 HUD/面板的 DOM + 脚本引入 | — |
| `style.css` | 1164 | 所有 2D 覆盖层样式、动画、响应式；`.hidden` 为全局开关 | 1（`<head>`） |
| `lib/three.min.js` | — | Three.js **r149** UMD 构建，暴露全局 `THREE` | 2 |
| `lib/GLTFLoader.js` | — | 由 three@0.149.0 官方 loader 改写为传统脚本，末尾 `THREE.GLTFLoader = GLTFLoader` | 3 |
| `models/model-library.js` | 540 | 模型配置 + 加载缓存 + 实例克隆 + 动画 tick + 释放 | 4 |
| `models/*.glb` | — | 美术资源：水晶、玩家机器人 | 运行时按需 |
| `game.js` | 4911 | 世界构建、状态、输入、任务、个人记忆日志、UI 联动、渲染循环 | 5（最后） |

**脚本顺序不可调换**：`game.js` 在解析阶段就会访问 `THREE`、`THREE.GLTFLoader`，`ModelLibrary` 则要求 `THREE` 已存在。

### 2.1 `game.js` 内部分区

文件用注释横幅分成 10 块，`grep -n "\[ CUSTOMIZE \]\|\[ GAME CODE \]" game.js` 可定位：

| 分区 | 近似行号 | 内容 |
|---|---|---|
| `[CUSTOMIZE] 1. SETTINGS` | 28 | `CONFIG`（数值）、`COLORS`（配色） |
| `[CUSTOMIZE] 2. WHERE THINGS GO` | 107 | 所有 `*_SPOTS` 布局数组、`ISLAND_LAYOUT`、`NPC_DIALOGUE`、`PERSONAL_FACTS` |
| `[CUSTOMIZE] 3. HOW THINGS LOOK` | 309 | 所有 `makeXxx()` 建模函数（纯几何体拼装），含 `createRobotNPC` / `makeNightClock` / `makeMovingBoxScene` |
| `[GAME CODE] 4. THINGS THE GAME REMEMBERS` | 2098 | 全局状态、DOM 引用、`controlMode()` |
| `[GAME CODE] 5 / 5b` | 2279 / 2327 | 场景/相机/灯光；bloom 后处理 |
| `[GAME CODE] 6. BUILD THE ISLAND` | 2417 | `buildWorld()`：把一切放进场景 |
| `[GAME CODE] 7 / 7b` | 2722 / 2868 | 键盘、行走碰撞；交互系统（含数据终端、NPC 对话） |
| `[GAME CODE] 8` | 4473 | 相机跟随、水晶、粒子爆发 |
| `[GAME CODE] 9` | 4736 | `restartGame()`、事件绑定、`gameLoop()`、启动 |

> 行号会随改动漂移，**以函数名为准**（`grep -n "^function 名字" game.js`）。个人记忆日志相关的函数集中在 `[GAME CODE] 7b` 之后（`discoverPersonalFact` / `renderAboutMePanel` / `checkMovingMemoryDiscovery` 等，见 §7.9）。

---

## 3. 配置层：只改数值就能改体验

### 3.1 `CONFIG`（`game.js` 顶部）

| 字段 | 当前值 | 作用 |
|---|---:|---|
| `islandRadius` / `walkLimit` | 18 / 16.5 | 主岛平台半径 / 行走边界（实际取 `min(walkLimit, 本岛半径-1.2)`） |
| `groundHeight` | 1 | 地面高度，所有"站在地上"的 y 基准 |
| `moveSpeed` | 0.13 | 行走速度，**每帧位移，不是每秒**（见 §11） |
| `playerFacesMoveDirection` | true | 机器人模型是否朝走路方向（只影响外观，操控与相机永远不转） |
| `crystalPickupDistance` | 1.5 | 水晶吸取半径（2D 距离） |
| `crystalReward` | 5 | 每颗水晶的能量 |
| `vehicleMinHeight` | 2.5 | 悬浮艇停在地面上方的高度 |
| `flightAccel/Decel/MaxSpeed` | 22 / 16 / 30 | 飞行加速、阻尼、最大速度（单位/秒） |
| `flightTurnSpeed` / `flightRiseSpeed` | 2.2 / 14 | ←/→ 转向角速度 / W·S 升降速度 |
| `flightMaxHeight` / `flightBoundary` | 140 / 320 | 高度上限 / 水平活动半径 |
| `autoLand*` | 12 / 14 / 2.2 | 自动降落的速度上限、高度上限、耗时（秒） |
| `cameraHeight/Distance/Smoothness` | 11 / 21 / 0.08 | 第三人称相机偏移与平滑系数 |
| `particleCount` / `starCount` | 180 / 320 | 环境粒子 / 星星数量 |
| `bloomStrength` | 0.9 | 泛光强度，0 = 关闭 |

### 3.2 布局常量（全部是"数据驱动"的数组）

| 常量 | 结构 | 数量 | 说明 |
|---|---|---:|---|
| `START_SPOT` | `[x, z]` | 1 | 出生点 `[0, 5]` |
| `BUILDING_SPOTS` | `[x, z]` | 4 | 与 `[makeTower, makeFactory, makeRadar, makeRobotLab]` 循环配对 |
| `CRYSTAL_SPOTS` | `[x, z, size]` | 12 | 主岛水晶；`size` 同时决定高度与缩放 |
| `ROBOT_SPOTS` / `DRONE_SPOTS` | `[x, z]` / `[x, y, z]` | 6 / 5 | 装饰机器人与无人机（不参与交互） |
| `ROBOT_FACING` | 弧度 | 1 | 装饰机器人和两个 NPC 的朝向（2026-12-22）。脸建在模型的 -Z 面，镜头在 +Z 一侧，所以默认 `Math.PI`（转半圈，脸朝镜头）；改前备份在 `_backup_before_robot_facing/` |
| `HOLOGRAM_SPOTS` / `FLOAT_ROCK_SPOTS` | `[x, z]` / `[x, y, z, size]` | 4 / 6 | 全息屏 / 浮石 |
| `CHEST_SPOTS` | `[x, z, reward]` 或 `[x, z, reward, 'hidden']` | 3 | 奖励 10 / 20 / 30 能量；第 2 个是 `'hidden'` 神秘宝箱（见 §7.2.1） |
| `NPC_SPOTS` | `[x, z, type]` | 2 | `guide`（Robot 岛起点）、`research`（**Research 岛上**，站研究站旁 `[104,-1]`）；对白与 `fact` 在 `NPC_DIALOGUE` |
| `HOVERCRAFT_SPOT` | `[x, z]` | 1 | 悬浮艇停放点 `[13, 6]` |
| `MOVING_BOX_SPOT` | `[x, z]` | 1 | 搬家箱群 `[17, 4]`（Phase 3，悬浮艇旁，可交互） |
| `NIGHT_CLOCK_SPOTS` | `[x, z, time]` | 3 | 静止夜晚时钟（Phase 2）；前两个绝对坐标在 Robot 岛，第 3 个相对 Research 岛心 |
| `ISLAND_LAYOUT` | `[x, z, radius, name]` | 3 | 0=Robot、1=Research、2=Energy；**三岛同一世界坐标系** |
| `LANDING_PADS` | `[x, z, radius]`（相对岛心） | 3 | 与 `ISLAND_LAYOUT` 同序 |
| `PORTAL_SPOTS` | `[x, z, destinationIndex]` | 4 | 前两个在 Robot 岛（绝对坐标），后两个在目标岛（相对岛心） |
| `RESEARCH_CRYSTAL_SPOTS` / `ENERGY_CRYSTAL_SPOTS` | `[x, z, size]`（相对岛心） | 4 / 4 | 移动岛屿时自动跟随 |

岛屿间距离约 100 单位，这是为了让玩家在出生点就能看见另外两座岛，从而自然地选择"飞过去"。

> **水晶与碰撞圈的关系（改坐标前必看）**：`checkForCrystals()` 用 2D 距离 < `crystalPickupDistance`(1.5) 判定拾取，而 `obstacles` 会把玩家推到碰撞圈**外**。所以水晶必须离任何 `obstacles` 圆心 ≥ `r + 1.5`，否则玩家永远走不到。Energy 岛中心反应堆是 `r = 3.0`，因此该岛的 4 颗水晶离岛心必须 ≥ 4.5（现布局取 5.8~6.1）；Research 岛的研究站是 `r = 2.4` 且本体是 3.0×2.6 的盒子，水晶不要落在 `x ∈ [-1.5, 1.5] / z ∈ [-2.3, 0.3]`（相对岛心）里。

---

## 4. 运行时数据模型

### 4.1 状态分组

| 组 | 变量 | 说明 |
|---|---|---|
| 基础 | `score`, `energy`, `gameWon`, `tick` | `score` 只统计已收集水晶数量；`tick` 是帧计数器（用于正弦浮动） |
| 世界容器 | `crystals[]`, `chests[]`, `npcs[]`, `robots[]`, `drones[]`, `portals[]`, `islands[]`, `landingPads[]`, `energyReactors[]` | 构建期填充，运行期只读遍历 |
| 碰撞 | `obstacles[] = {x, z, r}` | **纯 2D 圆**，不参与渲染，不做射线检测 |
| 交互 | `interactables[]`, `currentInteractable`, `interactWasDown` | 见 §7.1 |
| 飞行 | `vehicleMode`, `vehicleVelocity`, `forwardSpeed`, `flightHeading`, `flightStatus`, `autoLanding*`, `landingAvailable*` | 见 §7.4 |
| 任务 | `MISSION_OBJECTIVES`, `missionObjective`, `energyBaseline`, `energyIslandUnlocked`, `energyCollectedOnRobot`, `visitedIslands[3]`, `missionComplete`, `missionCompleteShown`, `freeExplore`, `reactorActivated`, `reactorPulse` | 见 §7.5 |
| 通知 | `objectiveQueue`, `objectiveShowing`, `objectiveFadeTimer`, `objectiveQueueTimer` | 见 §7.7 |
| 个人记忆 | `PERSONAL_FACTS`(配置), `discoveredFacts`(Set), `journalOpen`, `personalDiscoveryTimer`, `movingBoxInspected` | 见 §7.9；**与任务/能量完全独立** |
| 终端 | `TERMINAL_INTRO`(3 条个人记录), `TERMINAL_MESSAGES`(趣味消息), `terminalReadCount`, `terminalMessageIndex` | 前三条 intro 固定顺序，之后随机（§7.9） |
| 模型 | `modelSlots[]`, `PLAYER_MODEL`, `playerMixer`, `playerActions`, `playerAnimState`, `playerModelReady`, `playerMoving`, `playerInteracting` | 见 §7.8 |

### 4.2 对象 `userData` 约定

代码大量依赖 `userData` 做"每个对象自己的小数据库"：

| 对象 | 字段 |
|---|---|
| 水晶 | `baseY`, `spinSpeed`, `bobPhase`, `usesModel` |
| 宝箱 | `opened`, `opening`, `openProgress`, `lidGroup`, `innerLight`, `lock`, `reward`, `interactInfo`, `glowMeshes` |
| 任意可交互物 | `interactInfo`（同一个对象引用，便于运行时改 `available` / `label`）, `glowMeshes[]` |
| NPC | `npcType`（`guide` / `research`，决定对白与 `baseY`）、`baseY`（idle 浮动中心，research 为 0.15 避免陷地）、`interactInfo`, `glowMeshes` |
| 悬浮艇 | `interactInfo`（进入/退出切换） |
| 传送门 | `destination`, `interactInfo`, `glowMeshes` |
| 反应堆 | `ring`, `interactInfo`, `glowMeshes` |
| 模型实例（`ModelLibrary.clone` 返回值） | `modelName`, `clips[]`, `mixer?`, `clipName?` |

> 约定：**`interactInfo` 是引用共享的**。修改它（例如 `info.available = false`）立即影响交互系统，不需要重新注册。
> 个人事实的解锁挂载点：NPC 通过 `NPC_DIALOGUE[type].fact`（见 §7.9），终端记录通过 `TERMINAL_INTRO[].fact`，搬家箱通过 `inspectMovingBox()` 内部的 `checkMovingMemoryDiscovery()`。

---

## 5. 世界构建：`buildWorld()`

`buildWorld()` 是唯一的"装配线"，在文件末尾按固定顺序执行一次。顺序本身有语义：

```
① Robot 岛地形 + 能量核心（createRobotIsland，核心是最后一个 child，被 energyCore 引用）
② 建筑（同时 push obstacles）
③ 装饰机器人 / 无人机 / 全息屏 / 夜晚时钟（Robot 岛 2 个）/ 浮石
④ NPC（registerInteractable + obstacles）  ← guide 在 Robot 岛；research 的坐标在 NPC_SPOTS 里已是 Research 岛绝对坐标
⑤ 悬浮艇（registerInteractable）
⑥ 搬家箱群（makeMovingBoxScene + registerInteractable + obstacle）
⑦ islands.push(主岛)                     ← 索引 0 必须是主岛
⑧ Research 岛：地形 + 研究站 + 4 颗水晶 + 1 个夜晚时钟（相对岛心）
⑨ Energy 岛：地形 / 反应堆 / 水晶 / 传送门 全部 push 进 energyIslandObjects
⑩ 三个降落台（Energy 岛的也 push 进 energyIslandObjects）
⑪ 4 个传送门（第 4 个在 Energy 岛，同样进 energyIslandObjects；指向 Energy 的门初始 available=false）
⑫ 大气层 + 灰尘粒子
⑬ 主岛 12 颗水晶
⑭ 测试终端（数据终端交互）
⑮ 3 个宝箱
⑯ 玩家（makePlayer）+ 触发 loadPlayerModel()（异步，不阻塞）
⑰ totalLabel = crystals.length
```

关键点：

- **`energyIslandObjects` 必须是"穷举清单"**。锁定时 `setEnergyIslandVisibility(false)` 逐个 `visible = false`。任何新增到 Energy 岛的东西都必须 push 进这个数组，否则锁定期会"穿帮"。
- `islands[]` 的顺序 == `ISLAND_LAYOUT` 的顺序 == `LANDING_PADS` 的顺序 == 任务里硬编码的 `ENERGY_ISLAND_INDEX = 2`。
- 玩家最后创建，因此 `player` 在 `animateCrystals()` 等函数里一定已存在。

---

## 6. 每帧循环：`gameLoop()`

`requestAnimationFrame` 驱动，顺序即依赖关系：

| # | 调用 | 作用 | 依赖 dt? |
|---|---|---|---|
| 1 | `movePlayer()` | 读键盘、位移、边界与障碍修正、写 `playerMoving` | ❌ 按帧 |
| 2 | `moveVehicle()` | 飞行物理、落地检测、自动降落推进、HUD | ✅ 内部 `dt` |
| 3 | `updatePlayerAnimations()` | 选择 idle/walk/interact 并推进 `playerMixer` | ✅ 内部 `dt` |
| 4 | `followWithCamera()` | 平滑跟随（飞行时跟船，否则跟人） | ❌ 固定系数 |
| 5 | `animateCrystals()` | 自转 + 正弦上下浮动 | ❌ `tick` |
| 6 | `checkForCrystals()` | 2D 距离判定 → `collectEnergyCrystal()` | ❌ |
| 7 | `animateWorld()` | 核心/机器人/无人机/浮石/传送门/反应堆环等装饰动画 | ❌ `tick` |
| 8 | `updateChests()` | 开箱进度、奖励结算、粒子 | ❌ 按帧 |
| 9 | `updateCrystalBursts()` | 水晶粒子寿命 | ❌ |
| 10 | `updateEngineTrail()` | 尾焰生成与淡出 | ❌ |
| 11 | `ModelLibrary.update()` | 推进所有"自动播放"的模型 mixer | ✅ 内部 `dt`（上限 0.1） |
| 12 | `updateInteraction()` | 最近可交互物 → 提示与高亮 | ❌ |
| 13 | `updateMission()` | 反应堆可用性/脉冲、位置型目标检查、解锁兜底 | ❌ |
| 14 | `renderWithBloom()` | 渲染（bloom 失败则直出） | — |

启动顺序（文件末尾）：`setupBloom() → buildWorld() → restartGame() → gameLoop()`。
注意 `restartGame()` 在首帧之前跑，因此它是**首次初始化的唯一入口**：它会 `showWelcome()` 并把所有状态归零。

---

## 7. 子系统详解

### 7.1 交互系统（Stage 1）

契约是一个普通对象：

```js
{ object, distance, label, action(info), available }
```

流程：

```
registerInteractable(info)            // 构建期登记
      ↓ 每帧
findNearbyInteractable()              // 跳过 !available 与 !visible，取 2D 最近且在 distance 内
      ↓
showInteractionPrompt(info)           // “E  label”
setInteractableGlow(info, true)       // 遍历 glowMeshes 提高 emissiveIntensity
      ↓ 玩家按 E（keydown 且 interactWasDown 为 false）
handleInteraction() → playPlayerInteract() → info.action(info)
```

`interactWasDown` 是"单次触发"锁：按住 E 不会连发，`keyup` 才解锁。E 键是一个**优先级链**（见 `keydown` 处理器）：欢迎面板 → 结算屏（忽略）→ 数据终端 → 对话 → 载具（降落/取消/退出）→ 普通交互。

### 7.2 行走与碰撞

没有物理引擎，全部是 2D 圆：

1. 方向键/WASD 得到 `(dx, dz)`，归一化保证斜向不加速。这是**纯上下左右**：↑/W 永远是屏幕上方（-Z），←/A 永远是屏幕左边（-X），相机不旋转。
2. 若 `CONFIG.playerFacesMoveDirection`，`player.rotation.y = atan2(-dx, -dz)`（模型朝向 -Z）。只是外观，不影响操控。
3. 边界：以**当前岛心**为圆心，半径 `min(CONFIG.walkLimit, 岛半径 - 1.2)`，超界则投影回圆上。
4. 障碍：`pushPlayerOutOfObstacles()` 遍历 `obstacles[]`（跑 2 遍，防止夹在两个障碍之间时卡进去）。障碍有两种形状：圆 `{x, z, r}`、轴对齐盒子 `{x, z, hw, hd}`（hw/hd = x/z 方向半宽）。玩家本身是半径 `PLAYER_RADIUS = 0.4` 的圆，所以圆障碍实际推开距离是 `r + 0.4`，盒子是"离盒子最近点 0.4"。
5. 只有 GLB 未就绪时才做"盒子机器人"的弹跳与摆腿（`!playerModelReady`）。

#### 7.2.1 碰撞补全 + 神秘宝箱（2026-12-10）

Mia 发现角色能穿过宝箱、宝箱旁的圆形房子（robot lab）、主岛中央反应堆（能量核心）和控制台。修复内容（备份在 `_backup_before_collision/`）：

| 物体 | 以前 | 现在 |
|---|---|---|
| 建筑 | 全部 `r = 2.4` 圆 | 按类型：`buildingShapes`（tower `r 1.1`、factory 盒子 `2.2×1.8`、radar `r 1.7`、robot lab `r 2.65`） |
| 主岛中央能量核心 `(0,0)` | 无碰撞 | `r 2.9` |
| 数据终端 console `(4,0)` | 无碰撞 | 盒子 `0.6×0.45` |
| 普通宝箱 | 无碰撞 | 盒子 `0.75×0.55` |
| 全部障碍 | 玩家当作一个点 | 加 `PLAYER_RADIUS = 0.4` |

**神秘宝箱**：原来的宝箱 2 `[10, 10]` 嵌在 robot lab `[10, 8]` 的墙里。现在 `CHEST_SPOTS` 第 4 项写 `'hidden'` 即变成神秘宝箱：
- 只隐藏子网格（`chest.children[].visible = false`），**不能**隐藏 group 本身，因为 `findNearbyInteractable()` 会跳过 `visible = false` 的物体。
- `addMysteryChestMark(chest)` 找最近的建筑，在它八边形墙上正对宝箱的那一面贴一张 💰 emoji 贴图（canvas 纹理 + 淡蓝光晕），并把隐形宝箱挪到那面墙内侧 0.2 处，所以 "Press E · open mystery chest" 提示和开箱粒子都从贴图位置出来。
- 隐形宝箱不加碰撞（墙已经挡住了）；开箱时不显示内部发光球（`innerLight.visible = !hidden`）；奖励、任务、重开逻辑与普通宝箱完全相同。
- 这个函数假设最近的建筑是 8 边形、半径 2.6 的 robot lab；若把神秘宝箱放到别的建筑旁，需要调整 `wall` 的计算。

### 7.3 相机

`followWithCamera()`：目标点 = 玩家或悬浮艇；位置 = 目标正后上方（固定 `+Z` 方向偏移 `cameraDistance`、上方 `cameraHeight`），步行时相机永不旋转；**飞行时相机跟在飞船正后方，随 `flightHeading` 一起转**；`lerp` 系数 `CONFIG.cameraSmoothness`。
`snapCameraBehind(target)` 用于进/出载具与传送，避免镜头瞬移。

### 7.4 飞行与自动降落（Stage 5 + 飞行系统）

`moveVehicle()` 每帧 13 个编号步骤（含 `1b` 自动驾驶分支），主干：

```
↑/↓ 前进后退 + ←/→(A/D) 转向 → 前向速度积分 → W/S 垂直速度 → 合成 vehicleVelocity
   → findLandingIsland() 判断下方是否有岛
        · 低且在下沉 → 吸附到 surfaceY，GROUNDED，onArriveIsland(index)
        · 接近地面 → LANDING
   → position += velocity * dt
   → 世界边界 clamp（超界提示 "leaving the known world"）
   → 高度 clamp → 掉出世界则 recoverVehicle()
```

#### 7.4.1 操控改版 + 三个飞行 bug（2026-12-21）

Mia 反馈三个问题，并要求飞船和主角都改成纯上下左右（备份在 `_backup_before_controls/`）：

| 按键 | 步行 | 飞船 |
|---|---|---|
| ↑ ↓ | 上 / 下走 | 前进 / 后退（后退最高半速） |
| ← → | 左 / 右走 | **左右转向，镜头跟着转** |
| W / S | 上 / 下走 | **升高 / 下降** |
| A / D | 左 / 右走 | 左 / 右转向（同 ←/→） |
| Space / Shift | — | 备用的升高 / 下降 |
| E | 交互 | 降落台旁自动降落；在岛上空 = 原地降落并自动下船；虚空上方不能下船 |

- 当天先改成了飞船纯平移（不转向、镜头固定），Mia 试玩后觉得少了原来"左右转船、视角跟着变"的感觉，于是飞船恢复转向：←/→ 转、↑/↓ 前后、W/S 升降。`forwardSpeed` 可为负（后退），松键时 `approachZero()` 减速到 0。下船时飞船保持原朝向停放。步行仍是纯上下左右。
- **bug 1：停在半空就再也上不去**。根因：在半空（甚至虚空上方）按 E 也能下船，`animateWorld()` 会把没人驾驶的飞船按地面高度摆放，于是飞船停在虚空里，玩家被限制在岛上，永远够不到。现在 `exitVehicle()` 有安全规则：下方没有岛 → 不下船，提示 “No ground below!”；在岛上空但还在空中 → `startAutoLandingAt()` 原地降落（落点用 `clampToWalkArea()` 拉回可走区域），并设 `autoLandThenExit = true`，落地后**自动下船**；这种降落中再按 E 不会取消（只有降落台降落可按 E 取消），并且飞船停放点、玩家落脚点都被拉回岛的可走圆内。
- **bug 2：一直左拐会疯狂转圈**。根因有两个：旧飞船 A/D 是转向、相机跟着转；以及按键表用 `event.key` 记录，按着 Shift 再按 A 记的是 `'A'`，先松 Shift 再松 A 时抬起的是 `'a'`，`keys.A` 永远卡在 true → 一直转。现在 `keyName(event)` 优先读物理键 `event.code`（大小写、中文输入法都不影响），窗口失焦 / 切标签 / 松开 Cmd 时 `releaseAllKeys()` 清空按键；转向只在真正按住 ←/→ 时发生。
- **bug 3：结束 free explore 时突然“加重力”掉进深渊**。同 bug 1：在虚空上方下船后，飞船被拉回地面高度（看起来像突然有了重力）掉进虚空。现在不允许在虚空上方下船，问题随之消失。另外 Space 键在 keydown/keyup 都 `preventDefault()`，不会再“按到”上一次点过的按钮（例如 Free explore）。

- **刚出传送门走路会“漂移”**：走进传送门按 E 会播放一次 `interact` 动作，播完之前 `updatePlayerAnimations()` 不会切到走路动作，所以人在滑动、腿不动。现在只要开始走路就立刻结束 interact，切到 walk（对所有交互都生效）。
- **localhost 缓存串项目**：Starter Project 和本项目都在 `localhost:8000` 上跑，浏览器会把 Starter 的 `style.css` 当成本项目的用，导致布局错乱、欢迎面板看不见却挡住操作。`index.html` 里 `style.css` / `model-library.js` / `game.js` 加了 `?v=` 版本号，**以后改了这几个文件就把版本号改一下**。

自动降落是**独立状态机**：`findLandingPadAvailable()` → `landingAvailable` → 按 E → `startAutoLanding()` → `updateAutoLanding(dt)` 在 `autoLandDuration` 内插值到台面 → `onArriveIsland(pad.index)`。

### 7.5 能量与任务系统（核心）

**唯一的能量入口**：

```js
function addEnergy(amount) {
  energy += amount;
  if (currentIsland === 0) energyCollectedOnRobot += amount;
  updateEnergyDisplay();
  updateMissionHUD();
  checkMissionProgress();     // 立刻判定
}
```

调用者只有：水晶收集（+5）、宝箱奖励（+10/20/30）。

七个目标（`MISSION_OBJECTIVES`，索引 0..6）：

| # | id | 判定条件 | 判定时机 |
|---:|---|---|---|
| 1 | `energy20` | `energyCollectedOnRobot >= 20` | 每次 `addEnergy` |
| 2 | `chest` | `chestsOpenedCount() >= 1` | 每次 `addEnergy`（开箱会给能量） |
| 3 | `research` | `visitedIslands[1] === true` | 到达时 + 每帧 |
| 4 | `energy30` | `energy - energyBaseline >= 30` | 每次 `addEnergy` |
| 5 | `unlockEnergy` | `energy >= 50` → `unlockEnergyIsland()` | 每次 `addEnergy` + 每帧兜底 |
| 6 | `reachReactor` | 在 Energy 岛且距岛心 ≤ 4.5 | 每帧 |
| 7 | `activate` | 按 E 交互反应堆 → `activateReactor()` | 交互回调 |

状态机：

```
energy20 ─► chest ─► research ─► energy30 ─► unlockEnergy ─► reachReactor ─► activate
                                                                              │
                                                              missionComplete = true
                                                                              │
                                                  finishMission() 延迟 1.6s 显示结算屏
                                                                              │
                                          ┌───────────────────────────────────┴──────────┐
                                    Play again                                    Free explore
                                   restartGame()                                  enterFreeExplore()
```

结算屏还有第三个出口 **Visit Creator's Website ↗**：`index.html` 里 `#personal-site` 是一个普通 `<a target="_blank">` 链接，指向 https://miaoyazhong.github.io（新标签页打开，游戏状态不变、不需要 JS）。样式在 `style.css` 的 `.site-btn`（青→紫全息描边）。改网址或文字只需改这个 `<a>`。备份：`_backup_before_site_button/`。

设计上必须知道的四件事：

1. **顺序闸门**：能量岛解锁只会在第 5 个目标"当前"时发生（`checkMissionProgress` 与 `updateMission` 都带这个条件）。玩家提前攒到 50 能量也不会提前开门——这是有意的节奏控制，不是 bug。
2. `energyBaseline` 在每次 `completeObjective()` 推进时被设为当时的总能量，所以第 4 目标是"相对值"。
3. Robot 岛上的**宝箱奖励也算进第 1 目标**（因为都走 `addEnergy`，且 `currentIsland === 0`）。
4. `missionComplete` 是终态；`gameWon` 只控制"结算屏是否挡操作"，两者不要混用。

### 7.6 统一岛屿到达系统（关键抽象）

为了让"传送门到达"和"飞过去降落"行为一致，所有到达都收敛到一个函数：

```
teleportTo(i) ─────┐
自动降落完成 ───────┼──► onArriveIsland(i)
飞行贴地着陆 ───────┘         │
                              ├─ isIslandAccessible(i) 守卫（锁定岛直接 return）
                              ├─ currentIsland = i
                              ├─ 首次到达 → visitedIslands[i] = true + 岛名横幅 + checkMissionProgress()
                              └─ updateMissionHUD()
```

配套的查询与守卫函数：

- `isIslandAccessible(i)`：Energy 岛要求 `energyIslandUnlocked`，其余恒真。
- `setEnergyIslandVisibility(v)`：批量切 `energyIslandObjects` 的 `visible`。
- `findIslandAt / findLandingIsland / nearestIslandIndex`：都用 2D 距离 + 岛半径判定，并且**跳过未解锁的 Energy 岛**，防止"飞过去就算到达"的漏洞。

### 7.7 HUD 与通知队列

DOM 引用集中在 `[GAME CODE] 4` 之后的常量区（`scoreLabel`、`missionPanel`、`objectiveToast` 等），全部 `getElementById` 一次取好，不在循环里查询。

目标完成提示是**非阻塞队列**：

```
completeObjective() → enqueueObjectiveNotification()
                        → objectiveQueue.push({name, reward, detail})
                        → processObjectiveQueue()
                              · objectiveShowing 为 true 就等待
                              · 取出队首 → showObjectiveToast() → 2100ms 后加 .leaving
                              → 2600ms 后 objectiveShowing=false，取下一个
```

`objectiveFadeTimer` 与 `objectiveQueueTimer` **必须分开**：共用一个变量会导致 `clearTimeout` 把"队列推进"也取消，提示只显示第一条。

`isCompletionScreenOpen()` = `gameWon && !freeExplore`，它被 `controlMode()` 复用，从而一次性冻结行走与载具控制，不必到处加判断（E 键交互由 `keydown` 的优先级链单独拦截）。

### 7.8 自定义模型管线

分三层，职责清晰：

```
models/model-library.js
  MODEL_CONFIG（声明式配置） → load()（每模型只请求一次，Promise 缓存）
                            → clone()（几何体共享 / 骨骼独立）
                            → update()（统一 tick mixer）
                            → dispose()（释放 geometry/material/texture）

game.js
  useModel(group, name, opts, onApplied)   // 占位物还在 → 先显示占位
        ↓ 加载完成后
  applyModelSlot()                          // 隐藏占位 mesh，把模型挂进同一个 group
                                            // group 仍负责位移/自转/隐藏 → 玩法不变

  spawnModel(name, {x, z, collide, interactive, ...})   // 新增纯模型（无占位物）
```

关键字段（`MODEL_CONFIG` 条目）：

| 字段 | 说明 |
|---|---|
| `url` | 相对 `index.html` 的路径 |
| `fitHeight` / `fitRadius` / `scale` | 三选一。用包围盒算缩放，**不要手猜 Blender 导出比例** |
| `anchor` | `'center'`（默认）/ `'bottom'`（底部贴 pivot，适合站立角色与道具） |
| `rotationDeg` | 角度制，对 Blender 友好 |
| `useAnimations` | `true` = 自动循环第一个 clip；玩家机器人用 `false`（自己管） |
| `unique` | 骨骼模型必须 `true`，否则多实例共享骨架会互相拉扯 |
| `collide` / `interactive` | 仅 `spawnModel()` 使用 |
| `trueColors` | `true` = 贴图按画的颜色显示（修"自己的角色太暗"，见下方 7.8.1） |
| `envLight` | `0~1.5`，四周柔和白色"摄影棚"光，接近 Blender/Tripo 预览的光照；需 `ModelLibrary.setRenderer(renderer)`（`game.js` 已调用） |
| `selfLight` | `0~0.5`，贴图自发一点光，夜景再暗也不会变黑，并让贴图里的粉色灯光显出来 |

当前两个条目：

| 名称 | 文件 | 关键设置 | 备注 |
|---|---|---|---|
| `crystal` | `Crystal by iPoly3D - WzWPKHFMkL.glb` | `fitHeight 1.75`（实例再按 `1.7 * size` 覆盖）、`anchor center`、`unique false` | 多实例共享几何体与材质 |
| `robot` | `robot.glb` | `fitHeight 2.7`、`anchor bottom`、`rotationDeg.y 180`、`useAnimations false`、`unique true`、`trueColors true`、`envLight 0.9`、`selfLight 0.12` | 节点内部缩放为 100，原点在身体中部 |

#### 7.8.1 角色太暗（2026-12-10 修复）

**现象**：放进自己的角色（Tripo/Blender 导出的 .glb）后，游戏里几乎是一团深蓝黑色，跟建模软件里银白 + 藏青 + 粉色灯光的样子差很多。

**原因**（三个叠加）：

1. 本游戏用 three r149 的**旧色彩管线**：`renderer.outputEncoding` 是默认的 Linear，且 bloom 自定义 shader 直接输出，不做 sRGB 转换和色调映射。场景里所有手挑的 hex 颜色都是按这个管线调的。
2. GLTFLoader 会把 baseColor 贴图标记成 `sRGBEncoding`，于是贴图先被"解码变暗"一次，却没有在输出时"编码变亮"回去 → 中间灰几乎变黑。
3. 场景灯光全是蓝紫色夜光（月光 0x9fb8ff、半球光偏蓝），又没有环境贴图，PBR 材质只剩一点蓝光。

**修法**（只改模型自己，岛上其它东西一点不变）：在 `MODEL_CONFIG` 条目里加 `trueColors` / `envLight` / `selfLight`。实现见 `model-library.js` 的 `applyTrueLook()`：贴图改成 Linear（按原样显示）、挂一个程序生成的灰色"摄影棚"环境贴图（`getStudioEnvironment()`，PMREMGenerator，全局只生成一次）、用贴图本身做一点 emissive。

**调节**：还是暗 → 调高 `envLight`（如 1.2）或 `selfLight`（如 0.2）；太亮发白 → 调低。新加的角色 .glb 直接复制 `robot` 条目里这三行即可。

**为什么不直接改成 `outputEncoding = sRGBEncoding`**：那样全场景所有颜色都会变亮发灰，蓝色全息夜景要整体重调，bloom shader 也要改。若以后升级 three.js，再统一迁移到正确的色彩管线（见 §11.8）。

玩家动画状态机（`game.js` 内，模型加载后生效）：

```
        ┌──────── idle (Idle_Subtle, LoopRepeat) ◄──────────┐
        │  0.22s crossfade                                   │
        ▼                                                    │
     walk (Walk, LoopRepeat) ──按 E 交互──► interact (Interact, LoopOnce)
                                               │ 'finished' 事件
                                               └─ playerInteracting = false → 回到 idle/walk
```

- clip 名**大小写/空格/下划线全部归一化**后匹配，先精确再包含：`findPlayerClip()`。实际文件里的名字是 `Idle_Subtle`、`Walk`、`Interact`，与需求文档写的 `idel subtle` / `walk1` 不一致，靠这个容错解决。
- mixer 只创建一次（`setupPlayerAnimations`），每帧 `update(min(dt, 0.1))`。
- `playerModelReady === false` 时，盒子机器人保留，并且继续做手写的弹跳/摆腿；置 true 后这些假动作关闭。

### 7.9 个人记忆 + 左侧「About Me」面板（Personal Memory，Phase 1–5）

一条**与七目标任务、能量系统完全独立**的副线。Phase 5（2026-12-09）起，原来的「MY STORY」按钮 + 弹窗日志被替换为**左侧常驻的半透明 About Me 面板**：六条特质做成六张**个人标签卡**。未发现时卡片是 **Locked**（🔒、虚线、斜纹底，不显示任何内容，悬停只给一句寻找提示 `hint`）；在世界里发现后，卡片翻转解锁，显示图标 + 标题 + 一句话，并带上自己的插画细节（`theme`：猫耳+爪印、天线+电路、流动蓝色+星光、月亮夜空、纸箱+散落小物、被划掉的音符；`deco`：卡上的三个小装饰符号），悬停/点击展开详细描述。面板不暂停游戏，M 键或点击标题折叠/展开；宽度 ≤760px 或高度 ≤560px 时默认折叠成小圆标。

**数据配置**（`PERSONAL_FACTS`，`game.js` 顶部 `[CUSTOMIZE]` 区，面板唯一数据源）：字段 `id / title / icon / short / desc / hint / theme / deco`。每个 `theme` 对应 `style.css` 里 `THEMED TAG CARDS` 区的一个 `.theme-<name>` 样式块。

| # | id | 图标 | 触发方式 |
|---|---|---|---|
| 1 | `cat_personality` | 🐱 | Guide NPC 对话（`NPC_DIALOGUE.guide.fact`） |
| 2 | `robot_lover` | 🤖 | Research NPC 对话（`NPC_DIALOGUE.research.fact`） |
| 3 | `blue_lover` | 💙 | 检查 Robot 岛左后方的**巨大蓝色水晶**（`GIANT_CRYSTAL_SPOT`，`inspectGiantBlueCrystal()`） |
| 4 | `night_owl` | 🌙 | 数据终端第一条记录 NIGHT LOG（`TERMINAL_INTRO[0].fact`） |
| 5 | `always_moving` | 📦 | 检查搬家箱 **且** 访问过非 Robot 岛（双条件，见下） |
| 6 | `not_music_person` | 🎵 | 按起点旁传送门边的**坏收音机**（`BROKEN_RADIO_SPOT`，`pressBrokenRadio()`；怎么按都没有音乐） |
| 7 | `research_work` | 🐟 | Research 岛上的**研究展示缸**（`WORK_TANK_SPOT`，`inspectWorkTank()`），弹出作品照片 + 介绍；这是带 `special/opensWork` 的**精选作品卡**，解锁后卡片里有 "View my work ▸" 按钮可再次打开 |

**核心函数**：

- `discoverPersonalFact(factId)` —— 唯一解锁入口，**幂等**、未知 id 静默忽略；调用 `renderAboutMePanel(factId)` 点亮对应行（短暂紫色高光，若面板折叠则自动展开）并弹 toast；不碰能量/任务。最后一条首次解锁时改用 `showJournalCompleteToast()`。
- `renderAboutMePanel(justFoundId?)` —— 按 `PERSONAL_FACTS` 生成所有行、更新「Found in the world n / 6」计数，全部找到时显示 `#about-me-final` 收尾文案。
- `setAboutMeCollapsed(bool)` / `toggleAboutMePanel()` —— 折叠/展开（M 键、标题按钮）。面板**不接入** `controlMode()`，因为它不阻挡操作。
- `showPersonalDiscoveryToast()` —— 独立通知，用 `personalDiscoveryTimer`（**不与** objective 的两个 timer 共用）。
- 样式在 `style.css` 的 `ABOUT ME PANEL` 区，`--about-width` 控制宽度。

**always_moving 的双条件**（Phase 3，说明"发现顺序无关"）：

```
checkMovingMemoryDiscovery():
  if (!movingBoxInspected) return;                 // 没看箱子
  if (discoveredFacts.has('always_moving')) return; // 已解锁
  if (!visitedIslands.some((v,i)=> i>0 && v)) return; // 没去过别的岛
  discoverPersonalFact('always_moving');
```

在**两处**调用：① `inspectMovingBox()` 末尾（看箱子后）；② `onArriveIsland()` 首次到达分支（到新岛后）。因此"先看箱后飞"和"先飞后看箱"都能解锁。`inspectMovingBox()` 复用现有 dialogue 面板显示台词，设 `dialogueOpen=true` 以暂停操作、走现有 `closeDialogue()`。

**数据终端的固定记录**（`TERMINAL_INTRO`）：现在只剩 1 条个人记录 NIGHT LOG，**固定第一条出现**；之后是 `TERMINAL_MESSAGES` 的 10 条趣味消息随机出。`terminalReadCount` / `terminalMessageIndex` 在 `restartGame()` 里归零。

**记忆道具**（2026-12-09 新增，让三条记忆分散到不同地点）：
- 巨大蓝色水晶 `makeGiantBlueCrystal()`：复用同款 `crystal` 模型，`fitHeight` 放大到 5.1 并用 `tint/glow` 调成深蓝，悬浮在发光底座上缓慢旋转；**不是**可拾取水晶（不在 `crystals` 数组里）。碰撞半径 1.8，交互距离 3.6。
- 坏收音机 `makeBrokenRadio()`：木箱 + 歪着的收音机 + 弯天线 + 有气无力闪烁的红灯。每按一次会抖一下（`userData.shake`），第一次按显示带记忆的文案并解锁，之后循环几句"还是没声音"（`BROKEN_RADIO_LINES`）。`brokenRadioPresses` 在 `restartGame()` 归零。
- 两个道具都复用现有 dialogue 面板（`showPropMessage()`），动画在 `animateMemoryProps()`（`gameLoop` 中调用）。

**MY WORK 作品展示**（2026-12-09 新增）：
- 数据在 `game.js` 的 `MY_WORK`（标题、标签、英文介绍、照片路径），照片在 `images/bionic-fish-tail.jpg`（原图 HEIC 已转成 1400px JPG）。
- `makeWorkTank()`：底座 + 透明玻璃缸 + "水" + 全息鱼尾（`THREE.Shape` 叉形尾鳍 + 紫色底座，左右摆动）+ 上升气泡；放在 Research 岛相对坐标 `WORK_TANK_SPOT`。
- 弹窗 `#work-panel`（`openWorkPanel()` / `closeWorkPanel()`，状态 `workOpen`）已接入 `controlMode()`，E / Esc / Close 关闭，`restartGame()` 会关掉它。小屏下照片和文字改为上下排列。
- 想换作品：替换 `images/` 里的照片并改 `MY_WORK` 即可。

**环境装饰**（非玩法系统，Phase 2/3）：`makeNightClock(x, z, timeText)` 用 canvas 纹理显示**固定**时间（`11:58 PM` / `1:26 AM` / `2:47 AM`），不是实时钟、不读玩家电脑时间；`makeMovingBoxScene(x, z)` 在悬浮艇旁摆一组货箱 + "NEW HOME?" 标志 + 纪念物，主箱组可交互。

**重置语义**（务必遵守）：
- `restartGame()` → `resetPersonalJournal()`（清空 `discoveredFacts` + `movingBoxInspected`）+ 终端计数归零。
- `enterFreeExplore()` → **不重置**，保留所有已发现记忆。
- 不引入 `localStorage` 或任何持久化。

**Research Robot 的位置**（Phase 3 后调整）：`NPC_SPOTS` 里 research 的坐标是 `[104, -1]`（Research 岛绝对坐标，站在研究站旁），因此解锁 `robot_lover` 需要先到 Research 岛。NPC 的碰撞体用 `spot[0], spot[1]` 生成，只改这一处坐标即可整体移动。其 `baseY = 0.15`（idle 浮动中心，避免脚陷地），guide 保持 `0`。

---

## 8. 不变量（改代码前必读）

违反下面任意一条，都会以"看起来像玄学"的方式坏掉：

1. `energy` 只能由 `addEnergy()` 增加；`restartGame()` 里归零是唯一例外。
2. `islands[0]` 必须是 Robot 岛，`ENERGY_ISLAND_INDEX === 2`，三个数组（`ISLAND_LAYOUT` / `islands` / `LANDING_PADS`）索引对齐。
3. Energy 岛的任何新物件都要进 `energyIslandObjects`，否则锁定期可见。
4. 岛屿到达只能走 `onArriveIsland()`，不要在别处直接写 `currentIsland = x`（否则会漏掉首次到达事件与任务判定）。
5. 新增可交互物必须同时提供 `interactInfo`，用 `collectGlowMeshes` 收集高亮网格，并 `registerInteractable`（缺 `glowMeshes` 只是没有高亮，不会报错）。
6. 切换控制模式（进/出载具、传送、重开）时必须重置 `autoLanding*` 与 `landingAvailable*` 及飞行状态，否则会残留"LANDING AVAILABLE"提示。`engineTrail` 目前只在 `restartGame()` 中清理，新增传送/退出路径时请一并处理。
7. 新增 HTML 面板必须有对应 `.hidden` 的初始 class，并接入 `controlMode()`，否则玩家能在面板后面走动。
8. 动画必须用 `AnimationMixer` + `dt`，禁止在循环里 `new` mixer 或按帧累加固定值。
9. 模型加载失败必须"降级到占位物"，不能抛异常中断 `buildWorld()`。
10. 两个通知 timer 不可合并（见 §7.7）。
11. 个人记忆解锁只能走 `discoverPersonalFact()`，且不得在里面碰 `energy` / `missionObjective`。About Me 面板的内容只来自 `PERSONAL_FACTS`，不要在 HTML 或别处重复写特质文字；未发现的卡片不得渲染 `title / short / desc`。
12. 个人记忆的 reset 只在 `restartGame()`（经 `resetPersonalJournal()`），`enterFreeExplore()` 必须保留发现；不得新增 `localStorage`。
13. 任何"可拾取物"的坐标都必须离 `obstacles` 圆心 ≥ `r + PLAYER_RADIUS(0.4) + crystalPickupDistance`，否则玩家被碰撞推在外面、永远捡不到（2026-12-09 修过 Energy 岛反应堆里的两颗水晶）。

---

## 9. 常见改动配方

**加一颗水晶**：往 `CRYSTAL_SPOTS` 追加 `[x, z, size]`。`totalLabel` 会自动更新。
> 放之前先确认它**不在障碍物碰撞圈里**（见 §3.2 的提示）：离每个 `obstacles` 圆心至少 `r + 1.5`，否则这颗水晶会"嵌"在建筑/反应堆里且永远收不到。

**加一座岛**：
1. `ISLAND_LAYOUT` 追加 `[x, z, radius, 'Name']`；
2. `LANDING_PADS` 追加同序的相对坐标；
3. `buildWorld()` 里用 `createFloatingIsland()` 创建并 `islands.push()`；
4. 若要传送门，`PORTAL_SPOTS` 追加，并确认索引 2/3 的相对坐标分支（当前是硬编码，超过 4 个门需重构成"按岛索引判断"）。

**加一个 NPC**：`NPC_SPOTS` 追加 `[x, z, 'guide']`，并在 `NPC_DIALOGUE` 加同名条目（`lines` 是数组，会顺序显示）。

**加一条个人事实**（复用左侧 About Me 面板，不新建面板）：
1. `PERSONAL_FACTS` 追加 `{ id, title, icon, short, desc, hint }`，面板会自动多出一行；
2. 选一个触发点，在对应处调用 `discoverPersonalFact(id)`：
   - NPC 对话 → 给 `NPC_DIALOGUE[type]` 加 `fact: 'id'`；
   - 终端记录 → 往 `TERMINAL_INTRO`（固定先出）或 `TERMINAL_MESSAGES`（随机）加 `{ title, text, fact }`；
   - 环境触发 → 复用 `discoverPersonalFact` + 现有事件（如 `onArriveIsland` / 交互回调），必要时仿 `checkMovingMemoryDiscovery()` 做多条件；
3. 计数与收尾文案由 `renderAboutMePanel()` 自动处理，无需额外代码。

**加一个自定义模型**：把 `.glb` 放进 `models/`，在 `MODEL_CONFIG` 加条目，然后：
```js
spawnModel('tree', { x: 6, z: -4, collide: 1.2, rotationDeg: { y: 45 } });
```
若要替换已有物件的外观，用 `useModel(group, 'tree', { fitHeight: 4 })`，并保留原 group 作为"位置与逻辑载体"。

**加一个任务目标**：
1. `MISSION_OBJECTIVES` 追加 `{ id, name, reward, text }`；
2. `checkMissionProgress()` 的 `switch` 加 `case`；
3. 若依赖新事件，在事件发生处调用 `checkMissionProgress()`（或确保 `updateMission()` 每帧能判到）；
4. 注意 `missionObjective` 的推进与 `energyBaseline` 的重设由 `completeObjective()` 统一处理。

**调整解锁节奏**：改 `ENERGY_ISLAND_UNLOCK_COST`，并确认 `missionObjective` 的第 5 项仍是 `unlockEnergy`。

**改按键**：键位分散在 `keydown`/`keyup` 与 `movePlayer()`/`moveVehicle()` 中，`keys` 是原始 `event.key` 映射；改的时候两处都要改，并检查 `preventDefault` 只对方向键生效。

---

## 10. 调试与排错

控制台前缀：

| 前缀 | 来源 | 典型信息 |
|---|---|---|
| `[models]` | `model-library.js` | 加载耗时、包围盒尺寸、clip 数量、失败原因与文件路径 |
| `[player]` | `game.js` | 实际 clip 名、状态映射结果、缺失 walk clip 警告 |
| `[game]` | `game.js` | 模型替换成功提示（无全局错误钩子，未捕获异常直接进浏览器控制台） |

| 现象 | 最可能原因 | 处理 |
|---|---|---|
| 控制台报 GLB 404 / CORS | 用了 `file://` 或路径大小写不符 | 起 http server；检查 `MODEL_CONFIG.url` |
| 模型巨大/极小 | 没设 `fitHeight`，或 GLB 内部节点缩放异常 | 设 `fitHeight`，看 `[models] loaded ... size x×y×z` 日志 |
| 模型陷进地面 / 悬空 | 原点位置 + `anchor` 不匹配 | 站立角色用 `anchor: 'bottom'` |
| 模型背对前进方向 | 模型朝向 +Z，控制器朝向 -Z | `rotationDeg: { y: 180 }` |
| 装饰机器人 / NPC 背对镜头 | 新模型的脸建在 -Z 面，但没有转身 | 在工厂函数里加 `rotation.y = ROBOT_FACING` |
| 走路时模型抖/飘 | 假弹跳未关闭 | 确认 `playerModelReady` 为 true |
| 两个角色动作同步 | 骨骼模型被共享 | `unique: true` |
| 提示只弹第一条 | 两个 timer 共用了变量 | 保持 `objectiveFadeTimer` / `objectiveQueueTimer` 分离 |
| 锁定期的能量岛可见 | 新物件没进 `energyIslandObjects` | 补 push |
| 任务卡住不推进 | 判定挂在 `addEnergy` 上，但该行为没走这个入口 | 改为调用 `addEnergy()` 或补 `checkMissionProgress()` |
| 刷新后模型不出现但游戏正常 | 加载失败静默降级 | 看 `[models] ✗` 的 reason |
| 自己的角色/模型在游戏里比建模软件暗很多 | 旧色彩管线 + 贴图 sRGB 解码 + 只有蓝色夜光 | `MODEL_CONFIG` 加 `trueColors: true, envLight: 0.9, selfLight: 0.12`（见 7.8.1） |

**手动验收清单**（本仓库没有自动化测试，改完按此走一遍）：

1. 欢迎面板 → Begin mission → 方向键/WASD 上下左右走、相机跟随且不旋转；按住 Shift 按 A 再先松 Shift，不会一直走（按键不卡）。
2. 撞建筑/机器人被挡住；走到岛边不会掉下去。
3. 吃水晶 +5，计数与能量同步；宝箱开启有动画、+10/+20/+30。
4. 上船飞行 → HUD 出现 → ↑↓ 前后、←→ 转向且镜头跟随、W/S 升降、半空停住后 W 仍能升高 → 虚空上方按 E 不能下船 → 岛上空按 E 原地降落、再按 E 下船且能走回飞船 → 降落台提示 → E 自动降落 → 到达事件触发。
5. 传送门往返；Energy 岛传送门在 50 能量前不可用且整岛不可见。
6. 七个目标依次完成，顶部提示不重叠、不阻塞操作，2~3 秒自动消失。
7. 结算屏 → Play again（全部重置、欢迎面板重现）→ 再通关 → Free explore（不重置、原地可动、不再弹屏）。结算屏的 Visit Creator's Website ↗ 在新标签页打开个人网站，原游戏页不受影响。

---

## 11. 已知限制与技术债

按优先级排序，接手时建议知悉：

1. **行走是"每帧固定位移"**（`CONFIG.moveSpeed = 0.13`/帧）。144Hz 屏幕上比 60Hz 快 2.4 倍。飞行已经用了 `dt`，行走与相机平滑尚未迁移。修法：改成 `speed * dt`（需同时把 `moveSpeed` 换算成单位/秒，约 7.8）。
2. **`game.js` 单文件约 4900 行**，全局变量与 DOM id 强耦合，无模块边界。继续扩张前建议按 `world / player / vehicle / mission / ui` 拆分（保持传统脚本 + IIFE 即可，不必上构建工具）。
3. **无存档**。刷新即从头开始；`restartGame()` 同时承担"首次初始化"，任何新状态都要在它里面重置，容易漏。
4. **无触屏支持**。只有键盘；移动端只能看不能玩。
5. **收集/提示判定读的是 `player.position`**，而飞行时玩家被隐藏、位置冻结在登船点。因此停在某颗水晶旁起飞，可能在半空中"吃到"它。优先级低，修法是在 `vehicleMode` 时跳过 `checkForCrystals` / `updateInteraction`。
6. **`PORTAL_SPOTS` 的相对坐标分支是硬编码的 `index === 2 / 3`**，加到第 5 个门就会错位。
7. **无自动化测试**，验证依赖控制台日志与手动走查。
8. `THREE` 为 r149 的 UMD 版本，材质/色彩管理是旧行为（`outputEncoding` 而非 `outputColorSpace`），升级 Three 需要一并检查 bloom 与光照。自定义 GLB 角色目前靠 `trueColors/envLight/selfLight` 单独补光（§7.8.1）。

---

## 12. 演进历程（简版）

项目不是一次性设计出来的，而是"每阶段加一层、始终可玩"地长出来的。仓库根目录保留了 9 个快照，可以直接对比。

| 快照 | `game.js` 行数 | 里程碑 |
|---|---:|---|
| `treasure-island-v1-original` | 514 | 起点：绿色草地小岛、金币收集、行走与第三人称相机 |
| `treasure-island-v2-atmosphere` | 1299 | 视觉重构：金属机器人岛 + 能量核心 + 建筑/机器人/无人机/全息屏；星空、行星、星云；两遍 bloom；金币→水晶 |
| `treasure-island-v3-stage1-interaction` | 1476 | Stage 1：通用交互系统（靠近提示 + E 触发）+ 测试控制台 |
| `treasure-island-v4-stage2-chests` | 1729 | Stage 2：宝箱（开盖动画、能量奖励、粒子） |
| `treasure-island-v5-stage3-crystals` | 1813 | Stage 3：水晶收集结算与能量爆发反馈（`collectEnergyCrystal` / `spawnCrystalBurst`） |
| `treasure-island-v6-stage4-npc-dialogue` | 2021 | Stage 4：NPC 对话系统（`createRobotNPC` / `openDialogue`） |
| `treasure-island-v7-stage5-hovercraft` | 2243 | Stage 5：可驾驶悬浮艇 |
| `treasure-island-v8-stage6-islands` | 2725 | Stage 6：三岛世界 + 传送门（`createFloatingIsland` / `makePortal` / `teleportTo`）+ 数据终端面板 |
| `treasure-island-v9-flight-WIP-backup` | 3069 | 无缝飞行的 WIP 备份（`moveVehicle` / `findLandingIsland` / `recoverVehicle`）；自动降落与降落台尚未加入 |
| **当前 `Sample project-Robot island/`** | **4911** | 任务系统、通知队列、统一岛屿到达、GLB 模型管线、动画机器人、**个人记忆日志（六事实）** |

三个阶段看这条曲线：

**① 原型期（v1–v2，514 → 1299）**：先把"能走能捡"跑通，再整体换皮。这一阶段定下了沿用至今的骨架——`CONFIG` / `COLORS` / 布局数组 / `makeXxx()` 建模 / 单一 `gameLoop()`。

**② 玩法堆积期（v3–v8，1476 → 2725）**：每个 Stage 引入一个新系统，但都遵守同一套接入方式：几何体工厂 + 布局数组 + `registerInteractable`。因此后期的箱、NPC、船、门可以共存而不互相污染。

**③ 系统整合期（v9 → 当前，3069 → 4911）**：重点从"加内容"转为"连接与收敛"，然后再叠一层"叙事"。分两波：

- **任务/反馈/空间/资源四层**（v9 → 4301）：任务层（7 目标、`addEnergy` 唯一漏斗）、反馈层（顶部队列提示 + 结算屏双出口）、空间层（`onArriveIsland` 统一到达、Energy 岛整体隐藏）、资源层（GLTFLoader + `MODEL_CONFIG` + 动画机器人，占位物兜底）。
- **个人探索叙事层（Phase 1–4，4301 → 4911）**：在不碰任务与能量系统的前提下，新增一套**独立的「个人记忆日志」副线**——六条关于创作者的事实，通过 NPC 对话、数据终端记录、搬家箱 + 跨岛探索逐步解锁，最后 6/6 时给一段收尾文案。期间还顺手做了两处美术/布局打磨：Research Robot 从 Robot 岛挪到 Research 岛并重建了更精致的建模（圆润躯干、胸甲、手臂、全息环、发光脚）。最后还修了一处坐标 bug：Energy 岛反应堆碰撞圈（r=3.0）内的两颗水晶永远收不到，已重新排布到岛心外 6 单位的南侧弧形上。

这条路径的代价也很明确：所有系统最终压在一个近 4900 行的文件里（见 §11.2）。下一步若要继续扩展，优先做模块拆分与行走 `dt` 迁移，而不是继续加内容。

---

## 13. 给 AI 助手的协作约定

如果你是被请来改这个项目的 AI，请按以下顺序建立上下文，能显著减少误改：

1. **读 `CONFIG` 与布局数组**（§3）——90% 的"改需求"其实只改这里。
2. **读 `buildWorld()`**（§5）——它决定了场景里有什么、谁引用了谁。
3. **读 `gameLoop()` 的调用顺序**（§6）——判断你的改动应该挂在哪一步之后。
4. **读 §8 不变量**——这是历史踩坑的浓缩。
5. 需要改某个行为时，用函数名 grep 而不是行号。

修改原则：

- 不要重写整个文件；按"最小必要改动"扩展，保留现有注释风格（英文注释 + `[CUSTOMIZE]` / `[GAME CODE]` 分区）。
- 新增逻辑优先放进现有漏斗（`addEnergy` / `onArriveIsland` / `registerInteractable` / `useModel`），不要平行造第二条路径。
- 改完至少跑：`node --check game.js`、`node --check models/model-library.js`，再按 §10 的验收清单抽查相关项。
- 不要说"已完成"而没有验证；这个项目没有测试框架，唯一的证据是语法检查 + 控制台日志 + 实际走查。
- 涉及 GLB 时，务必提醒用户通过 http 打开，而不是双击 `index.html`。

常用检索关键词：`addEnergy`、`checkMissionProgress`、`onArriveIsland`、`energyIslandObjects`、`objectiveQueue`、`controlMode`、`playerModelReady`、`useModel`、`interactInfo`、`discoverPersonalFact`、`PERSONAL_FACTS`、`checkMovingMemoryDiscovery`、`TERMINAL_INTRO`、`resetPersonalJournal`。
