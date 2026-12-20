// SPDX-License-Identifier: Apache-2.0
import { useMemo } from 'react';
import {
  Background,
  ConnectionMode,
  ReactFlow,
  useReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Maximize2 } from 'lucide-react';
import BuilderFlowNode from './BuilderFlowNode';
import {
  applyNodePositionChanges,
  lumenGraphToReactFlow,
  validateWireConnection,
} from '../../simulator/reactFlowAdapter';
import { GRID_SIZE } from '../../simulator/placement';

function FitViewControl() {
  const { fitView } = useReactFlow();
  return (
    <button
      type="button"
      className="button button-small button-secondary builder-rf-fitview"
      onClick={() => fitView({ padding: 0.2, duration: 150 })}
      aria-label="Fit view"
      title="Fit all components into view"
    >
      <Maximize2 size={14} /> Fit View
    </button>
  );
}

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
        snapToGrid
        snapGrid={[GRID_SIZE, GRID_SIZE]}
        panOnDrag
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
        <Background gap={GRID_SIZE} size={1} color="var(--diagram-grid)" />
        <FitViewControl />
      </ReactFlow>
    </div>
  );
}
