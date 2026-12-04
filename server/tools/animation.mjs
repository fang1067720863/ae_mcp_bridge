import { compName, layerName } from './shared.mjs';

export default [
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
        clear: {
          description: '写入前清空旧关键帧。true=只清当前属性；字符串数组=清空列出的多个属性（如 ["position","scale","rotation","opacity"]）。',
          oneOf: [
            { type: 'boolean' },
            { type: 'array', items: { type: 'string' } }
          ]
        },
        compositionName: compName
      },
      required: ['layerName', 'property']
    }
  },
  {
    name: 'clearKeyframes',
    description: '清空图层属性的关键帧。可用 properties 一次清空多个属性，省略则清 property 指定的单个属性。',
    inputSchema: {
      type: 'object',
      properties: {
        layerName, property: { type: 'string' },
        properties: { type: 'array', items: { type: 'string' }, description: '要清空的属性名数组，如 ["position","scale","rotation","opacity"]' },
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
    name: 'getKeyframes',
    description: '读取图层属性的所有关键帧：时间、值、缓动速度。',
    inputSchema: { type: 'object', properties: { layerName, property: { type: 'string' }, compositionName: compName }, required: ['layerName', 'property'] }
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
  }
];
