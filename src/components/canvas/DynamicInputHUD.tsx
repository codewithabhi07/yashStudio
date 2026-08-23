'use client';

import React, { useState, useEffect, useRef } from 'react';
import { CADPoint, DimensionEntity, LineEntity, WallEntity } from '@/types/cad';
import { formatUnit, DEG2RAD } from '@/lib/geometry/math2d';
import { useCADStore } from '@/store/useCADStore';
import { Check, CornerDownLeft, Magnet, Crosshair, Compass } from 'lucide-react';

interface DynamicInputHUDProps {
  screenPos: { x: number; y: number };
  worldPos: CADPoint;
  referencePoint: CADPoint | null;
  onCommitMeasurement?: (dist: number, angleDeg?: number) => void;
}

export const DynamicInputHUD: React.FC<DynamicInputHUDProps> = ({
  screenPos,
  worldPos,
  referencePoint,
  onCommitMeasurement,
}) => {
  const { project, guideAngle, activeTool } = useCADStore();
  const units = project.settings.units;

  const [distInput, setDistInput] = useState('');
  const [angleInput, setAngleInput] = useState('');
  const [inputActive, setInputActive] = useState(false);

  let currentDist = 0;
  let currentAngle = 0;

  if (referencePoint) {
    const dx = worldPos.x - referencePoint.x;
    const dy = worldPos.y - referencePoint.y;
    currentDist = Math.hypot(dx, dy);
    const rawAng = (Math.atan2(dy, dx) * 180) / Math.PI;
    currentAngle = (rawAng + 360) % 360;
  }

  const isDrawingTool =
    activeTool === 'line' ||
    activeTool === 'wall' ||
    activeTool === 'rectangle' ||
    activeTool === 'circle' ||
    activeTool === 'dimension';

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      const d = parseFloat(distInput);
      const a = angleInput ? parseFloat(angleInput) : (guideAngle !== null ? guideAngle : currentAngle);
      if (!isNaN(d) && onCommitMeasurement) {
        onCommitMeasurement(d, a);
        setDistInput('');
        setAngleInput('');
        setInputActive(false);
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
    } else if (e.key === 'Escape') {
      setInputActive(false);
      setDistInput('');
    }
  };

  return (
    <div
      className="pointer-events-auto absolute z-30 flex flex-col gap-1.5 rounded-lg bg-slate-950/95 px-2.5 py-1.5 text-xs text-slate-200 shadow-2xl backdrop-blur-md border border-slate-700/90 font-mono select-none"
      style={{
        left: typeof window !== 'undefined' ? Math.min(window.innerWidth - 240, Math.max(10, screenPos.x + 22)) : screenPos.x + 22,
        top: typeof window !== 'undefined' ? Math.min(window.innerHeight - 140, Math.max(10, screenPos.y + 22)) : screenPos.y + 22,
      }}
    >
      {/* Absolute & Relative Coordinates */}
      <div className="flex items-center justify-between gap-3 text-[11px]">
        <div className="flex items-center gap-1.5">
          <span className="text-slate-500">X:</span>
          <span className="text-cyan-400 font-semibold">{formatUnit(worldPos.x, units, 0)}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-slate-500">Y:</span>
          <span className="text-cyan-400 font-semibold">{formatUnit(worldPos.y, units, 0)}</span>
        </div>
      </div>

      {/* Live Measurement & Interactive Distance Input */}
      {referencePoint && isDrawingTool && (
        <div className="flex flex-col gap-1.5 border-t border-slate-800 pt-1 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400">Distance ({units}):</span>
            <div className="flex items-center gap-1">
              <input
                type="text"
                placeholder={currentDist.toFixed(1)}
                value={distInput}
                onChange={(e) => {
                  setDistInput(e.target.value);
                  setInputActive(true);
                }}
                onKeyDown={handleKeyDown}
                className="w-20 rounded bg-slate-900 px-1.5 py-0.5 text-right font-bold text-amber-300 border border-slate-700 outline-none focus:border-amber-400 focus:bg-slate-800"
              />
              <span className="text-[10px] text-slate-500">{units}</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400">Angle (°):</span>
            <div className="flex items-center gap-1">
              <input
                type="text"
                placeholder={guideAngle !== null ? `${guideAngle.toFixed(0)}°` : `${currentAngle.toFixed(1)}°`}
                value={angleInput}
                onChange={(e) => {
                  setAngleInput(e.target.value);
                  setInputActive(true);
                }}
                onKeyDown={handleKeyDown}
                className="w-16 rounded bg-slate-900 px-1.5 py-0.5 text-right font-bold text-emerald-400 border border-slate-700 outline-none focus:border-emerald-400 focus:bg-slate-800"
              />
              <span className="text-[10px] text-slate-500">deg</span>
            </div>
          </div>

          {inputActive && (
            <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5 border-t border-slate-800/60">
              <span className="text-amber-400 font-medium">Press Enter to place</span>
              <button
                onClick={() => {
                  const d = parseFloat(distInput);
                  const a = angleInput ? parseFloat(angleInput) : (guideAngle !== null ? guideAngle : currentAngle);
                  if (!isNaN(d) && onCommitMeasurement) {
                    onCommitMeasurement(d, a);
                    setDistInput('');
                    setAngleInput('');
                    setInputActive(false);
                  }
                }}
                className="flex items-center gap-0.5 rounded bg-amber-500/20 text-amber-300 px-1.5 py-0.5 hover:bg-amber-500 hover:text-slate-950 font-semibold"
              >
                <CornerDownLeft className="h-2.5 w-2.5" />
                Apply
              </button>
            </div>
          )}
        </div>
      )}

      {/* Quick Drafting Badges (Osnap, Ortho, Polar) */}
      <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-800/60 text-[9px]">
        <div className="flex items-center gap-1.5 text-slate-400">
          <span className={project.snapSettings.enabled ? 'text-emerald-400 font-bold' : 'text-slate-600'}>
            SNAP
          </span>
          <span>•</span>
          <span className={project.snapSettings.orthoMode ? 'text-amber-400 font-bold' : 'text-slate-600'}>
            ORTHO
          </span>
          <span>•</span>
          <span className={project.snapSettings.polarTracking ? 'text-blue-400 font-bold' : 'text-slate-600'}>
            POLAR ({project.settings.polarIncrementAngle || 45}°)
          </span>
        </div>

        {project.settings.autoDimension && (
          <span className="rounded bg-emerald-950/60 px-1 text-emerald-300 border border-emerald-800/40">
            +DIM
          </span>
        )}
      </div>
    </div>
  );
};
