// SPDX-License-Identifier: Apache-2.0
import { Handle, Position } from '@xyflow/react';
import LogicGate from '../circuits/svg/LogicGate';
import { SYMBOL_GATE_TYPES } from '../../simulator/reactFlowAdapter';

export default function BuilderFlowNode({ data, selected }) {
  const {
    node,
    spec,
    outputs = {},
    isHighlighted = false,
    pendingWire = null,
    onToggleInput,
    onOutputPinClick,
    onInputPinClick,
  } = data;

  if (!spec) return null;

  const isSymbolGate = SYMBOL_GATE_TYPES.includes(node.type);
  const isSwitch = node.type === 'SWITCH' || node.type === 'CLOCK';
  const isProbe = node.type === 'PROBE';
  const probeVal = isProbe ? outputs.value ?? 0 : null;
  const inputs = spec.inputs || [];
  const outs = spec.outputs || [];
  const pinRows = Math.max(inputs.length, outs.length, 1);
  const height = isSymbolGate ? 64 : Math.max(66, 28 + pinRows * 24);
  const width = isSymbolGate ? 104 : 132;

  return (
    <div
      data-node-id={node.id}
      className={`builder-rf-node ${selected || isHighlighted ? 'is-selected' : ''} ${isSymbolGate ? 'is-gate' : ''}`}
      style={{ width, height }}
    >
      {/* Input Handles (≥24×24 hit area, ~8px visible dot via CSS) */}
      {inputs.map((pin, idx) => {
        const topPct = ((idx + 1) / (inputs.length + 1)) * 100;
        return (
          <Handle
            key={`in-${pin}`}
            id={pin}
            type="target"
            position={Position.Left}
            className="builder-rf-handle builder-rf-handle-in"
            style={{ top: `${topPct}%` }}
            aria-label={`Input ${node.id}.${pin}`}
            onClick={(e) => {
              e.stopPropagation();
              onInputPinClick?.(node.id, pin);
            }}
          />
        );
      })}

      {/* Node Body */}
      {isSymbolGate ? (
        <div className="builder-rf-gate-wrap" title={node.label || spec.label}>
          <svg
            viewBox="-10 -6 76 52"
            width="84"
            height="54"
            aria-label={`${node.type} gate ${node.label || ''}`}
          >
            <LogicGate
              id={`rf-${node.id}`}
              type={node.type}
              x={0}
              y={node.type === 'NOT' ? 6 : 0}
              active={outputs.y === 1}
              scale={1}
            />
          </svg>
          <span className="builder-rf-gate-caption mono">{node.label || node.type}</span>
        </div>
      ) : (
        <div className="builder-rf-block">
          <strong className="builder-rf-block-title">{node.label || spec.label}</strong>
          {isSwitch && (
            <button
              type="button"
              className={`builder-rf-toggle ${node.config?.value === 1 ? 'is-high' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                onToggleInput?.(node.id);
              }}
            >
              {node.config?.value === 1 ? '1 (HI)' : '0 (LO)'}
            </button>
          )}
          {isProbe && (
            <span className={`builder-rf-probe ${probeVal === 1 ? 'is-high' : ''}`} aria-label={`LED ${probeVal}`}>
              {probeVal}
            </span>
          )}
          {(node.type === 'CONST_0' || node.type === 'CONST_1') && (
            <span className={`builder-rf-const ${node.type === 'CONST_1' ? 'is-high' : ''}`}>
              {node.type === 'CONST_1' ? '1' : '0'}
            </span>
          )}
          {!isSwitch && !isProbe && node.type !== 'CONST_0' && node.type !== 'CONST_1' && (
            <span className="builder-rf-block-type mono">{node.type}</span>
          )}
        </div>
      )}

      {/* Output Handles (≥24×24 hit area, ~8px visible dot via CSS) */}
      {outs.map((pin, idx) => {
        const topPct = ((idx + 1) / (outs.length + 1)) * 100;
        const isHigh = outputs[pin] === 1;
        const isPending = pendingWire?.fromNode === node.id && pendingWire?.fromPin === pin;
        return (
          <Handle
            key={`out-${pin}`}
            id={pin}
            type="source"
            position={Position.Right}
            className={`builder-rf-handle builder-rf-handle-out ${isHigh ? 'is-high' : ''} ${isPending ? 'is-pending' : ''}`}
            style={{ top: `${topPct}%` }}
            aria-label={`Output ${node.id}.${pin}`}
            onClick={(e) => {
              e.stopPropagation();
              onOutputPinClick?.(node.id, pin);
            }}
          />
        );
      })}
    </div>
  );
}
