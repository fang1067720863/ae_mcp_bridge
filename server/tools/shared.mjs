export const layerName = { type: 'string', description: '图层名称' };
export const compName = { type: 'string', description: '合成名称，省略则使用当前激活合成' };
export const color = { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 4, description: '颜色，0~1 浮点数组，如 [1,0,0]' };
export const vec2 = { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 };
export const vec3 = { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 3 };
