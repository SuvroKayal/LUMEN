// SPDX-License-Identifier: Apache-2.0
import { useMemo } from 'react';
import {
  Background,
  ConnectionMode,
  ReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import BuilderFlowNode from './BuilderFlowNode';
import {
  applyNodePositionChanges,
  lumenGraphToReactFlow,
  validateWireConnection,
} from '../../simulator/reactFlowAdapter';

const NODE_TYPES = {
  lumenNode: BuilderFlowNode,
};

if (typeof window !== 'undefined' && typeof window.ResizeObserver === 'undefined') {
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

export default function BuilderFlowCanvas({
  graph,
  simResult,
  selectedNodeId,
  selectedWireId,
  activeStepNodeId,
  pendingWire,
  onSelectNode,
  onSelectWire,
  onNodesPositionChange,
  onConnectValidated,
  onConnectionInvalid,
  onToggleInput,
  onOutputPinClick,
  onInputPinClick,
}) {
  const { rfNodes, rfEdges } = useMemo(
    () =>
      lumenGraphToReactFlow(
        graph,
        simResult,
        {
          onToggleInput,
          onOutputPinClick,
          onInputPinClick,
        },
        {
          selectedNodeId,
          selectedWireId,
          activeStepNodeId,
          pendingWire,
        }
      ),
    [
      graph,
      simResult,
      selectedNodeId,
      selectedWireId,
      activeStepNodeId,
      pendingWire,
      onToggleInput,
      onOutputPinClick,
      onInputPinClick,
    ]
  );

  return (
    <div className="builder-rf-container" data-testid="react-flow-canvas">
      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        nodeTypes={NODE_TYPES}
        connectionMode={ConnectionMode.Strict}
        fitView={false}
        defaultViewport={{ x: 0, y: 0, zoom: 1 }}
        minZoom={0.5}
        maxZoom={1.8}
        deleteKeyCode={null}
        onNodesChange={(changes) => {
          const nextNodes = applyNodePositionChanges(graph.nodes, changes);
          if (nextNodes !== graph.nodes) {
            onNodesPositionChange?.(nextNodes);
          }
        }}
        onNodeClick={(_e, node) => {
          onSelectNode?.(node.id);
        }}
        onEdgeClick={(_e, edge) => {
          onSelectWire?.(edge.id);
        }}
        onPaneClick={() => {
          onSelectNode?.(null);
          onSelectWire?.(null);
        }}
        isValidConnection={(connection) => validateWireConnection(connection, graph).valid}
        onConnect={(connection) => {
          const check = validateWireConnection(connection, graph);
          if (!check.valid) {
            onConnectionInvalid?.(check.reason);
            return;
          }
          onConnectValidated?.({
            fromNode: connection.source,
            fromPin: connection.sourceHandle,
            toNode: connection.target,
            toPin: connection.targetHandle,
          });
        }}
        connectionLineStyle={{
          stroke: 'var(--accent)',
          strokeWidth: 2.5,
          strokeDasharray: '5 4',
        }}
      >
        <Background gap={24} size={1} color="var(--diagram-grid)" />
      </ReactFlow>
    </div>
  );
}
