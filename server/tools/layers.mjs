import { compName, layerName, color, vec2 } from './shared.mjs';

export default [
  {
    name: 'addSolid',
    description: '向合成添加纯色图层。',
    inputSchema: {
      type: 'object',
      properties: { name: layerName, color, width: { type: 'integer' }, height: { type: 'integer' }, duration: { type: 'number' }, compositionName: compName },
      required: ['name']
    }
  },
  {
    name: 'addNull',
    description: '向合成添加空对象图层。',
    inputSchema: { type: 'object', properties: { name: layerName, compositionName: compName }, required: ['name'] }
  },
  {
    name: 'addAdjustment',
    description: '添加调整图层。',
    inputSchema: { type: 'object', properties: { name: layerName, compositionName: compName }, required: [] }
  },
  {
    name: 'addShapeLayer',
    description: '添加形状图层，支持矩形/椭圆、填充与描边。',
    inputSchema: {
      type: 'object',
      properties: {
        name: layerName,
        shape: { type: 'string', enum: ['rect', 'ellipse'], default: 'rect' },
        size: vec2,
        position: vec2,
        fill: color,
        stroke: color,
        strokeWidth: { type: 'number' },
        compositionName: compName
      },
      required: ['name']
    }
  },
  {
    name: 'addShapeEx',
    description: '高级形状图层：按 items 数组创建矩形/椭圆/填充/描边/贝塞尔路径，还原 AE 嵌套形状组结构。',
    inputSchema: {
      type: 'object',
      properties: {
        name: layerName,
        shapes: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              type: { type: 'string', enum: ['rect', 'ellipse', 'path', 'fill', 'stroke'] },
              size: vec2, pos: vec2, color, opacity: { type: 'number' }, width: { type: 'number' },
              path: { type: 'object', description: 'ADBE 贝塞尔路径：vertices/inTangents/outTangents/closed' }
            },
            required: ['type']
          }
        },
        compositionName: compName
      },
      required: ['name', 'shapes']
    }
  },
  {
    name: 'addTextLayer',
    description: '添加文字图层。',
    inputSchema: {
      type: 'object',
      properties: { text: { type: 'string' }, name: layerName, fontSize: { type: 'number' }, font: { type: 'string' }, color, position: vec2, compositionName: compName },
      required: ['text']
    }
  },
  {
    name: 'styleText',
    description: '修改已有文字图层的文字内容、字号、字体、字距、对齐和颜色。',
    inputSchema: {
      type: 'object',
      properties: {
        layerName, text: { type: 'string' }, fontSize: { type: 'number' }, font: { type: 'string' },
        tracking: { type: 'number' },
        alignment: { type: 'string', enum: ['left', 'center', 'right'] },
        color, compositionName: compName
      },
      required: ['layerName']
    }
  },
  {
    name: 'setTransform',
    description: '设置图层位置、缩放、旋转、不透明度、锚点。',
    inputSchema: {
      type: 'object',
      properties: {
        layerName,
        position: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 3 },
        scale: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 3 },
        rotation: { type: 'number' },
        opacity: { type: 'number', minimum: 0, maximum: 100 },
        anchorPoint: vec2,
        compositionName: compName
      },
      required: ['layerName']
    }
  },
  {
    name: 'setBlendingMode',
    description: '设置图层混合模式，如 NORMAL / MULTIPLY / SCREEN / ADD / OVERLAY。',
    inputSchema: { type: 'object', properties: { layerName, mode: { type: 'string' }, compositionName: compName }, required: ['layerName', 'mode'] }
  },
  {
    name: 'setTrackMatte',
    description: '设置图层的轨道遮罩，把遮罩图层放在目标图层上方。',
    inputSchema: {
      type: 'object',
      properties: {
        layerName, matteLayerName: layerName,
        mode: { type: 'string', enum: ['alpha', 'alphaInverted', 'luma', 'lumaInverted', 'none'] },
        compositionName: compName
      },
      required: ['layerName', 'matteLayerName', 'mode']
    }
  },
  {
    name: 'addMask',
    description: '给图层添加蒙版，支持矩形/椭圆/自定义顶点。',
    inputSchema: {
      type: 'object',
      properties: {
        layerName, name: { type: 'string' },
        shape: { type: 'string', enum: ['rect', 'ellipse', 'path'], default: 'rect' },
        bounds: { type: 'array', items: { type: 'number' }, minItems: 4, maxItems: 4, description: '[x, y, width, height]' },
        vertices: { type: 'array', items: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 } },
        feather: { type: 'number' }, opacity: { type: 'number' },
        compositionName: compName
      },
      required: ['layerName']
    }
  },
  {
    name: 'setLayerName',
    description: '重命名图层。',
    inputSchema: { type: 'object', properties: { layerName, name: { type: 'string' }, compositionName: compName }, required: ['layerName', 'name'] }
  },
  {
    name: 'setLayerLabel',
    description: '设置图层标签颜色编号（0~16）。',
    inputSchema: { type: 'object', properties: { layerName, label: { type: 'integer', minimum: 0, maximum: 16 }, compositionName: compName }, required: ['layerName', 'label'] }
  },
  {
    name: 'setLayerEnabled',
    description: '开启/关闭图层可见性。',
    inputSchema: { type: 'object', properties: { layerName, enabled: { type: 'boolean' }, compositionName: compName }, required: ['layerName', 'enabled'] }
  },
  {
    name: 'setLayerSolo',
    description: '设置图层 solo 状态。',
    inputSchema: { type: 'object', properties: { layerName, enabled: { type: 'boolean' }, compositionName: compName }, required: ['layerName', 'enabled'] }
  },
  {
    name: 'setLayerShy',
    description: '设置图层 shy 状态。',
    inputSchema: { type: 'object', properties: { layerName, enabled: { type: 'boolean' }, compositionName: compName }, required: ['layerName', 'enabled'] }
  },
  {
    name: 'setLayer3D',
    description: '把图层切换为 3D 图层，或取消 3D。',
    inputSchema: { type: 'object', properties: { layerName, enabled: { type: 'boolean' }, compositionName: compName }, required: ['layerName', 'enabled'] }
  },
  {
    name: 'setLayerStartTime',
    description: '修改图层开始时间。',
    inputSchema: { type: 'object', properties: { layerName, time: { type: 'number' }, compositionName: compName }, required: ['layerName', 'time'] }
  },
  {
    name: 'addCamera',
    description: '添加相机图层，可选初始位置和焦距。',
    inputSchema: { type: 'object', properties: { name: layerName, position: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 3 }, zoom: { type: 'number' }, compositionName: compName }, required: ['name'] }
  },
  {
    name: 'addLight',
    description: '添加灯光图层。',
    inputSchema: { type: 'object', properties: { name: layerName, position: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 3 }, compositionName: compName }, required: ['name'] }
  },
  {
    name: 'getSelectedLayers',
    description: '读取当前活动合成里被选中的图层。',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'selectLayer',
    description: '选中指定图层。',
    inputSchema: { type: 'object', properties: { layerName, compositionName: compName }, required: ['layerName'] }
  },
  {
    name: 'deselectAll',
    description: '取消当前活动合成中所有图层的选择。',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'setLayerAudioEnabled',
    description: '开启/关闭图层音频。',
    inputSchema: { type: 'object', properties: { layerName, enabled: { type: 'boolean' }, compositionName: compName }, required: ['layerName', 'enabled'] }
  },
  {
    name: 'setLayerGuide',
    description: '把图层设为/取消 Guide Layer。',
    inputSchema: { type: 'object', properties: { layerName, enabled: { type: 'boolean' }, compositionName: compName }, required: ['layerName', 'enabled'] }
  },
  {
    name: 'setLayerTimeRemap',
    description: '开启/关闭图层 Time Remap。',
    inputSchema: { type: 'object', properties: { layerName, enabled: { type: 'boolean' }, compositionName: compName }, required: ['layerName', 'enabled'] }
  },
  {
    name: 'setLayerQuality',
    description: '设置图层质量（1=Best，2=Draft）。',
    inputSchema: { type: 'object', properties: { layerName, quality: { type: 'integer', enum: [1, 2] }, compositionName: compName }, required: ['layerName', 'quality'] }
  },
  {
    name: 'addLayerMarker',
    description: '在图层指定时间添加标记。',
    inputSchema: { type: 'object', properties: { layerName, time: { type: 'number' }, comment: { type: 'string' }, compositionName: compName }, required: ['layerName'] }
  },
  {
    name: 'getLayerMarkers',
    description: '读取图层上的所有标记。',
    inputSchema: { type: 'object', properties: { layerName, compositionName: compName }, required: ['layerName'] }
  },
  {
    name: 'setShapePath',
    description: '修改形状图层内某个贝塞尔路径的顶点/切线/闭合状态。',
    inputSchema: {
      type: 'object',
      properties: {
        layerName,
        index: { type: 'integer', minimum: 1, default: 1, description: '第几个路径，从 1 开始' },
        vertices: { type: 'array', items: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 } },
        inTangents: { type: 'array', items: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 } },
        outTangents: { type: 'array', items: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 } },
        closed: { type: 'boolean' },
        compositionName: compName
      },
      required: ['layerName']
    }
  },
  {
    name: 'precompose',
    description: '把多个图层预合成为新合成。',
    inputSchema: {
      type: 'object',
      properties: {
        layerNames: { type: 'array', items: { type: 'string' } },
        name: { type: 'string' },
        compositionName: compName
      },
      required: ['layerNames', 'name']
    }
  },
  {
    name: 'parentLayer',
    description: '设置图层父级。parentName 为空字符串则解除父级。',
    inputSchema: { type: 'object', properties: { layerName, parentName: { type: 'string' }, compositionName: compName }, required: ['layerName'] }
  },
  {
    name: 'reorderLayer',
    description: '把图层移动到指定堆叠顺序索引（从 1 开始）。',
    inputSchema: { type: 'object', properties: { layerName, index: { type: 'integer', minimum: 1 }, compositionName: compName }, required: ['layerName', 'index'] }
  },
  {
    name: 'duplicateLayer',
    description: '复制图层。',
    inputSchema: { type: 'object', properties: { layerName, compositionName: compName }, required: ['layerName'] }
  },
  {
    name: 'deleteLayer',
    description: '删除图层。',
    inputSchema: { type: 'object', properties: { layerName, compositionName: compName }, required: ['layerName'] }
  },
  {
    name: 'trimLayer',
    description: '裁切图层的入点/出点（秒）。',
    inputSchema: { type: 'object', properties: { layerName, in: { type: 'number' }, out: { type: 'number' }, compositionName: compName }, required: ['layerName'] }
  }
];
