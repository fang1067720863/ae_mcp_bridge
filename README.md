# ae-bridge

自建的 After Effects MCP 桥接层，协议与 Filmit 一致（stdio JSON-RPC ↔ 本地 WebSocket ↔ CEP `evalScript` ↔ ExtendScript）。

## 结构

```
server/index.mjs   MCP 服务 + 桥接调度（含 peer 模式）
server/tools.mjs   工具清单与 JSON Schema
server/ws.mjs      零依赖 WebSocket 服务端/客户端
cep/               CEP 扩展：面板 + bridge.js + jsx/tools.jsx
test/mock-cep.mjs  模拟面板，无 AE 也能验证协议
```

## 安装

1. 把 `cep/` 整个目录复制到：
   `C:\Users\10677\AppData\Roaming\Adobe\CEP\extensions\com.aebridge.mcp`
   （复制后该目录下应有 `CSXS/manifest.xml`、`index.html`、`js/`、`jsx/`）
2. 未签名扩展需开启调试模式：注册表
   `HKCU\Software\Adobe\CSXS.11` 下新建 DWORD `PlayerDebugMode = 1`（AE 版本不同则 CSXS 主版本号相应调整）。
3. 重启 AE，菜单栏 `窗口 → 扩展 → AE Bridge` 打开面板；面板需保持打开。
4. 在 CodeBuddy 的 `mcp.json` 中注册：
   ```json
   {
     "mcpServers": {
       "ae-bridge": {
         "command": "C:\\Program Files\\nodejs\\node.exe",
         "args": ["e:/ae_bridge/server/index.mjs"]
       }
     }
   }
   ```
5. 端口默认 `48760`（避开 Filmit 的 48750）。改端口时：面板输入框修改，同时设置环境变量 `AE_BRIDGE_PORT`。

## 依赖

Node ≥ 18。不强制安装依赖：未安装 `@modelcontextprotocol/sdk` 时自动使用内置 stdio JSON-RPC 实现（协议兼容）。需要官方 SDK 时运行 `npm install`。

## 协议

- 握手：CEP → `{"type":"hello","host":"AEFT",...}`；Server → `{"type":"welcome",...}`
- 调用：Server → CEP `{"id":7,"tool":"createComp","input":{...}}`
- 响应：CEP → Server `{"id":7,"ok":true,"data":{...}}` 或 `{"id":7,"ok":false,"error":"..."}`
- JSX 入口：`aeBridgeCall(payloadJsonString)`，返回 JSON 字符串。

## 工具

共 38 个工具，按类别：

- **状态/读取**：`aeBridgeStatus`、`getCompState`、`getLayer`、`getKeyframes`
- **创建/导入**：`createComp`、`addSolid`、`addNull`、`addAdjustment`、`addShapeLayer`、`importImage`、`addTextLayer`、`addTextAnimator`、`precompose`
- **变换/动画**：`setTransform`、`setKeyframe`、`setKeyframes`、`setKeyframeEase`、`setInterpolation`、`setMotionBlur`
- **表达式**：`setExpression`、`applyExpressionTemplate`、`addExpressionControl`、`linkProperties`
- **效果**：`addEffect`、`setEffectProperties`、`setEffectKeyframe`、`setEffectExpression`、`applyGradient`（已禁用）
- **图层管理**：`parentLayer`、`reorderLayer`、`duplicateLayer`、`deleteLayer`、`trimLayer`、`setBlendingMode`、`setTrackMatte`、`addMask`
- **导出**：`exportFrame`

注意：`applyGradient` 在中文版 AE 26.5 中会触发崩溃，已禁用并返回明确错误；`addMask` 当前只添加空蒙版；`setTrackMatte` 不自动移动图层顺序。详见 `STATUS.md` 第六节。

## 验证

- **真实 AE 联调**：`node e:/ae_bridge/test/ae-smoke.mjs` → 38/38 通过，含 `exportFrame` 的 PNG base64 回传（需先重开面板加载最新 JSX）
- **无 AE 协议验证**：`node test/mock-cep.mjs` + 调用 `aeBridgeStatus` / `getCompState`
- **API 探针**：`test/probe-mask.jsx` 在 AE 中手动运行，用于探测本地化 API 差异
