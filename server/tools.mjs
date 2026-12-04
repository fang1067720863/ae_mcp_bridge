import projectTools from './tools/project.mjs';
import layerTools from './tools/layers.mjs';
import animationTools from './tools/animation.mjs';
import effectTools from './tools/effects.mjs';
import renderTools from './tools/render.mjs';
import textTools from './tools/text.mjs';
import shapeTools from './tools/shapes.mjs';

export const TOOL_GROUPS = {
  project: projectTools,
  layers: layerTools,
  animation: animationTools,
  effects: effectTools,
  render: renderTools,
  text: textTools,
  shapes: shapeTools
};

export const TOOLS = [
  ...projectTools,
  ...layerTools,
  ...animationTools,
  ...effectTools,
  ...renderTools,
  ...textTools,
  ...shapeTools
];

export const TOOL_NAMES = TOOLS.map((t) => t.name);
