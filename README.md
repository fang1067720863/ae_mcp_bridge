# ae-bridge

自建的 After Effects MCP 桥接层，让 AI 编程助手能够直接读写 After Effects 工程：创建合成、添加图层、打关键帧、写表达式、加效果、导出单帧等。

![alt text](image.png)

![alt text](image-1.png)
链路：**MCP 客户端 ↔ stdio JSON-RPC（Node.js）↔ 本地 WebSocket ↔ CEP 扩展面板 ↔ `evalScript` ↔ ExtendScript**。除 Node.js 外没有必需依赖。

## 功能

- 108 个 MCP 工具，覆盖合成、图层、动画、表达式、效果、文字、形状和项目文件管理
- MCP 服务零依赖：未安装 `@modelcontextprotocol/sdk` 时自动使用内置的 stdio JSON-RPC 实现
- 多客户端共用：第二个及之后启动的 MCP 服务实例自动以 peer 模式转发到已有实例，共用同一个 AE 面板连接
- 工具结果支持文本和图片两种内容，`exportFrame` 可直接返回 base64 PNG

## 环境要求

- Node.js ≥ 18
- After Effects（扩展清单要求 CSXS 11 运行时；本项目在 Windows + AE 2026 / 26.5 中文版上开发调试）

## 目录结构

```
server/
  index.mjs        MCP 服务入口：stdio JSON-RPC、桥接调度、peer 模式、90s 超时
  tools.mjs        工具清单汇总
  tools/           按类别拆分的工具 JSON Schema（project / layers / animation / effects / render / text / shapes）
  ws.mjs           零依赖 WebSocket 服务端/客户端
cep/
  CSXS/manifest.xml  CEP 扩展清单
  index.html         面板界面：连接状态、宿主版本、端口设置、日志
  js/CSInterface.js  精简版 Adobe CSInterface
  js/bridge.js       WebSocket 客户端、握手、evalScript 调度、断线重连
  jsx/tools.jsx      ExtendScript 工具库，全局入口 aeBridgeCall(payloadJsonString)
test/
  e2e.mjs            无 AE 的端到端协议验证
  mock-cep.mjs       模拟 CEP 面板
  ae-smoke.mjs       真实 AE 联调脚本
  probe-mask.jsx     在 AE 中手动运行的 API 探针
```

## 安装

1. 把 `cep/` 整个目录复制到 `%APPDATA%\Adobe\CEP\extensions\com.aebridge.mcp`。复制后该目录下应直接包含 `CSXS/manifest.xml`、`index.html`、`js/`、`jsx/`。
2. 开启未签名扩展调试模式：在注册表 `HKCU\Software\Adobe\CSXS.11` 下新建 DWORD `PlayerDebugMode`，值设为 `1`。AE 版本较新时 CSXS 主版本号可能不同（如 `CSXS.12`），以实际安装的 CEP 版本为准。
3. 重启 AE，打开菜单 `窗口 → 扩展 → AE Bridge`。面板需要保持打开，MCP 服务才能访问 AE。
4. 在 MCP 客户端中注册 stdio 服务（适用于任何支持 stdio 传输的 MCP 客户端）：

   ```json
   {
     "mcpServers": {
       "ae-bridge": {
         "command": "node",
         "args": ["<仓库路径>/server/index.mjs"]
       }
     }
   }
   ```

   `args` 必须是 `server/index.mjs` 的绝对路径。如果 `node` 不在 PATH 中，把 `command` 换成 `node.exe` 的完整路径。

5. 更新本仓库代码后，需要重新执行第 1 步并重新打开 AE 面板，JSX 工具库才会加载新版本。

### 配置

| 项目 | 默认值 | 修改方式 |
|---|---|---|
| WebSocket 端口 | `48760` | 面板中的端口输入框，同时设置环境变量 `AE_BRIDGE_PORT` |
| 监听地址 | `127.0.0.1` | 环境变量 `AE_BRIDGE_HOST` |

MCP 服务和面板的端口必须一致。

## 工具

共 108 个工具，参数说明以 `server/tools/` 下的 JSON Schema 为准。

| 类别 | 数量 | 工具 |
|---|---|---|
| 项目与合成 | 34 | `aeBridgeStatus`、`getCompState`、`getLayer`、`createComp`、`importImage`、`getProjectInfo`、`getAEVersion`、`getProjectPath`、`getActiveCompName`、`getCompInfo`、`getLayerNames`、`getLayerInfo`、`listComps`、`listFootage`、`saveProject`、`setCompDuration`、`setCompFps`、`setCompBg`、`setCompResolution`、`setWorkArea`、`setActiveComp`、`deleteComp`、`duplicateComp`、`deleteFootageByName`、`getProjectItems`、`createFolder`、`moveItemToFolder`、`renameItem`、`duplicateItem`、`deleteItem`、`replaceFootage`、`getFootageInfo`、`getShapePaths`、`buildLottery` |
| 图层 | 36 | `addSolid`、`addNull`、`addAdjustment`、`addShapeLayer`、`addShapeEx`、`addTextLayer`、`styleText`、`addCamera`、`addLight`、`setTransform`、`setLayerName`、`setLayerLabel`、`setLayerEnabled`、`setLayerSolo`、`setLayerShy`、`setLayer3D`、`setLayerStartTime`、`setLayerTimeRemap`、`setLayerAudioEnabled`、`setLayerGuide`、`setLayerQuality`、`setBlendingMode`、`setTrackMatte`、`addMask`、`setShapePath`、`addLayerMarker`、`getLayerMarkers`、`getSelectedLayers`、`selectLayer`、`deselectAll`、`precompose`、`parentLayer`、`reorderLayer`、`duplicateLayer`、`deleteLayer`、`trimLayer` |
| 动画与表达式 | 11 | `setKeyframe`、`setKeyframes`、`clearKeyframes`、`setKeyframeEase`、`setInterpolation`、`setMotionBlur`、`getKeyframes`、`setExpression`、`applyExpressionTemplate`、`addExpressionControl`、`linkProperties` |
| 效果 | 9 | `addEffect`、`setEffectProperties`、`setEffectKeyframe`、`setEffectExpression`、`removeEffect`、`duplicateEffect`、`setEffectEnabled`、`getEffectProperties`、`applyGradient` |
| 文字 | 3 | `setTextStroke`、`setTextLeading`、`setTextBaselineShift` |
| 形状 | 14 | `addShapePath`、`deleteShapePath`、`setShapeFill`、`setShapeStroke`、`setShapeOpacity`、`setShapeStrokeWidth`、`setShapeStrokeColor`、`setShapeFillColor`、`setShapePosition`、`setShapeRotation`、`setShapeScale`、`setShapeAnchorPoint`、`setShapeRect`、`setShapeEllipse` |
| 导出 | 1 | `exportFrame` |

## 协议

- 握手：CEP → `{"type":"hello","host":"AEFT",...}`；Server → `{"type":"welcome",...}`
- 调用：Server → CEP `{"id":7,"tool":"createComp","input":{...}}`
- 响应：CEP → Server `{"id":7,"ok":true,"data":{...}}` 或 `{"id":7,"ok":false,"error":"..."}`
- JSX 入口：`aeBridgeCall(payloadJsonString)`，返回 JSON 字符串

## 验证

- **无 AE 的协议验证**：`node test/e2e.mjs`（或 `npm run mock` 单独启动模拟面板），验证 MCP → WebSocket → 模拟面板 → 回传的完整链路
- **真实 AE 联调**：先重启 AE 并打开 AE Bridge 面板，再运行 `node test/ae-smoke.mjs`。脚本依次调用 38 个工具调用，结果写入 `test/ae-smoke-report.json`（已被 `.gitignore` 忽略）。其中 `importImage` 使用 Windows 自带壁纸路径，需在 Windows 上运行。

## 已知限制

- `applyGradient` 已禁用：在 AE 26.5 中文版中添加 `ADBE Vector Graphic - Gradient` 会导致 AE 崩溃，调用时直接返回错误，请在 AE 中手动添加渐变填充。
- `addMask` 只添加空蒙版：可以设置名称、羽化、不透明度和蒙版模式，不设置路径顶点，路径需在 AE 中手动绘制。
- `setTrackMatte` 只设置遮罩类型，不移动图层顺序：需确保遮罩图层位于目标图层正上方。
- `test/ae-smoke.mjs` 中的 `addTextAnimator` 调用目前会失败：ExtendScript 侧有实现，但该工具尚未在 `server/tools/` 中注册，因此没有暴露为 MCP 工具。
- 中文版 AE 的部分匹配名与英文版不同：代码已对变换组、蒙版、文字属性等做了多名称回退；遇到类似问题时，可以参考 `test/probe-mask.jsx` 的做法，在 AE 中直接探测。
- 未签名的 CEP 扩展需要开启 `PlayerDebugMode` 才能加载；JSX 以明文分发，未编译为 `.jsxbin`。
- 目前只支持 After Effects，不包含 Premiere Pro 或 DaVinci Resolve。
