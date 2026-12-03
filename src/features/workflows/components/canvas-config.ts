import {
  MarkerType,
  type DefaultEdgeOptions,
  type NodeTypes,
} from '@xyflow/react';
import { memo } from 'react';
import { StepNodeView } from './step-node';

/** Shared by the editor and the execution view so both look the same. */
export const nodeTypes: NodeTypes = { step: memo(StepNodeView) };

export const defaultEdgeOptions: DefaultEdgeOptions = {
  type: 'smoothstep',
  markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 },
};
