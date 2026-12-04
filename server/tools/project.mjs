import { compName, layerName, color } from './shared.mjs';

export default [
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
    name: 'importImage',
    description: '从本地路径导入图片/视频素材，可选同时添加到合成。',
    inputSchema: { type: 'object', properties: { path: { type: 'string' }, layerName, compositionName: compName }, required: ['path'] }
  },
  {
    name: 'getProjectInfo',
    description: '读取当前 AE 工程概览：项目路径、总项数、合成/素材/文件夹数量、当前激活项。',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'getAEVersion',
    description: '读取当前 After Effects 版本号。',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'getProjectPath',
    description: '读取当前 AE 工程文件路径。',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'getActiveCompName',
    description: '读取当前激活合成名称。',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'getCompInfo',
    description: '读取指定合成的详细信息（尺寸/帧率/时长/图层数/背景色）。',
    inputSchema: { type: 'object', properties: { compositionName: compName } }
  },
  {
    name: 'getLayerNames',
    description: '读取指定合成的所有图层名称。',
    inputSchema: { type: 'object', properties: { compositionName: compName } }
  },
  {
    name: 'getLayerInfo',
    description: '读取指定图层的常用属性（标签/开关/3D/开始时间等）。',
    inputSchema: { type: 'object', properties: { layerName, compositionName: compName }, required: ['layerName'] }
  },
  {
    name: 'listComps',
    description: '列出工程中所有合成及其基本参数。',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'listFootage',
    description: '列出工程中所有素材项。',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'saveProject',
    description: '保存当前 AE 工程。传 path 时另存到指定路径，否则直接保存。',
    inputSchema: { type: 'object', properties: { path: { type: 'string', description: '可选的项目文件路径' } }, required: [] }
  },
  {
    name: 'setCompDuration',
    description: '修改合成时长。',
    inputSchema: { type: 'object', properties: { compositionName: compName, duration: { type: 'number' } }, required: ['compositionName', 'duration'] }
  },
  {
    name: 'setCompFps',
    description: '修改合成帧率。',
    inputSchema: { type: 'object', properties: { compositionName: compName, fps: { type: 'number' } }, required: ['compositionName', 'fps'] }
  },
  {
    name: 'setCompBg',
    description: '修改合成背景色。',
    inputSchema: { type: 'object', properties: { compositionName: compName, color }, required: ['compositionName', 'color'] }
  },
  {
    name: 'deleteComp',
    description: '删除指定合成。',
    inputSchema: { type: 'object', properties: { compositionName: compName }, required: ['compositionName'] }
  },
  {
    name: 'duplicateComp',
    description: '复制指定合成，可设置新名称。',
    inputSchema: { type: 'object', properties: { compositionName: compName, newName: { type: 'string' } }, required: ['compositionName'] }
  },
  {
    name: 'deleteFootageByName',
    description: '按精确名称或前缀删除项目素材。',
    inputSchema: { type: 'object', properties: { name: { type: 'string' }, prefix: { type: 'string' } }, required: [] }
  },
  {
    name: 'getProjectItems',
    description: '列出当前工程中的所有项目项：名称、类型、所在文件夹。',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'createFolder',
    description: '在工程面板新建一个文件夹。',
    inputSchema: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] }
  },
  {
    name: 'moveItemToFolder',
    description: '把项目项移动到指定文件夹。',
    inputSchema: { type: 'object', properties: { itemName: { type: 'string' }, folderName: { type: 'string' } }, required: ['itemName', 'folderName'] }
  },
  {
    name: 'renameItem',
    description: '重命名项目项（合成/素材/文件夹）。',
    inputSchema: { type: 'object', properties: { itemName: { type: 'string' }, newName: { type: 'string' } }, required: ['itemName', 'newName'] }
  },
  {
    name: 'duplicateItem',
    description: '复制项目项。',
    inputSchema: { type: 'object', properties: { itemName: { type: 'string' }, newName: { type: 'string' } }, required: ['itemName'] }
  },
  {
    name: 'deleteItem',
    description: '删除项目项。',
    inputSchema: { type: 'object', properties: { itemName: { type: 'string' } }, required: ['itemName'] }
  },
  {
    name: 'replaceFootage',
    description: '用新的文件路径替换工程中某个素材。',
    inputSchema: { type: 'object', properties: { itemName: { type: 'string' }, path: { type: 'string' } }, required: ['itemName', 'path'] }
  },
  {
    name: 'getFootageInfo',
    description: '读取素材项的基本信息（名称、ID、路径、尺寸）。',
    inputSchema: { type: 'object', properties: { itemName: { type: 'string' } }, required: ['itemName'] }
  },
  {
    name: 'setActiveComp',
    description: '把指定合成设置为当前活动合成。',
    inputSchema: { type: 'object', properties: { compositionName: compName }, required: ['compositionName'] }
  },
  {
    name: 'setWorkArea',
    description: '设置合成工作区起止。',
    inputSchema: { type: 'object', properties: { compositionName: compName, start: { type: 'number' }, duration: { type: 'number' } }, required: [] }
  },
  {
    name: 'setCompResolution',
    description: '设置合成预览分辨率系数（1=Full，2=Half，4=Quarter）。',
    inputSchema: { type: 'object', properties: { compositionName: compName, factor: { type: 'integer', enum: [1, 2, 4] } }, required: [] }
  },
  {
    name: 'getShapePaths',
    description: '读取合成中所有形状图层的贝塞尔路径数据。',
    inputSchema: { type: 'object', properties: { compositionName: compName } }
  },
  {
    name: 'buildLottery',
    description: '按参考图一键构建 Lottery 场景（背景、网格、虚线框、卡片、靶心、标题、入场动画）。',
    inputSchema: { type: 'object', properties: { name: { type: 'string', description: '目标合成名称，默认 Lottery_MCP' } }, required: [] }
  }
];
