import { compName, layerName, color } from './shared.mjs';

export default [
  {
    name: 'setTextStroke',
    description: '给文字图层设置描边（颜色/宽度/开关）。',
    inputSchema: {
      type: 'object',
      properties: {
        layerName, color, width: { type: 'number' }, enabled: { type: 'boolean' },
        compositionName: compName
      },
      required: ['layerName']
    }
  },
  {
    name: 'setTextLeading',
    description: '设置文字图层行距。',
    inputSchema: { type: 'object', properties: { layerName, leading: { type: 'number' }, compositionName: compName }, required: ['layerName', 'leading'] }
  },
  {
    name: 'setTextBaselineShift',
    description: '设置文字图层基线偏移。',
    inputSchema: { type: 'object', properties: { layerName, shift: { type: 'number' }, compositionName: compName }, required: ['layerName', 'shift'] }
  }
];
