'use client';

import React, { useState } from 'react';
import { useCADStore } from '@/store/useCADStore';
import {
  CADEntity,
  FloorMaterial,
  WallMaterial,
  DoorType,
  UnitType,
} from '@/types/cad';
import { calculateRoomMetrics } from '@/lib/geometry/architectural';
import { distance, angleBetween, DEG2RAD, formatUnit } from '@/lib/geometry/math2d';
import {
  Sliders,
  Copy,
  Trash2,
  Lock,
  Unlock,
  RotateCw,
  Info,
  Ruler,
  Maximize2,
  Paintbrush,
  X,
} from 'lucide-react';

export const CADPropertiesPanel: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const {
    project,
    selectedIds,
    updateEntity,
    deleteSelected,
    addEntities,
    scaleSelectedEntities,
    pushHistory,
    addLog,
    setActiveLayerId,
    setUnits,
  } = useCADStore();

  const selectedEntities = project.entities.filter((e) => selectedIds.includes(e.id));
  const singleEntity = selectedEntities.length === 1 ? selectedEntities[0] : null;

  const handleDuplicate = () => {
    if (selectedEntities.length === 0) return;
    const duplicates = selectedEntities.map((e) => {
      const cloned = JSON.parse(JSON.stringify(e)) as CADEntity;
      cloned.id = 'ent_' + Math.random().toString(36).substring(2, 9);
      if ('start' in cloned && 'end' in cloned) {
        cloned.start.x += 500;
        cloned.start.y += 500;
        cloned.end.x += 500;
        cloned.end.y += 500;
      } else if ('x' in cloned && 'y' in cloned) {
        cloned.x += 500;
        cloned.y += 500;
      } else if ('cx' in cloned && 'cy' in cloned) {
        cloned.cx += 500;
        cloned.cy += 500;
      } else if ('position' in cloned) {
        cloned.position.x += 500;
        cloned.position.y += 500;
      }
      return cloned;
    });
    addEntities(duplicates);
  };

  const handleRotate90 = () => {
    if (!singleEntity) return;
    const currentRot = singleEntity.rotation || 0;
    updateEntity(singleEntity.id, { rotation: (currentRot + 90) % 360 });
  };

  const handleToggleLock = () => {
    if (!singleEntity) return;
    updateEntity(singleEntity.id, { locked: !singleEntity.locked });
  };

  return (
    <>
      {/* 1. Desktop & Tablet Sticky Sidebar */}
      <aside className="hidden md:flex flex-col w-72 border-l border-slate-800 bg-slate-900/95 p-3 text-slate-200 select-none overflow-y-auto text-xs shrink-0">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
          <div className="flex items-center gap-1.5 font-semibold text-slate-100">
            <Sliders className="h-4 w-4 text-cyan-400" />
            <span>Properties Inspector</span>
          </div>
          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono text-slate-400">
            {selectedIds.length > 0 ? `${selectedIds.length} Selected` : 'Drawing'}
          </span>
        </div>

      {/* 1. If NO Selection: Project & Drawing Level Properties */}
      {selectedEntities.length === 0 && (
        <div className="space-y-4">
          <div className="rounded-lg bg-slate-950/60 p-2.5 border border-slate-800/80 space-y-2">
            <span className="font-semibold text-slate-300">Project Overview</span>
            <div className="flex justify-between py-1 border-b border-slate-800/40">
              <span className="text-slate-400">Project Name</span>
              <span className="font-medium text-slate-200">{project.name}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-800/40">
              <span className="text-slate-400">Entities Count</span>
              <span className="font-mono text-cyan-400">{project.entities.length} items</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-800/40">
              <span className="text-slate-400">Total Layers</span>
              <span className="font-mono text-cyan-400">{project.layers.length} layers</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-400">Base Units</span>
              <select
                value={project.settings.units}
                onChange={(e) => setUnits(e.target.value as UnitType)}
                className="rounded bg-slate-800 px-2 py-0.5 text-xs text-cyan-400 border border-slate-700 outline-none"
              >
                <option value="mm">Millimeters (mm)</option>
                <option value="cm">Centimeters (cm)</option>
                <option value="m">Meters (m)</option>
                <option value="in">Inches (in)</option>
                <option value="ft">Feet (ft)</option>
              </select>
            </div>
          </div>

          <div className="rounded-lg bg-slate-950/60 p-2.5 border border-slate-800/80 space-y-2">
            <span className="font-semibold text-slate-300">Active Layer</span>
            <select
              value={project.activeLayerId}
              onChange={(e) => setActiveLayerId(e.target.value)}
              className="w-full rounded bg-slate-800 px-2.5 py-1 text-xs text-slate-200 border border-slate-700 outline-none"
            >
              {project.layers.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-lg bg-cyan-950/20 border border-cyan-500/20 p-3 text-[11px] text-cyan-300/80 leading-relaxed">
            <Info className="h-4 w-4 text-cyan-400 mb-1" />
            Click any line, wall, room, or furniture on the canvas to inspect and edit its precise geometry, dimensions, and materials.
          </div>
        </div>
      )}

      {/* 2. Single Entity Detailed Property Inspector */}
      {singleEntity && (
        <div className="space-y-3.5">
          {/* Entity Type & Layer */}
          <div className="rounded-lg bg-slate-950/60 p-2.5 border border-slate-800/80 space-y-2">
            <div className="flex justify-between items-center">
              <span className="font-bold uppercase tracking-wider text-cyan-400">{singleEntity.type}</span>
              <span className="text-[10px] font-mono text-slate-500">{singleEntity.id}</span>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-slate-400">Layer:</span>
              <select
                value={singleEntity.layerId}
                onChange={(e) => updateEntity(singleEntity.id, { layerId: e.target.value })}
                className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-200 border border-slate-700 outline-none flex-1"
              >
                {project.layers.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Geometry Coordinates & Editable Dimensions */}
          <div className="rounded-lg bg-slate-950/60 p-2.5 border border-slate-800/80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-300">Dimensions & Geometry</span>
              <span className="text-[10px] text-cyan-400 font-mono uppercase">{singleEntity.type}</span>
            </div>

            {/* Line Specific Editing (Length, Width/Stroke, Angle, Coordinates) */}
            {singleEntity.type === 'line' && (() => {
              const len = distance(singleEntity.start, singleEntity.end);
              const ang = (angleBetween(singleEntity.start, singleEntity.end) + 360) % 360;
              const strokeW = singleEntity.strokeWidth ?? 1.5;

              const handleLengthChange = (newLen: number) => {
                const rad = ang * DEG2RAD;
                updateEntity(singleEntity.id, {
                  end: {
                    x: singleEntity.start.x + newLen * Math.cos(rad),
                    y: singleEntity.start.y + newLen * Math.sin(rad),
                  },
                });
              };

              const handleAngleChange = (newAng: number) => {
                const rad = newAng * DEG2RAD;
                updateEntity(singleEntity.id, {
                  end: {
                    x: singleEntity.start.x + len * Math.cos(rad),
                    y: singleEntity.start.y + len * Math.sin(rad),
                  },
                });
              };

              return (
                <div className="space-y-2.5">
                  {/* Length & Width (Thickness) Primary Inputs */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-semibold text-amber-400">
                        Length ({project.settings.units})
                      </label>
                      <input
                        type="number"
                        step="10"
                        value={parseFloat(len.toFixed(1))}
                        onChange={(e) => handleLengthChange(parseFloat(e.target.value) || 1)}
                        className="w-full mt-0.5 rounded bg-slate-900 px-2 py-1 font-mono text-xs font-bold text-amber-300 border border-slate-700 outline-none focus:border-amber-400"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-semibold text-cyan-400">
                        Line Width / Thickness (px)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0.5"
                        max="24"
                        value={strokeW}
                        onChange={(e) =>
                          updateEntity(singleEntity.id, {
                            strokeWidth: parseFloat(e.target.value) || 1,
                          })
                        }
                        className="w-full mt-0.5 rounded bg-slate-900 px-2 py-1 font-mono text-xs font-bold text-cyan-300 border border-slate-700 outline-none focus:border-cyan-400"
                      />
                    </div>
                  </div>

                  {/* Angle & Quick Stroke Presets */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-400">Orientation Angle (°)</label>
                      <input
                        type="number"
                        step="1"
                        value={parseFloat(ang.toFixed(1))}
                        onChange={(e) => handleAngleChange(parseFloat(e.target.value) || 0)}
                        className="w-full mt-0.5 rounded bg-slate-800 px-2 py-1 font-mono text-xs text-slate-200 border border-slate-700"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] text-slate-400">Width Presets</label>
                      <div className="flex gap-1 mt-0.5">
                        {[1, 2, 3, 5, 8].map((w) => (
                          <button
                            key={w}
                            onClick={() => updateEntity(singleEntity.id, { strokeWidth: w })}
                            className={`flex-1 rounded py-0.5 text-[10px] font-mono border transition ${
                              strokeW === w
                                ? 'bg-cyan-600 text-white border-cyan-500 font-bold'
                                : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
                            }`}
                          >
                            {w}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Start / End Vertex Coordinates */}
                  <div className="border-t border-slate-800/80 pt-2 space-y-1.5">
                    <span className="text-[10px] font-semibold text-slate-400">End-point Coordinates</span>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[9px] text-slate-500">Start X</label>
                        <input
                          type="number"
                          value={singleEntity.start.x}
                          onChange={(e) =>
                            updateEntity(singleEntity.id, {
                              start: { ...singleEntity.start, x: parseFloat(e.target.value) || 0 },
                            })
                          }
                          className="w-full rounded bg-slate-800 px-2 py-0.5 font-mono text-xs border border-slate-700"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] text-slate-500">Start Y</label>
                        <input
                          type="number"
                          value={singleEntity.start.y}
                          onChange={(e) =>
                            updateEntity(singleEntity.id, {
                              start: { ...singleEntity.start, y: parseFloat(e.target.value) || 0 },
                            })
                          }
                          className="w-full rounded bg-slate-800 px-2 py-0.5 font-mono text-xs border border-slate-700"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[9px] text-slate-500">End X</label>
                        <input
                          type="number"
                          value={singleEntity.end.x}
                          onChange={(e) =>
                            updateEntity(singleEntity.id, {
                              end: { ...singleEntity.end, x: parseFloat(e.target.value) || 0 },
                            })
                          }
                          className="w-full rounded bg-slate-800 px-2 py-0.5 font-mono text-xs border border-slate-700"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] text-slate-500">End Y</label>
                        <input
                          type="number"
                          value={singleEntity.end.y}
                          onChange={(e) =>
                            updateEntity(singleEntity.id, {
                              end: { ...singleEntity.end, y: parseFloat(e.target.value) || 0 },
                            })
                          }
                          className="w-full rounded bg-slate-800 px-2 py-0.5 font-mono text-xs border border-slate-700"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Wall Specific Editing (Length, Thickness/Width, Height, Angle, Material) */}
            {singleEntity.type === 'wall' && (() => {
              const len = distance(singleEntity.start, singleEntity.end);
              const ang = (angleBetween(singleEntity.start, singleEntity.end) + 360) % 360;

              const handleWallLengthChange = (newLen: number) => {
                const rad = ang * DEG2RAD;
                updateEntity(singleEntity.id, {
                  end: {
                    x: singleEntity.start.x + newLen * Math.cos(rad),
                    y: singleEntity.start.y + newLen * Math.sin(rad),
                  },
                });
              };

              const handleWallAngleChange = (newAng: number) => {
                const rad = newAng * DEG2RAD;
                updateEntity(singleEntity.id, {
                  end: {
                    x: singleEntity.start.x + len * Math.cos(rad),
                    y: singleEntity.start.y + len * Math.sin(rad),
                  },
                });
              };

              return (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-semibold text-amber-400">
                        Wall Length ({project.settings.units})
                      </label>
                      <input
                        type="number"
                        step="50"
                        value={parseFloat(len.toFixed(1))}
                        onChange={(e) => handleWallLengthChange(parseFloat(e.target.value) || 100)}
                        className="w-full mt-0.5 rounded bg-slate-900 px-2 py-1 font-mono text-xs font-bold text-amber-300 border border-slate-700"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-semibold text-cyan-400">
                        Thickness / Width (mm)
                      </label>
                      <input
                        type="number"
                        step="10"
                        value={singleEntity.thickness}
                        onChange={(e) =>
                          updateEntity(singleEntity.id, {
                            thickness: parseFloat(e.target.value) || 200,
                          })
                        }
                        className="w-full mt-0.5 rounded bg-slate-900 px-2 py-1 font-mono text-xs font-bold text-cyan-300 border border-slate-700"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-400">Wall Height (mm)</label>
                      <input
                        type="number"
                        step="100"
                        value={singleEntity.height}
                        onChange={(e) =>
                          updateEntity(singleEntity.id, {
                            height: parseFloat(e.target.value) || 2800,
                          })
                        }
                        className="w-full rounded bg-slate-800 px-2 py-1 font-mono text-xs border border-slate-700"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] text-slate-400">Angle (°)</label>
                      <input
                        type="number"
                        step="1"
                        value={parseFloat(ang.toFixed(1))}
                        onChange={(e) => handleWallAngleChange(parseFloat(e.target.value) || 0)}
                        className="w-full rounded bg-slate-800 px-2 py-1 font-mono text-xs border border-slate-700"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] text-slate-400">Wall Material</label>
                    <select
                      value={singleEntity.material}
                      onChange={(e) =>
                        updateEntity(singleEntity.id, { material: e.target.value as WallMaterial })
                      }
                      className="w-full mt-0.5 rounded bg-slate-800 px-2 py-1 text-xs border border-slate-700"
                    >
                      <option value="brick">Brick Wall (Standard)</option>
                      <option value="concrete">Reinforced Concrete</option>
                      <option value="drywall">Drywall Partition (100mm)</option>
                      <option value="glass">Frameless Glass Panel</option>
                      <option value="wood">Timber Stud Partition</option>
                    </select>
                  </div>
                </div>
              );
            })()}

            {/* Rectangle Editing (Width, Height, Stroke Width) */}
            {singleEntity.type === 'rectangle' && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-semibold text-amber-400">
                      Width ({project.settings.units})
                    </label>
                    <input
                      type="number"
                      value={singleEntity.width}
                      onChange={(e) =>
                        updateEntity(singleEntity.id, { width: parseFloat(e.target.value) || 100 })
                      }
                      className="w-full mt-0.5 rounded bg-slate-900 px-2 py-1 font-mono text-xs font-bold text-amber-300 border border-slate-700"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-amber-400">
                      Length / Height ({project.settings.units})
                    </label>
                    <input
                      type="number"
                      value={singleEntity.height}
                      onChange={(e) =>
                        updateEntity(singleEntity.id, { height: parseFloat(e.target.value) || 100 })
                      }
                      className="w-full mt-0.5 rounded bg-slate-900 px-2 py-1 font-mono text-xs font-bold text-amber-300 border border-slate-700"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-400">Border Width (px)</label>
                    <input
                      type="number"
                      step="0.5"
                      value={singleEntity.strokeWidth || 1.5}
                      onChange={(e) =>
                        updateEntity(singleEntity.id, { strokeWidth: parseFloat(e.target.value) || 1 })
                      }
                      className="w-full rounded bg-slate-800 px-2 py-1 font-mono text-xs border border-slate-700"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400">Corner Radius (mm)</label>
                    <input
                      type="number"
                      value={singleEntity.cornerRadius || 0}
                      onChange={(e) =>
                        updateEntity(singleEntity.id, { cornerRadius: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full rounded bg-slate-800 px-2 py-1 font-mono text-xs border border-slate-700"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Polyline Editing (Stroke Width) */}
            {singleEntity.type === 'polyline' && (
              <div className="space-y-2">
                <div>
                  <label className="text-[10px] font-semibold text-cyan-400">
                    Line Width / Stroke Thickness (px)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={singleEntity.strokeWidth || 1.5}
                    onChange={(e) =>
                      updateEntity(singleEntity.id, { strokeWidth: parseFloat(e.target.value) || 1 })
                    }
                    className="w-full mt-0.5 rounded bg-slate-900 px-2 py-1 font-mono text-xs text-cyan-300 border border-slate-700"
                  />
                </div>
                <div className="text-[10px] text-slate-500">
                  Vertices: {singleEntity.points.length} points • {singleEntity.closed ? 'Closed polygon' : 'Open path'}
                </div>
              </div>
            )}

            {/* Circle Editing (Radius, Diameter, Line Width) */}
            {singleEntity.type === 'circle' && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-semibold text-amber-400">
                      Radius ({project.settings.units})
                    </label>
                    <input
                      type="number"
                      value={singleEntity.radius}
                      onChange={(e) =>
                        updateEntity(singleEntity.id, { radius: parseFloat(e.target.value) || 50 })
                      }
                      className="w-full mt-0.5 rounded bg-slate-900 px-2 py-1 font-mono text-xs font-bold text-amber-300 border border-slate-700"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400">
                      Diameter ({project.settings.units})
                    </label>
                    <input
                      type="number"
                      value={singleEntity.radius * 2}
                      onChange={(e) =>
                        updateEntity(singleEntity.id, { radius: (parseFloat(e.target.value) || 100) / 2 })
                      }
                      className="w-full mt-0.5 rounded bg-slate-800 px-2 py-1 font-mono text-xs border border-slate-700"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] text-slate-400">Line Width (px)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={singleEntity.strokeWidth || 1.5}
                    onChange={(e) =>
                      updateEntity(singleEntity.id, { strokeWidth: parseFloat(e.target.value) || 1 })
                    }
                    className="w-full rounded bg-slate-800 px-2 py-1 font-mono text-xs border border-slate-700"
                  />
                </div>
              </div>
            )}
          </div>

          {singleEntity.type === 'door' && (
            <div className="rounded-lg bg-slate-950/60 p-2.5 border border-slate-800/80 space-y-2">
              <span className="font-semibold text-slate-300">Door Parameters</span>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-semibold text-amber-400">Width (mm)</label>
                  <input
                    type="number"
                    value={singleEntity.width}
                    onChange={(e) =>
                      updateEntity(singleEntity.id, { width: parseFloat(e.target.value) || 900 })
                    }
                    className="w-full rounded bg-slate-900 px-2 py-1 font-mono text-xs font-bold text-amber-300 border border-slate-700"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-cyan-400">Swing Angle (°)</label>
                  <input
                    type="number"
                    value={singleEntity.swingAngle}
                    onChange={(e) =>
                      updateEntity(singleEntity.id, { swingAngle: parseFloat(e.target.value) || 90 })
                    }
                    className="w-full rounded bg-slate-900 px-2 py-1 font-mono text-xs font-bold text-cyan-300 border border-slate-700"
                  />
                </div>
              </div>

              {/* Quick Standard Door Width Presets */}
              <div>
                <label className="text-[10px] text-slate-400">Standard Sizes</label>
                <div className="grid grid-cols-4 gap-1 mt-1">
                  {[
                    { label: '750mm', w: 750 },
                    { label: '900mm', w: 900 },
                    { label: '1.2m', w: 1200 },
                    { label: '1.6m', w: 1600 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      onClick={() => {
                        updateEntity(singleEntity.id, { width: preset.w });
                        pushHistory(`Changed door width to ${preset.w}mm`);
                      }}
                      className={`rounded py-1 text-[10px] font-mono font-semibold transition ${
                        singleEntity.width === preset.w
                          ? 'bg-amber-500/30 text-amber-300 border border-amber-500/60'
                          : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400">Door Type</label>
                  <select
                    value={singleEntity.doorType}
                    onChange={(e) =>
                      updateEntity(singleEntity.id, { doorType: e.target.value as DoorType })
                    }
                    className="w-full rounded bg-slate-800 px-2 py-1 text-xs border border-slate-700"
                  >
                    <option value="single">Single Swing</option>
                    <option value="double">Double Swing</option>
                    <option value="sliding">Sliding Pocket</option>
                    <option value="entrance">Main Entrance</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-slate-400">Open Direction</label>
                  <select
                    value={singleEntity.openDirection || 'inward'}
                    onChange={(e) =>
                      updateEntity(singleEntity.id, { openDirection: e.target.value as any })
                    }
                    className="w-full rounded bg-slate-800 px-2 py-1 text-xs border border-slate-700"
                  >
                    <option value="inward">Inward</option>
                    <option value="outward">Outward</option>
                    <option value="left">Left Hinge</option>
                    <option value="right">Right Hinge</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Window Specific Editing (Width, Height, Elevation, Type) */}
          {singleEntity.type === 'window' && (
            <div className="rounded-lg bg-slate-950/60 p-2.5 border border-slate-800/80 space-y-2">
              <span className="font-semibold text-slate-300">Window Parameters</span>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-semibold text-amber-400">Width (mm)</label>
                  <input
                    type="number"
                    value={singleEntity.width}
                    onChange={(e) =>
                      updateEntity(singleEntity.id, { width: parseFloat(e.target.value) || 1200 })
                    }
                    className="w-full rounded bg-slate-900 px-2 py-1 font-mono text-xs font-bold text-amber-300 border border-slate-700"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-cyan-400">Height (mm)</label>
                  <input
                    type="number"
                    value={singleEntity.height || 1200}
                    onChange={(e) =>
                      updateEntity(singleEntity.id, { height: parseFloat(e.target.value) || 1200 })
                    }
                    className="w-full rounded bg-slate-900 px-2 py-1 font-mono text-xs font-bold text-cyan-300 border border-slate-700"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400">Sill Elevation (mm)</label>
                  <input
                    type="number"
                    value={singleEntity.elevation || 900}
                    onChange={(e) =>
                      updateEntity(singleEntity.id, { elevation: parseFloat(e.target.value) || 900 })
                    }
                    className="w-full rounded bg-slate-800 px-2 py-1 font-mono text-xs border border-slate-700"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400">Rotation (°)</label>
                  <input
                    type="number"
                    value={singleEntity.rotation || 0}
                    onChange={(e) =>
                      updateEntity(singleEntity.id, { rotation: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full rounded bg-slate-800 px-2 py-1 font-mono text-xs border border-slate-700"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Furniture & Fixtures Specific Editing (Label, Width, Depth, Height, Scale Presets) */}
          {singleEntity.type === 'furniture' && (
            <div className="rounded-lg bg-slate-950/60 p-2.5 border border-slate-800/80 space-y-2">
              <span className="font-semibold text-slate-300">Fixture / Furniture Size</span>
              <div>
                <label className="text-[10px] text-slate-400">Label / Name</label>
                <input
                  type="text"
                  value={singleEntity.label}
                  onChange={(e) => updateEntity(singleEntity.id, { label: e.target.value })}
                  className="w-full rounded bg-slate-800 px-2 py-1 text-xs border border-slate-700"
                />
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <div>
                  <label className="text-[10px] font-semibold text-amber-400">Width (mm)</label>
                  <input
                    type="number"
                    value={singleEntity.width}
                    onChange={(e) =>
                      updateEntity(singleEntity.id, { width: parseFloat(e.target.value) || 100 })
                    }
                    className="w-full rounded bg-slate-900 px-1.5 py-1 font-mono text-xs font-bold text-amber-300 border border-slate-700"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-cyan-400">Depth (mm)</label>
                  <input
                    type="number"
                    value={singleEntity.depth}
                    onChange={(e) =>
                      updateEntity(singleEntity.id, { depth: parseFloat(e.target.value) || 100 })
                    }
                    className="w-full rounded bg-slate-900 px-1.5 py-1 font-mono text-xs font-bold text-cyan-300 border border-slate-700"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400">Height (mm)</label>
                  <input
                    type="number"
                    value={singleEntity.height || 750}
                    onChange={(e) =>
                      updateEntity(singleEntity.id, { height: parseFloat(e.target.value) || 100 })
                    }
                    className="w-full rounded bg-slate-800 px-1.5 py-1 font-mono text-xs border border-slate-700"
                  />
                </div>
              </div>

              {/* Quick Size Scale Multiplier Buttons */}
              <div className="border-t border-slate-800/80 pt-2 space-y-1">
                <label className="text-[10px] font-semibold text-slate-400">Quick Size Scaling</label>
                <div className="grid grid-cols-4 gap-1">
                  {[
                    { label: '-20%', factor: 0.8 },
                    { label: '+25%', factor: 1.25 },
                    { label: '1.5x', factor: 1.5 },
                    { label: '2.0x', factor: 2.0 },
                  ].map((s) => (
                    <button
                      key={s.label}
                      onClick={() => {
                        scaleSelectedEntities(s.factor);
                        pushHistory(`Scaled ${singleEntity.label} by ${s.label}`);
                        addLog(`Scaled size to ${s.label}`, 'success');
                      }}
                      className="rounded bg-slate-800 hover:bg-cyan-600 hover:text-white py-1 text-[10px] font-bold font-mono transition border border-slate-700 text-slate-300"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {singleEntity.type === 'room' && (
            <div className="rounded-lg bg-slate-950/60 p-2.5 border border-slate-800/80 space-y-2">
              <span className="font-semibold text-slate-300">Room & Area Information</span>
              <div>
                <label className="text-[10px] text-slate-400">Room Name</label>
                <input
                  type="text"
                  value={singleEntity.name}
                  onChange={(e) => updateEntity(singleEntity.id, { name: e.target.value })}
                  className="w-full rounded bg-slate-800 px-2 py-1 text-xs border border-slate-700"
                />
              </div>

              <div>
                <label className="text-[10px] text-slate-400">Floor Material</label>
                <select
                  value={singleEntity.floorMaterial}
                  onChange={(e) =>
                    updateEntity(singleEntity.id, { floorMaterial: e.target.value as FloorMaterial })
                  }
                  className="w-full rounded bg-slate-800 px-2 py-1 text-xs border border-slate-700"
                >
                  <option value="hardwood">Hardwood Timber</option>
                  <option value="tile">Ceramic Tile</option>
                  <option value="marble">Italian Marble</option>
                  <option value="carpet">Acoustic Carpet</option>
                  <option value="concrete">Polished Concrete</option>
                </select>
              </div>

              <div className="mt-2 rounded bg-slate-900 p-2 border border-slate-800 text-[11px] text-slate-300">
                <div className="flex justify-between">
                  <span>Calculated Area:</span>
                  <span className="font-bold text-cyan-400">
                    {calculateRoomMetrics(singleEntity).areaSqM.toFixed(1)} m²
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Perimeter:</span>
                  <span>{calculateRoomMetrics(singleEntity).perimeterM.toFixed(1)} m</span>
                </div>
              </div>
            </div>
          )}

          {/* Quick Actions Bar */}
          <div className="rounded-lg bg-slate-950/60 p-2.5 border border-slate-800/80 space-y-2">
            <span className="font-semibold text-slate-300">Quick Actions</span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={handleDuplicate}
                className="flex items-center justify-center gap-1 rounded bg-slate-800 px-2 py-1.5 hover:bg-slate-700 transition"
              >
                <Copy className="h-3.5 w-3.5 text-cyan-400" />
                Duplicate
              </button>
              <button
                onClick={handleRotate90}
                className="flex items-center justify-center gap-1 rounded bg-slate-800 px-2 py-1.5 hover:bg-slate-700 transition"
              >
                <RotateCw className="h-3.5 w-3.5 text-amber-400" />
                Rotate 90°
              </button>
              <button
                onClick={handleToggleLock}
                className="flex items-center justify-center gap-1 rounded bg-slate-800 px-2 py-1.5 hover:bg-slate-700 transition"
              >
                {singleEntity.locked ? (
                  <>
                    <Unlock className="h-3.5 w-3.5 text-emerald-400" />
                    Unlock
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5 text-slate-400" />
                    Lock
                  </>
                )}
              </button>
              <button
                onClick={deleteSelected}
                className="flex items-center justify-center gap-1 rounded bg-rose-950/40 border border-rose-800/50 px-2 py-1.5 text-rose-300 hover:bg-rose-900/60 transition"
              >
                <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Multiple Entities Selected */}
      {selectedEntities.length > 1 && (
        <div className="space-y-3">
          <div className="rounded-lg bg-slate-950/60 p-2.5 border border-slate-800/80 space-y-2">
            <span className="font-semibold text-slate-200">
              Multiple Objects ({selectedEntities.length})
            </span>
            <p className="text-[11px] text-slate-400">
              Move, copy, scale, rotate, align, or batch delete all selected entities together.
            </p>

            {/* Batch Scale Multiplier */}
            <div className="border-t border-slate-800/80 pt-2 space-y-1">
              <label className="text-[10px] font-semibold text-slate-400">Batch Scale / Resize</label>
              <div className="grid grid-cols-4 gap-1">
                {[
                  { label: '-20%', factor: 0.8 },
                  { label: '+25%', factor: 1.25 },
                  { label: '0.5x', factor: 0.5 },
                  { label: '2.0x', factor: 2.0 },
                ].map((s) => (
                  <button
                    key={s.label}
                    onClick={() => {
                      scaleSelectedEntities(s.factor);
                      pushHistory(`Scaled ${selectedEntities.length} objects by ${s.label}`);
                      addLog(`Scaled ${selectedEntities.length} objects to ${s.label}`, 'success');
                    }}
                    className="rounded bg-slate-800 hover:bg-cyan-600 hover:text-white py-1 text-[10px] font-bold font-mono transition border border-slate-700 text-slate-300"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleDuplicate}
              className="flex items-center justify-center gap-1 rounded bg-slate-800 py-1.5 hover:bg-slate-700"
            >
              <Copy className="h-3.5 w-3.5 text-cyan-400" />
              Duplicate All
            </button>
            <button
              onClick={deleteSelected}
              className="flex items-center justify-center gap-1 rounded bg-rose-950/40 border border-rose-800/50 py-1.5 text-rose-300 hover:bg-rose-900"
            >
              <Trash2 className="h-3.5 w-3.5 text-rose-400" />
              Delete All
            </button>
          </div>
        </div>
      )}
    </aside>

    {/* 2. Mobile Floating Inspector FAB Button */}
    <button
      onClick={() => setMobileOpen(true)}
      className="md:hidden fixed top-14 right-3 z-30 flex items-center gap-1.5 rounded-full bg-slate-900/90 border border-cyan-500/60 px-3 py-1.5 text-xs text-cyan-300 shadow-2xl backdrop-blur-md font-semibold"
      title="Open Properties Inspector"
    >
      <Sliders className="h-3.5 w-3.5 text-cyan-400" />
      <span>{selectedIds.length > 0 ? `Selected (${selectedIds.length})` : 'Properties'}</span>
    </button>

    {/* 3. Mobile Slide-Over Properties Sheet */}
    {mobileOpen && (
      <div className="fixed inset-0 z-50 flex md:hidden justify-end">
        <div
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
        <div className="relative flex w-full max-w-sm flex-col bg-slate-900 border-l border-slate-800 p-4 text-slate-100 shadow-2xl overflow-y-auto">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-cyan-400" />
              <span className="font-bold text-sm">Properties Inspector</span>
              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono text-slate-400">
                {selectedIds.length > 0 ? `${selectedIds.length} Selected` : 'Drawing'}
              </span>
            </div>
            <button
              onClick={() => setMobileOpen(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Render Active Mobile Content */}
          {selectedEntities.length === 0 && (
            <div className="space-y-3 text-xs">
              <div className="rounded-lg bg-slate-950/60 p-3 border border-slate-800 space-y-2">
                <span className="font-semibold text-slate-300">Project Overview</span>
                <div className="flex justify-between py-1 border-b border-slate-800/40">
                  <span className="text-slate-400">Project Name</span>
                  <span className="font-medium text-slate-200">{project.name}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/40">
                  <span className="text-slate-400">Entities Count</span>
                  <span className="font-mono text-cyan-400">{project.entities.length} items</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/40">
                  <span className="text-slate-400">Units</span>
                  <span className="font-mono text-amber-400">{project.settings.units.toUpperCase()}</span>
                </div>
              </div>
              <p className="text-[11px] text-slate-400 italic">
                Tap on any line, wall, furniture, bed, sofa, car, tap, or door on the canvas to edit its properties.
              </p>
            </div>
          )}

          {singleEntity && (
            <div className="space-y-3 text-xs">
              <div className="rounded-lg bg-slate-950/60 p-2.5 border border-slate-800 space-y-2">
                <span className="font-bold text-cyan-400 uppercase tracking-wider">{singleEntity.type}</span>
                <span className="text-[10px] font-mono text-slate-500 ml-2">{singleEntity.id}</span>
              </div>

              {/* Furniture quick scale */}
              {singleEntity.type === 'furniture' && (
                <div className="rounded-lg bg-slate-950/60 p-2.5 border border-slate-800 space-y-2">
                  <span className="font-semibold text-slate-300">Fixture / Furniture Size</span>
                  <div>
                    <label className="text-[10px] text-slate-400">Name</label>
                    <input
                      type="text"
                      value={singleEntity.label}
                      onChange={(e) => updateEntity(singleEntity.id, { label: e.target.value })}
                      className="w-full rounded bg-slate-800 px-2 py-1 text-xs border border-slate-700"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-amber-400">Width (mm)</label>
                      <input
                        type="number"
                        value={singleEntity.width}
                        onChange={(e) => updateEntity(singleEntity.id, { width: parseFloat(e.target.value) || 100 })}
                        className="w-full rounded bg-slate-900 px-2 py-1 font-mono font-bold text-amber-300 border border-slate-700"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-cyan-400">Depth (mm)</label>
                      <input
                        type="number"
                        value={singleEntity.depth}
                        onChange={(e) => updateEntity(singleEntity.id, { depth: parseFloat(e.target.value) || 100 })}
                        className="w-full rounded bg-slate-900 px-2 py-1 font-mono font-bold text-cyan-300 border border-slate-700"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-1 pt-1">
                    {[{ l: '-20%', f: 0.8 }, { l: '+25%', f: 1.25 }, { l: '1.5x', f: 1.5 }, { l: '2x', f: 2.0 }].map((s) => (
                      <button
                        key={s.l}
                        onClick={() => {
                          scaleSelectedEntities(s.f);
                          pushHistory(`Scaled ${singleEntity.label}`);
                        }}
                        className="rounded bg-slate-800 py-1 text-[10px] font-bold text-slate-300 hover:bg-cyan-600 hover:text-white"
                      >
                        {s.l}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick Actions */}
              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  onClick={handleDuplicate}
                  className="flex items-center justify-center gap-1.5 rounded bg-slate-800 p-2 text-cyan-400 font-semibold"
                >
                  <Copy className="h-4 w-4" />
                  Duplicate
                </button>
                <button
                  onClick={() => {
                    deleteSelected();
                    setMobileOpen(false);
                  }}
                  className="flex items-center justify-center gap-1.5 rounded bg-rose-950/50 border border-rose-800/50 p-2 text-rose-300 font-semibold"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    )}
  </>
);
};
