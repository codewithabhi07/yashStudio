'use client';

import React, { useState } from 'react';
import { useCADStore } from '@/store/useCADStore';
import { CADLayer, LineType } from '@/types/cad';
import {
  Layers,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  X,
  Check,
} from 'lucide-react';

const PRESET_COLORS = [
  '#00e5ff', // Cyan
  '#38bdf8', // Light Blue
  '#3b82f6', // Blue
  '#22c55e', // Green
  '#fbbf24', // Amber
  '#f97316', // Orange
  '#ef4444', // Red
  '#ec4899', // Pink
  '#a855f7', // Purple
  '#ffffff', // White
  '#94a3b8', // Gray
];

export const CADLayersModal: React.FC = () => {
  const {
    layersModalOpen,
    project,
    setModalOpen,
    setActiveLayerId,
    addLayer,
    updateLayer,
    deleteLayer,
    toggleLayerVisibility,
    toggleLayerLock,
  } = useCADStore();

  const [newLayerName, setNewLayerName] = useState('');
  const [newLayerColor, setNewLayerColor] = useState('#00e5ff');

  if (!layersModalOpen) return null;

  const handleCreateLayer = () => {
    if (!newLayerName.trim()) return;
    const newLayer: CADLayer = {
      id: 'layer_' + Math.random().toString(36).substring(2, 9),
      name: newLayerName.trim(),
      color: newLayerColor,
      visible: true,
      locked: false,
      lineType: 'solid',
      lineWidth: 1.5,
      opacity: 1,
    };
    addLayer(newLayer);
    setActiveLayerId(newLayer.id);
    setNewLayerName('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm select-none">
      <div className="flex w-full max-w-xl flex-col rounded-xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3 bg-slate-950/50">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-cyan-400" />
            <h2 className="font-bold text-sm">Layer Management</h2>
          </div>
          <button
            onClick={() => setModalOpen('layers', false)}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Layer Table */}
        <div className="max-h-80 overflow-y-auto p-4 space-y-2">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase text-[10px]">
                <th className="pb-2">Current</th>
                <th className="pb-2">Name</th>
                <th className="pb-2">Color</th>
                <th className="pb-2">Line Type</th>
                <th className="pb-2">Width</th>
                <th className="pb-2 text-center">Vis</th>
                <th className="pb-2 text-center">Lock</th>
                <th className="pb-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {project.layers.map((layer) => {
                const isActive = project.activeLayerId === layer.id;

                return (
                  <tr
                    key={layer.id}
                    className={`hover:bg-slate-800/40 ${
                      isActive ? 'bg-cyan-950/20' : ''
                    }`}
                  >
                    <td className="py-2">
                      <button
                        onClick={() => setActiveLayerId(layer.id)}
                        className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                          isActive
                            ? 'border-cyan-400 bg-cyan-500 text-slate-950'
                            : 'border-slate-600 hover:border-cyan-400'
                        }`}
                        title="Set Active Layer"
                      >
                        {isActive && <Check className="h-3 w-3" />}
                      </button>
                    </td>

                    <td className="py-2 font-medium">{layer.name}</td>

                    <td className="py-2">
                      <div className="flex items-center gap-1">
                        <div
                          className="h-4 w-4 rounded border border-slate-600 cursor-pointer"
                          style={{ backgroundColor: layer.color }}
                        />
                        <span className="font-mono text-[10px] text-slate-400">{layer.color}</span>
                      </div>
                    </td>

                    <td className="py-2">
                      <select
                        value={layer.lineType}
                        onChange={(e) =>
                          updateLayer(layer.id, { lineType: e.target.value as LineType })
                        }
                        className="rounded bg-slate-800 px-1.5 py-0.5 text-[11px] border border-slate-700 outline-none"
                      >
                        <option value="solid">Solid</option>
                        <option value="dashed">Dashed</option>
                        <option value="dotted">Dotted</option>
                        <option value="dashdot">DashDot</option>
                      </select>
                    </td>

                    <td className="py-2">
                      <select
                        value={layer.lineWidth}
                        onChange={(e) =>
                          updateLayer(layer.id, { lineWidth: parseFloat(e.target.value) })
                        }
                        className="rounded bg-slate-800 px-1.5 py-0.5 text-[11px] border border-slate-700 outline-none"
                      >
                        <option value="1">1.0 px</option>
                        <option value="1.5">1.5 px</option>
                        <option value="2">2.0 px</option>
                        <option value="2.5">2.5 px</option>
                        <option value="3">3.0 px</option>
                      </select>
                    </td>

                    <td className="py-2 text-center">
                      <button
                        onClick={() => toggleLayerVisibility(layer.id)}
                        className={`p-1 rounded hover:bg-slate-700 ${
                          layer.visible ? 'text-slate-300' : 'text-slate-600'
                        }`}
                        title={layer.visible ? 'Hide Layer' : 'Show Layer'}
                      >
                        {layer.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      </button>
                    </td>

                    <td className="py-2 text-center">
                      <button
                        onClick={() => toggleLayerLock(layer.id)}
                        className={`p-1 rounded hover:bg-slate-700 ${
                          layer.locked ? 'text-amber-400' : 'text-slate-500'
                        }`}
                        title={layer.locked ? 'Unlock Layer' : 'Lock Layer'}
                      >
                        {layer.locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                      </button>
                    </td>

                    <td className="py-2 text-right">
                      {project.layers.length > 1 && (
                        <button
                          onClick={() => deleteLayer(layer.id)}
                          className="p-1 rounded text-rose-400 hover:bg-rose-950/50"
                          title="Delete Layer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Add New Layer Toolbar */}
        <div className="border-t border-slate-800 bg-slate-950/80 p-4 space-y-3">
          <div className="text-xs font-semibold text-slate-300">Create New Layer</div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="e.g. Electrical Fixtures"
              value={newLayerName}
              onChange={(e) => setNewLayerName(e.target.value)}
              className="flex-1 rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-cyan-500"
            />

            <div className="flex items-center gap-1">
              {PRESET_COLORS.slice(0, 6).map((c) => (
                <div
                  key={c}
                  onClick={() => setNewLayerColor(c)}
                  className={`h-5 w-5 rounded-full cursor-pointer border ${
                    newLayerColor === c ? 'border-white scale-110 shadow' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>

            <button
              onClick={handleCreateLayer}
              disabled={!newLayerName.trim()}
              className="flex items-center gap-1 rounded-md bg-cyan-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-cyan-500 transition disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
              Add Layer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
