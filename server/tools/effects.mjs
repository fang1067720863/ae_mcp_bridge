import { compName, layerName, vec2 } from './shared.mjs';

export default [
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
    name: 'removeEffect',
    description: '移除图层上的某个效果。',
    inputSchema: { type: 'object', properties: { layerName, effect: { type: 'string' }, compositionName: compName }, required: ['layerName', 'effect'] }
  },
  {
    name: 'duplicateEffect',
    description: '复制图层上的某个效果。',
    inputSchema: { type: 'object', properties: { layerName, effect: { type: 'string' }, compositionName: compName }, required: ['layerName', 'effect'] }
  },
  {
    name: 'setEffectEnabled',
    description: '开启/关闭图层上的某个效果。',
    inputSchema: { type: 'object', properties: { layerName, effect: { type: 'string' }, enabled: { type: 'boolean' }, compositionName: compName }, required: ['layerName', 'effect', 'enabled'] }
  },
  {
    name: 'getEffectProperties',
    description: '读取图层上某个效果的参数列表和当前值。',
    inputSchema: { type: 'object', properties: { layerName, effect: { type: 'string' }, compositionName: compName }, required: ['layerName', 'effect'] }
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
  }
];
