'use client';

import React, { useState } from 'react';
import { useCADStore } from '@/store/useCADStore';
import { UnitType } from '@/types/cad';
import {
  Ruler,
  Compass,
  Magnet,
  Crosshair,
  Grid,
  Check,
  X,
  Sliders,
  Sparkles,
  Layers,
  HelpCircle,
} from 'lucide-react';

export const CADUnitsDraftingModal: React.FC = () => {
  const {
    projectSettingsModalOpen,
    project,
    setModalOpen,
    updateProject,
    setUnits,
    toggleOrtho,
    toggleGrid,
    toggleSnap,
    addLog,
  } = useCADStore();

  const [activeTab, setActiveTab] = useState<'units' | 'polar' | 'snap'>('units');

  if (!projectSettingsModalOpen) return null;

  const snap = project.snapSettings;
  const grid = project.gridSettings;
  const settings = project.settings;

  const handleUpdateSnap = (key: keyof typeof snap, val: any) => {
    updateProject((prev) => ({
      ...prev,
      snapSettings: {
        ...prev.snapSettings,
        [key]: val,
      },
    }));
  };

  const handleUpdateSettings = (key: keyof typeof settings, val: any) => {
    updateProject((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        [key]: val,
      },
    }));
  };

  const handleUpdateGrid = (key: keyof typeof grid, val: any) => {
    updateProject((prev) => ({
      ...prev,
      gridSettings: {
        ...prev.gridSettings,
        [key]: val,
      },
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm select-none">
      <div className="flex w-full max-w-2xl flex-col rounded-xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden max-h-[88vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5 bg-slate-950/70">
          <div className="flex items-center gap-2.5">
            <Sliders className="h-5 w-5 text-cyan-400" />
            <div>
              <h2 className="font-bold text-sm">Drawing Units, Drafting & Snapping Settings</h2>
              <p className="text-[11px] text-slate-400">
                Configure measurement units, Ortho mode, Polar tracking angles, and Object Snap (Osnap)
              </p>
            </div>
          </div>
          <button
            onClick={() => setModalOpen('settings', false)}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-800 bg-slate-950/40 px-5 pt-2 gap-2 text-xs">
          <button
            onClick={() => setActiveTab('units')}
            className={`flex items-center gap-1.5 border-b-2 px-3 py-2 font-medium transition ${
              activeTab === 'units'
                ? 'border-cyan-400 text-cyan-400 font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Ruler className="h-4 w-4" />
            Drawing Units & Scale
          </button>

          <button
            onClick={() => setActiveTab('polar')}
            className={`flex items-center gap-1.5 border-b-2 px-3 py-2 font-medium transition ${
              activeTab === 'polar'
                ? 'border-cyan-400 text-cyan-400 font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Compass className="h-4 w-4" />
            Ortho & Polar Tracking (F8 / F10)
          </button>

          <button
            onClick={() => setActiveTab('snap')}
            className={`flex items-center gap-1.5 border-b-2 px-3 py-2 font-medium transition ${
              activeTab === 'snap'
                ? 'border-cyan-400 text-cyan-400 font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Magnet className="h-4 w-4" />
            Object Snap — Osnap (F3)
          </button>
        </div>

        {/* Tab 1: Drawing Units & Measurement Additions */}
        {activeTab === 'units' && (
          <div className="p-5 space-y-4 overflow-y-auto text-xs">
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-lg bg-slate-950/60 p-3.5 border border-slate-800 space-y-2.5">
                <span className="font-semibold text-slate-200">Length & Measurement Units</span>
                <div>
                  <label className="text-[10px] text-slate-400">Base Unit of Measurement</label>
                  <select
                    value={settings.units}
                    onChange={(e) => setUnits(e.target.value as UnitType)}
                    className="w-full mt-1 rounded bg-slate-800 px-3 py-1.5 text-xs text-cyan-400 border border-slate-700 outline-none"
                  >
                    <option value="mm">Millimeters (mm) — Standard Architectural</option>
                    <option value="cm">Centimeters (cm) — Interior Design</option>
                    <option value="m">Meters (m) — Civil & Master Planning</option>
                    <option value="in">Inches (in) — US Architectural</option>
                    <option value="ft">Feet (ft) — US Engineering</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] text-slate-400">Display Precision (Decimal Places)</label>
                  <select
                    value={settings.precision}
                    onChange={(e) => handleUpdateSettings('precision', parseInt(e.target.value, 10))}
                    className="w-full mt-1 rounded bg-slate-800 px-3 py-1.5 text-xs text-slate-200 border border-slate-700 outline-none"
                  >
                    <option value="0">0 (Integer e.g. 5000 mm)</option>
                    <option value="1">0.0 (1 decimal e.g. 5000.0 mm)</option>
                    <option value="2">0.00 (2 decimals e.g. 5000.00 mm)</option>
                    <option value="3">0.000 (3 decimals e.g. 5000.000 mm)</option>
                  </select>
                </div>
              </div>

              <div className="rounded-lg bg-slate-950/60 p-3.5 border border-slate-800 space-y-2.5">
                <span className="font-semibold text-slate-200">Drawing Scale & Projection</span>
                <div>
                  <label className="text-[10px] text-slate-400">Standard Architectural Scale</label>
                  <select
                    value={settings.scale || '1:100'}
                    onChange={(e) => handleUpdateSettings('scale', e.target.value)}
                    className="w-full mt-1 rounded bg-slate-800 px-3 py-1.5 text-xs text-slate-200 border border-slate-700 outline-none"
                  >
                    <option value="1:1">1:1 (Full Scale Detail)</option>
                    <option value="1:10">1:10 (Component Detail)</option>
                    <option value="1:20">1:20 (Interior Joinery)</option>
                    <option value="1:50">1:50 (Room Layouts)</option>
                    <option value="1:100">1:100 (Floor Plans - Standard)</option>
                    <option value="1:200">1:200 (Building Overview)</option>
                    <option value="1:500">1:500 (Site Master Plan)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] text-slate-400">Grid Spacing (World Units)</label>
                  <input
                    type="number"
                    value={grid.size}
                    onChange={(e) => handleUpdateGrid('size', parseFloat(e.target.value) || 100)}
                    className="w-full mt-1 rounded bg-slate-800 px-3 py-1.5 font-mono text-xs border border-slate-700 text-slate-200"
                  />
                </div>
              </div>
            </div>

            {/* Interactive Dimension Options */}
            <div className="rounded-lg bg-slate-950/60 p-3.5 border border-slate-800 space-y-3">
              <span className="font-semibold text-slate-200">Interactive Drawing Measurements</span>

              <div className="flex items-center justify-between border-b border-slate-800/60 pb-2">
                <div>
                  <div className="font-medium text-slate-200">AutoCAD Dynamic Input (F12)</div>
                  <div className="text-[11px] text-slate-400">
                    Display editable dimension and angle input boxes directly at the cursor while drawing
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.dynamicInputEnabled ?? true}
                  onChange={(e) => handleUpdateSettings('dynamicInputEnabled', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-700 text-cyan-600 focus:ring-cyan-500"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <div>
                  <div className="font-medium text-slate-200">Auto-Add Measurement Dimensions</div>
                  <div className="text-[11px] text-slate-400">
                    Automatically generate persistent dimension lines when drawing walls, lines, and rectangles
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.autoDimension ?? false}
                  onChange={(e) => handleUpdateSettings('autoDimension', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-700 text-cyan-600 focus:ring-cyan-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Ortho Mode & Polar Tracking */}
        {activeTab === 'polar' && (
          <div className="p-5 space-y-4 overflow-y-auto text-xs">
            {/* Ortho Mode */}
            <div className="rounded-lg bg-slate-950/60 p-3.5 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Crosshair className="h-4 w-4 text-amber-400" />
                  <div>
                    <span className="font-semibold text-slate-200">Ortho Mode (F8)</span>
                    <p className="text-[11px] text-slate-400">
                      Constrains drawing cursor movement strictly to 90° horizontal and vertical axes (0°, 90°, 180°, 270°)
                    </p>
                  </div>
                </div>
                <button
                  onClick={toggleOrtho}
                  className={`rounded px-3 py-1 text-xs font-semibold transition ${
                    snap.orthoMode
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200'
                  }`}
                >
                  {snap.orthoMode ? 'ORTHO ON' : 'ORTHO OFF'}
                </button>
              </div>
            </div>

            {/* Polar Tracking */}
            <div className="rounded-lg bg-slate-950/60 p-3.5 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800/60 pb-3">
                <div className="flex items-center gap-2">
                  <Compass className="h-4 w-4 text-blue-400" />
                  <div>
                    <span className="font-semibold text-slate-200">Polar Tracking (F10)</span>
                    <p className="text-[11px] text-slate-400">
                      Displays visual alignment tracking rays at specified angular increments
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleUpdateSnap('polarTracking', !snap.polarTracking)}
                  className={`rounded px-3 py-1 text-xs font-semibold transition ${
                    snap.polarTracking
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  {snap.polarTracking ? 'POLAR ON' : 'POLAR OFF'}
                </button>
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-semibold text-slate-300">
                  Polar Angle Increments
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { angle: 90, label: '90° (0, 90, 180, 270)' },
                    { angle: 45, label: '45° (0, 45, 90, 135...)' },
                    { angle: 30, label: '30° (0, 30, 60, 90...)' },
                    { angle: 15, label: '15° (0, 15, 30, 45...)' },
                  ].map((inc) => (
                    <button
                      key={inc.angle}
                      onClick={() => handleUpdateSettings('polarIncrementAngle', inc.angle)}
                      className={`rounded-lg border p-2.5 text-left transition ${
                        (settings.polarIncrementAngle || 45) === inc.angle
                          ? 'border-blue-500 bg-blue-950/40 text-blue-300 font-semibold'
                          : 'border-slate-800 bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                      }`}
                    >
                      <div className="font-bold text-xs">{inc.angle}°</div>
                      <div className="text-[10px] text-slate-500 truncate mt-0.5">{inc.label}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Object Snap (Osnap Settings) */}
        {activeTab === 'snap' && (
          <div className="p-5 space-y-4 overflow-y-auto text-xs">
            {/* Master Toggle */}
            <div className="flex items-center justify-between rounded-lg bg-slate-950/60 p-3.5 border border-slate-800">
              <div className="flex items-center gap-2">
                <Magnet className="h-4 w-4 text-emerald-400" />
                <div>
                  <span className="font-semibold text-slate-200">Object Snap — Osnap (F3)</span>
                  <p className="text-[11px] text-slate-400">
                    Snap cursor automatically to geometric points on drawing entities
                  </p>
                </div>
              </div>
              <button
                onClick={toggleSnap}
                className={`rounded px-3 py-1 text-xs font-semibold transition ${
                  snap.enabled
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                }`}
              >
                {snap.enabled ? 'OSNAP ON' : 'OSNAP OFF'}
              </button>
            </div>

            {/* Individual Snap Modes */}
            <div className="rounded-lg bg-slate-950/60 p-3.5 border border-slate-800 space-y-2.5">
              <span className="font-semibold text-slate-200">Active Object Snap Modes</span>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                {[
                  { key: 'snapToEndpoint', label: 'Endpoint (Square)', desc: 'Snap to line and wall ends' },
                  { key: 'snapToMidpoint', label: 'Midpoint (Triangle)', desc: 'Snap to line and segment centers' },
                  { key: 'snapToCenter', label: 'Center (Circle)', desc: 'Snap to center of circle/arc/room' },
                  { key: 'snapToIntersection', label: 'Intersection (Cross)', desc: 'Snap to point where lines cross' },
                  { key: 'snapToPerpendicular', label: 'Perpendicular', desc: 'Snap right-angle to reference line' },
                  { key: 'snapToQuadrant', label: 'Quadrant (Diamond)', desc: 'Snap to 0°, 90°, 180°, 270° circle points' },
                  { key: 'snapToParallel', label: 'Parallel', desc: 'Constrain parallel to existing lines' },
                  { key: 'snapToGrid', label: 'Grid Points (F7)', desc: 'Snap to visible background grid nodes' },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-start gap-2.5 p-2 rounded-lg border border-slate-800/80 bg-slate-900/60 hover:bg-slate-800/50 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={(snap as any)[item.key]}
                      onChange={(e) => handleUpdateSnap(item.key as any, e.target.checked)}
                      className="mt-0.5 h-3.5 w-3.5 rounded border-slate-700 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div>
                      <div className="font-semibold text-slate-200">{item.label}</div>
                      <div className="text-[10px] text-slate-400 leading-tight">{item.desc}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Tolerance Slider */}
            <div className="rounded-lg bg-slate-950/60 p-3.5 border border-slate-800 space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-semibold text-slate-200">Snap Aperture & Tolerance</span>
                <span className="font-mono text-cyan-400">{snap.snapTolerance || 12} px</span>
              </div>
              <input
                type="range"
                min="6"
                max="24"
                value={snap.snapTolerance || 12}
                onChange={(e) => handleUpdateSnap('snapTolerance', parseInt(e.target.value, 10))}
                className="w-full accent-cyan-500"
              />
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-800 bg-slate-950/80 px-5 py-3">
          <div className="text-[11px] text-slate-400">
            <span>Press <span className="text-cyan-400 font-mono">F3</span> for Osnap • <span className="text-amber-400 font-mono">F8</span> for Ortho • <span className="text-blue-400 font-mono">F10</span> for Polar</span>
          </div>

          <button
            onClick={() => {
              setModalOpen('settings', false);
              addLog('Updated drawing units & drafting settings', 'success');
            }}
            className="flex items-center gap-1.5 rounded-md bg-cyan-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-cyan-500 transition shadow-md shadow-cyan-600/30"
          >
            <Check className="h-4 w-4" />
            Apply Settings
          </button>
        </div>
      </div>
    </div>
  );
};
