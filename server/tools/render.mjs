import { compName } from './shared.mjs';

export default [
  {
    name: 'exportFrame',
    description: '导出合成某一帧为 PNG。传 path 时保存到该绝对路径；不传时返回 base64 图片数据。',
    inputSchema: { type: 'object', properties: { time: { type: 'number', default: 0 }, path: { type: 'string' }, compositionName: compName }, required: [] }
  }
];
