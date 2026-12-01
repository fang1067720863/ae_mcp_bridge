const layerName = { type: 'string', description: '图层名称' };
const compName = { type: 'string', description: '合成名称，省略则使用当前激活合成' };
const color = { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 4, description: '颜色，0~1 浮点数组，如 [1,0,0]' };
const vec2 = { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 };
const vec3 = { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 3 };

export const TOOL_NAMES = [
  'aeBridgeStatus', 'getCompState', 'getLayer', 'getKeyframes',
  'createComp', 'addSolid', 'addNull', 'addAdjustment', 'addShapeLayer', 'addShapeEx', 'importImage',
  'addTextLayer', 'styleText', 'addTextAnimator', 'setTransform',
  'setKeyframe', 'setKeyframes', 'setKeyframeEase', 'setInterpolation', 'setMotionBlur',
  'setExpression', 'applyExpressionTemplate', 'addExpressionControl', 'linkProperties',
  'addEffect', 'setEffectProperties', 'setEffectKeyframe', 'setEffectExpression', 'applyGradient',
  'parentLayer', 'reorderLayer', 'duplicateLayer', 'deleteLayer', 'trimLayer', 'setBlendingMode',
  'setTrackMatte', 'addMask', 'precompose', 'exportFrame'
];

export const TOOLS = [
  {
    name: 'aeBridgeStatus',
    description: '查询桥接状态：MCP 服务模式、已连接的 AE 面板、可用工具数。此工具在 Node 侧处理，不需要 AE 执行。',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'getCompState',
    description: '读取合成状态：尺寸、帧率、时长、图层列表及每个图层的变换属性。',
    inputSchema: { type: 'object', properties: { compositionName: compName } }
  },
  {
    name: 'getLayer',
    description: '读取指定图层的详细属性（变换、效果、关键帧数量）。',
    inputSchema: { type: 'object', properties: { layerName, layerIndex: { type: 'integer' }, compositionName: compName }, required: [] }
  },
  {
    name: 'createComp',
    description: '在项目中新建合成。',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: '合成名称' },
        width: { type: 'integer', default: 1920 },
        height: { type: 'integer', default: 1080 },
        fps: { type: 'number', default: 25 },
        duration: { type: 'number', description: '秒' }
      },
      required: ['name']
    }
  },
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
    description: '高级形状图层：按 items 数组创建矩形/椭圆/填充/描边，还原 AE 嵌套形状组结构。',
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
        position: vec3,
        scale: vec3,
        rotation: { type: 'number' },
        opacity: { type: 'number', minimum: 0, maximum: 100 },
        anchorPoint: vec2,
        compositionName: compName
      },
      required: ['layerName']
    }
  },
  {
    name: 'setKeyframe',
    description: '在指定时间给图层属性打一个关键帧。property 支持 position/scale/rotation/opacity/anchorPoint 或 ADBE 匹配名路径（用 / 分隔）。',
    inputSchema: {
      type: 'object',
      properties: {
        layerName, property: { type: 'string' }, time: { type: 'number' }, value: {}, compositionName: compName
      },
      required: ['layerName', 'property', 'time']
    }
  },
  {
    name: 'setKeyframes',
    description: '批量打关键帧，可指定缓动进出速度。',
    inputSchema: {
      type: 'object',
      properties: {
        layerName, property: { type: 'string' },
        keyframes: { type: 'array', items: { type: 'object', properties: { time: { type: 'number' }, value: {}, easeOut: { type: 'number' }, easeIn: { type: 'number' } }, required: ['time', 'value'] } },
        compositionName: compName
      },
      required: ['layerName', 'property', 'keyframes']
    }
  },
  {
    name: 'setExpression',
    description: '给图层属性设置表达式，传空字符串可清除。',
    inputSchema: {
      type: 'object',
      properties: { layerName, property: { type: 'string' }, expression: { type: 'string' }, compositionName: compName },
      required: ['layerName', 'property', 'expression']
    }
  },
  {
    name: 'addEffect',
    description: '给图层添加效果，传 AE 匹配名（如 ADBE Gaussian Blur 2）或界面显示名（如 Gaussian Blur）。',
    inputSchema: {
      type: 'object',
      properties: { layerName, effect: { type: 'string' }, compositionName: compName },
      required: ['layerName', 'effect']
    }
  },
  {
    name: 'setEffectProperties',
    description: '修改图层上某个效果的参数。properties 每项含 name 或 index，以及 value。',
    inputSchema: {
      type: 'object',
      properties: {
        layerName, effect: { type: 'string' },
        properties: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, index: { type: 'integer' }, value: {} } } },
        compositionName: compName
      },
      required: ['layerName', 'effect', 'properties']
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
  },
  {
    name: 'setBlendingMode',
    description: '设置图层混合模式，如 NORMAL / MULTIPLY / SCREEN / ADD / OVERLAY。',
    inputSchema: { type: 'object', properties: { layerName, mode: { type: 'string' }, compositionName: compName }, required: ['layerName', 'mode'] }
  },
  {
    name: 'getKeyframes',
    description: '读取图层属性的所有关键帧：时间、值、缓动速度。',
    inputSchema: { type: 'object', properties: { layerName, property: { type: 'string' }, compositionName: compName }, required: ['layerName', 'property'] }
  },
  {
    name: 'addAdjustment',
    description: '添加调整图层。',
    inputSchema: { type: 'object', properties: { name: layerName, compositionName: compName }, required: [] }
  },
  {
    name: 'importImage',
    description: '从本地路径导入图片/视频素材，可选同时添加到合成。',
    inputSchema: { type: 'object', properties: { path: { type: 'string' }, layerName, compositionName: compName }, required: ['path'] }
  },
  {
    name: 'addTextAnimator',
    description: '给文字图层添加动画器（如透明度淡入、位置、缩放），并设置范围选择器的关键帧。',
    inputSchema: {
      type: 'object',
      properties: {
        layerName,
        preset: { type: 'string', enum: ['opacity', 'fade', 'position', 'slide', 'scale'], default: 'opacity' },
        startTime: { type: 'number', default: 0 },
        endTime: { type: 'number', default: 1 },
        from: {}, to: {},
        compositionName: compName
      },
      required: ['layerName']
    }
  },
  {
    name: 'setKeyframeEase',
    description: '设置指定关键帧的时间和空间缓动（speed/influence）。',
    inputSchema: {
      type: 'object',
      properties: {
        layerName, property: { type: 'string' },
        keyIndex: { type: 'integer', minimum: 1 }, time: { type: 'number' },
        speedOut: { type: 'number' }, speedIn: { type: 'number' },
        influenceOut: { type: 'number' }, influenceIn: { type: 'number' },
        compositionName: compName
      },
      required: ['layerName', 'property']
    }
  },
  {
    name: 'setInterpolation',
    description: '设置关键帧的空间/时间插值类型（LINEAR / BEZIER / HOLD 等）。',
    inputSchema: {
      type: 'object',
      properties: {
        layerName, property: { type: 'string' },
        keyIndex: { type: 'integer', minimum: 1 }, time: { type: 'number' },
        spatial: { type: 'string' }, temporal: { type: 'string' },
        compositionName: compName
      },
      required: ['layerName', 'property']
    }
  },
  {
    name: 'setMotionBlur',
    description: '开启/关闭图层运动模糊，可同时设置合成的快门角度、相位和采样。',
    inputSchema: {
      type: 'object',
      properties: {
        layerName, enabled: { type: 'boolean' },
        shutterAngle: { type: 'number' }, shutterPhase: { type: 'number' }, samples: { type: 'integer' },
        compositionName: compName
      },
      required: ['layerName']
    }
  },
  {
    name: 'applyExpressionTemplate',
    description: '应用内置表达式模板（wiggle/loopOut/loopIn/linear/time/random）。',
    inputSchema: {
      type: 'object',
      properties: {
        layerName, property: { type: 'string' },
        template: { type: 'string', enum: ['wiggle', 'loopOut', 'loopIn', 'linear', 'time', 'random'] },
        vars: { type: 'object' },
        compositionName: compName
      },
      required: ['layerName', 'property', 'template']
    }
  },
  {
    name: 'addExpressionControl',
    description: '添加表达式控制效果（slider/checkbox/color/point/angle/dropdown）。',
    inputSchema: {
      type: 'object',
      properties: {
        layerName,
        control: { type: 'string', enum: ['slider', 'checkbox', 'color', 'point', 'angle', 'dropdown'] },
        name: { type: 'string' }, value: {}, compositionName: compName
      },
      required: ['layerName', 'control']
    }
  },
  {
    name: 'linkProperties',
    description: '把目标图层属性用表达式关联到源图层属性（拾取绳效果）。',
    inputSchema: {
      type: 'object',
      properties: {
        sourceLayer: layerName, sourceProperty: { type: 'string' },
        targetLayer: layerName, targetProperty: { type: 'string' },
        compositionName: compName
      },
      required: ['sourceLayer', 'sourceProperty', 'targetLayer', 'targetProperty']
    }
  },
  {
    name: 'setEffectKeyframe',
    description: '给效果的参数打关键帧，支持时间+值数组。',
    inputSchema: {
      type: 'object',
      properties: {
        layerName, effect: { type: 'string' },
        property: { type: 'string' }, propertyIndex: { type: 'integer' },
        keyframes: { type: 'array', items: { type: 'object', properties: { time: { type: 'number' }, value: {} }, required: ['time', 'value'] } },
        compositionName: compName
      },
      required: ['layerName', 'effect', 'keyframes']
    }
  },
  {
    name: 'setEffectExpression',
    description: '给效果的参数设置表达式。',
    inputSchema: {
      type: 'object',
      properties: {
        layerName, effect: { type: 'string' },
        property: { type: 'string' }, propertyIndex: { type: 'integer' },
        expression: { type: 'string' }, compositionName: compName
      },
      required: ['layerName', 'effect', 'expression']
    }
  },
  {
    name: 'applyGradient',
    description: '给形状图层添加渐变填充。',
    inputSchema: {
      type: 'object',
      properties: {
        layerName,
        colors: { type: 'array', items: { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 4 } },
        start: vec2, end: vec2,
        type: { type: 'string', enum: ['linear', 'radial'], default: 'linear' },
        compositionName: compName
      },
      required: ['layerName', 'colors']
    }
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
    name: 'exportFrame',
    description: '导出合成某一帧为 PNG。传 path 时保存到该绝对路径；不传时返回 base64 图片数据。',
    inputSchema: { type: 'object', properties: { time: { type: 'number', default: 0 }, path: { type: 'string' }, compositionName: compName }, required: [] }
  }
];
