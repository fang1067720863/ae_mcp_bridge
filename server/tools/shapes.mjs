import { compName, layerName, color, vec2 } from './shared.mjs';

export default [
  {
    name: 'addShapePath',
    description: '向形状图层添加一个新的贝塞尔路径。',
    inputSchema: {
      type: 'object',
      properties: {
        layerName,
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
    name: 'deleteShapePath',
    description: '删除形状图层中的第 N 个贝塞尔路径。',
    inputSchema: { type: 'object', properties: { layerName, index: { type: 'integer', minimum: 1, default: 1 }, compositionName: compName }, required: ['layerName'] }
  },
  {
    name: 'setShapeFill',
    description: '设置形状图层填充的颜色/不透明度。',
    inputSchema: { type: 'object', properties: { layerName, color, opacity: { type: 'number' }, compositionName: compName }, required: ['layerName'] }
  },
  {
    name: 'setShapeStroke',
    description: '设置形状图层描边的颜色/宽度/不透明度。',
    inputSchema: { type: 'object', properties: { layerName, color, width: { type: 'number' }, opacity: { type: 'number' }, compositionName: compName }, required: ['layerName'] }
  },
  {
    name: 'setShapeOpacity',
    description: '设置形状图层填充的不透明度。',
    inputSchema: { type: 'object', properties: { layerName, opacity: { type: 'number' }, compositionName: compName }, required: ['layerName', 'opacity'] }
  },
  {
    name: 'setShapeStrokeWidth',
    description: '设置形状图层描边宽度。',
    inputSchema: { type: 'object', properties: { layerName, width: { type: 'number' }, compositionName: compName }, required: ['layerName', 'width'] }
  },
  {
    name: 'setShapeStrokeColor',
    description: '设置形状图层描边颜色。',
    inputSchema: { type: 'object', properties: { layerName, color, compositionName: compName }, required: ['layerName', 'color'] }
  },
  {
    name: 'setShapeFillColor',
    description: '设置形状图层填充颜色。',
    inputSchema: { type: 'object', properties: { layerName, color, compositionName: compName }, required: ['layerName', 'color'] }
  },
  {
    name: 'setShapePosition',
    description: '设置形状图层位置。',
    inputSchema: { type: 'object', properties: { layerName, position: vec2, compositionName: compName }, required: ['layerName', 'position'] }
  },
  {
    name: 'setShapeRotation',
    description: '设置形状图层旋转。',
    inputSchema: { type: 'object', properties: { layerName, rotation: { type: 'number' }, compositionName: compName }, required: ['layerName', 'rotation'] }
  },
  {
    name: 'setShapeScale',
    description: '设置形状图层缩放。',
    inputSchema: { type: 'object', properties: { layerName, scale: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 3 }, compositionName: compName }, required: ['layerName', 'scale'] }
  },
  {
    name: 'setShapeAnchorPoint',
    description: '设置形状图层锚点。',
    inputSchema: { type: 'object', properties: { layerName, anchorPoint: vec2, compositionName: compName }, required: ['layerName', 'anchorPoint'] }
  },
  {
    name: 'setShapeRect',
    description: '修改形状图层内矩形的大小/位置。',
    inputSchema: { type: 'object', properties: { layerName, size: vec2, pos: vec2, compositionName: compName }, required: ['layerName'] }
  },
  {
    name: 'setShapeEllipse',
    description: '修改形状图层内椭圆的大小/位置。',
    inputSchema: { type: 'object', properties: { layerName, size: vec2, pos: vec2, compositionName: compName }, required: ['layerName'] }
  }
];
