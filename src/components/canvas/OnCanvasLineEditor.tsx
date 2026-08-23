'use client';

import React, { useState, useEffect } from 'react';
import { useCADStore } from '@/store/useCADStore';
import { CADEntity, LineEntity, WallEntity, RectEntity, DimensionEntity } from '@/types/cad';
import { distance, angleBetween, DEG2RAD, formatUnit, worldToScreen } from '@/lib/geometry/math2d';
import { copyEntities, rotateEntity } from '@/lib/geometry/modify';
import {
  Ruler,
  Check,
  X,
  Plus,
  Scaling,
  Edit3,
  ArrowRightLeft,
  Move,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  RotateCw,
  Copy,
  Trash2,
} from 'lucide-react';

interface OnCanvasLineEditorProps {
  canvasWidth: number;
  canvasHeight: number;
}

export const OnCanvasLineEditor: React.FC<OnCanvasLineEditorProps> = ({
  canvasWidth,
  canvasHeight,
}) => {
  const {
    project,
    viewport,
    selectedIds,
    updateEntity,
    addEntity,
    moveSelectedEntities,
    scaleSelectedEntities,
    pushHistory,
    deleteSelected,
    addLog,
  } = useCADStore();

  const [editLength, setEditLength] = useState<string>('');
  const [editWidth, setEditWidth] = useState<string>('');
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [moveStep, setMoveStep] = useState<number>(500); // 500mm default move step

  const selectedEntities = project.entities.filter((e) => selectedIds.includes(e.id));
  const entity = selectedEntities.length === 1 ? selectedEntities[0] : null;

  useEffect(() => {
    if (entity) {
      if (entity.type === 'line') {
        const len = distance(entity.start, entity.end);
        setEditLength(len.toFixed(1));
        setEditWidth((entity.strokeWidth ?? 1.5).toString());
      } else if (entity.type === 'wall') {
        const len = distance(entity.start, entity.end);
        setEditLength(len.toFixed(1));
        setEditWidth(entity.thickness.toString());
      } else if (entity.type === 'rectangle') {
        setEditLength(entity.width.toString());
        setEditWidth(entity.height.toString());
      } else if (entity.type === 'furniture') {
        setEditLength(entity.width.toString());
        setEditWidth(entity.depth.toString());
      }
    }
  }, [entity]);

  if (!entity && selectedEntities.length === 0) return null;

  // Calculate screen position for anchor
  let midWorld = { x: 0, y: 0 };
  let currentLength = 0;
  let currentAngle = 0;

  if (entity) {
    if (entity.type === 'line' || entity.type === 'wall') {
      midWorld = {
        x: (entity.start.x + entity.end.x) / 2,
        y: (entity.start.y + entity.end.y) / 2,
      };
      currentLength = distance(entity.start, entity.end);
      currentAngle = (angleBetween(entity.start, entity.end) + 360) % 360;
    } else if (entity.type === 'rectangle') {
      midWorld = {
        x: entity.x + entity.width / 2,
        y: entity.y,
      };
      currentLength = entity.width;
    } else if (entity.type === 'furniture' || entity.type === 'door' || entity.type === 'window') {
      midWorld = entity.position;
      currentLength = (entity as any).width || 1000;
    } else if (entity.type === 'dimension') {
      midWorld = {
        x: (entity.start.x + entity.end.x) / 2,
        y: (entity.start.y + entity.end.y) / 2,
      };
      currentLength = distance(entity.start, entity.end);
    } else if (entity.type === 'circle') {
      midWorld = { x: entity.cx, y: entity.cy - entity.radius };
      currentLength = entity.radius * 2;
    } else {
      midWorld = { x: 0, y: 0 };
    }
  } else if (selectedEntities.length > 1) {
    // Multi-selection center
    midWorld = {
      x: selectedEntities.reduce((acc, e) => acc + ('x' in e ? (e as any).x : 'start' in e ? (e as any).start.x : 'position' in e ? (e as any).position.x : 0), 0) / selectedEntities.length,
      y: selectedEntities.reduce((acc, e) => acc + ('y' in e ? (e as any).y : 'start' in e ? (e as any).start.y : 'position' in e ? (e as any).position.y : 0), 0) / selectedEntities.length,
    };
  }

  const screenPos = worldToScreen(midWorld, viewport, canvasWidth, canvasHeight);

  // Keep within visible bounds
  const posX = Math.max(160, Math.min(canvasWidth - 320, screenPos.x));
  const posY = Math.max(50, Math.min(canvasHeight - 60, screenPos.y - 45));

  const handleNudge = (dx: number, dy: number) => {
    moveSelectedEntities(dx, dy);
    pushHistory(`Moved ${selectedIds.length} object(s)`);
    addLog(`Moved object (${dx > 0 ? '+' : ''}${dx}mm, ${dy > 0 ? '+' : ''}${dy}mm)`, 'info');
  };

  const handleScale = (factor: number) => {
    scaleSelectedEntities(factor);
    pushHistory(`Scaled ${selectedIds.length} object(s) by ${factor}x`);
    addLog(`Scaled size to ${(factor * 100).toFixed(0)}%`, 'success');
  };

  const handleRotate = (angle: number = 90) => {
    if (!entity) return;
    const center = midWorld;
    const rotated = rotateEntity(entity, center, angle);
    updateEntity(entity.id, rotated);
    pushHistory(`Rotated ${entity.type}`);
    addLog(`Rotated ${entity.type} by ${angle}°`, 'success');
  };

  const handleDuplicate = () => {
    if (selectedEntities.length === 0) return;
    const copies = copyEntities(selectedEntities, 500, 500);
    copies.forEach((c) => addEntity(c));
    pushHistory(`Duplicated ${selectedEntities.length} object(s)`);
    addLog(`Duplicated ${selectedEntities.length} object(s)`, 'success');
  };

  const handleApplyLength = () => {
    if (!entity) return;
    const newLen = parseFloat(editLength);
    if (isNaN(newLen) || newLen <= 0) return;

    if (entity.type === 'line') {
      const rad = currentAngle * DEG2RAD;
      const strokeW = parseFloat(editWidth) || (entity.strokeWidth ?? 1.5);
      updateEntity(entity.id, {
        end: {
          x: entity.start.x + newLen * Math.cos(rad),
          y: entity.start.y + newLen * Math.sin(rad),
        },
        strokeWidth: strokeW,
      });
      addLog(`Updated line length to ${formatUnit(newLen, project.settings.units, 0)}`, 'success');
    } else if (entity.type === 'wall') {
      const rad = currentAngle * DEG2RAD;
      const thk = parseFloat(editWidth) || entity.thickness;
      updateEntity(entity.id, {
        end: {
          x: entity.start.x + newLen * Math.cos(rad),
          y: entity.start.y + newLen * Math.sin(rad),
        },
        thickness: thk,
      });
      addLog(`Updated wall length to ${formatUnit(newLen, project.settings.units, 0)}`, 'success');
    } else if (entity.type === 'rectangle') {
      const newW = parseFloat(editLength) || entity.width;
      const newH = parseFloat(editWidth) || entity.height;
      updateEntity(entity.id, {
        width: newW,
        height: newH,
      });
      addLog(`Updated rectangle dimensions (${formatUnit(newW, project.settings.units, 0)} × ${formatUnit(newH, project.settings.units, 0)})`, 'success');
    } else if (entity.type === 'furniture') {
      const newW = parseFloat(editLength) || entity.width;
      const newD = parseFloat(editWidth) || entity.depth;
      updateEntity(entity.id, {
        width: newW,
        depth: newD,
      });
      addLog(`Updated fixture size (${newW} × ${newD} mm)`, 'success');
    }
    setIsEditing(false);
  };

  const handleAddDimensionAnnotation = () => {
    if (!entity) return;
    if (entity.type === 'line' || entity.type === 'wall') {
      const dim: DimensionEntity = {
        id: `dim_${Math.random().toString(36).substring(2, 9)}`,
        type: 'dimension',
        layerId: 'layer_dimensions',
        dimType: 'aligned',
        start: entity.start,
        end: entity.end,
        offset: -250,
        customText: formatUnit(currentLength, project.settings.units, 0),
      };
      addEntity(dim);
      addLog(`Added dimension annotation (${formatUnit(currentLength, project.settings.units, 0)}) to drawing`, 'success');
    }
  };

  return (
    <div
      className="pointer-events-auto absolute z-30 flex items-center gap-1.5 rounded-lg bg-slate-950/95 px-3 py-1.5 text-xs text-slate-100 shadow-2xl border border-cyan-500/60 backdrop-blur-md font-mono select-none"
      style={{
        left: posX,
        top: posY,
        transform: 'translate(-50%, -100%)',
      }}
    >
      {!isEditing ? (
        <div className="flex items-center gap-1.5">
          {/* Dimension / Entity Tag */}
          <div
            onClick={() => setIsEditing(true)}
            className="flex items-center gap-1 cursor-pointer hover:text-cyan-400 group"
            title="Click to edit exact size or coordinates"
          >
            <Move className="h-3.5 w-3.5 text-cyan-400 animate-pulse" />
            <span className="font-bold text-amber-300 group-hover:underline">
              {entity ? (entity.type === 'furniture' ? `${entity.label} (${entity.width}×${entity.depth})` : formatUnit(currentLength, project.settings.units, 0)) : `${selectedEntities.length} Selected`}
            </span>
            {entity && entity.type === 'line' && (
              <span className="text-[10px] text-slate-400">(W: {entity.strokeWidth ?? 1.5}px)</span>
            )}
            {entity && entity.type === 'wall' && (
              <span className="text-[10px] text-slate-400">(Thk: {entity.thickness}mm)</span>
            )}
            <Edit3 className="h-3 w-3 text-slate-400 group-hover:text-cyan-400 ml-0.5" />
          </div>

          <div className="h-3.5 w-[1px] bg-slate-800" />

          {/* Quick Size Scale Increase / Decrease Buttons */}
          <div className="flex items-center gap-0.5 bg-slate-900 rounded p-0.5 border border-slate-800">
            <button
              onClick={() => handleScale(0.8)}
              className="flex items-center gap-0.5 px-1.5 py-0.5 hover:bg-cyan-600 hover:text-white rounded text-[10px] font-bold text-cyan-300 transition"
              title="Decrease Size by 20% (-20%)"
            >
              <Scaling className="h-3 w-3" />
              <span>-20%</span>
            </button>
            <button
              onClick={() => handleScale(1.25)}
              className="flex items-center gap-0.5 px-1.5 py-0.5 hover:bg-cyan-600 hover:text-white rounded text-[10px] font-bold text-emerald-300 transition"
              title="Increase Size by 25% (+25%)"
            >
              <Scaling className="h-3 w-3" />
              <span>+25%</span>
            </button>
            <button
              onClick={() => handleScale(2.0)}
              className="px-1.5 py-0.5 hover:bg-cyan-600 hover:text-white rounded text-[10px] font-bold text-amber-300 transition"
              title="Double Size (2x)"
            >
              2x
            </button>
          </div>

          <div className="h-3.5 w-[1px] bg-slate-800" />

          {/* Quick Move Nudge Controls */}
          <div className="flex items-center gap-0.5 bg-slate-900 rounded p-0.5 border border-slate-800">
            <button
              onClick={() => handleNudge(-moveStep, 0)}
              className="p-1 hover:bg-cyan-600 hover:text-white rounded text-slate-400 transition"
              title={`Move Left ${moveStep}mm (Arrow Left)`}
            >
              <ArrowLeft className="h-3 w-3" />
            </button>
            <button
              onClick={() => handleNudge(0, -moveStep)}
              className="p-1 hover:bg-cyan-600 hover:text-white rounded text-slate-400 transition"
              title={`Move Up ${moveStep}mm (Arrow Up)`}
            >
              <ArrowUp className="h-3 w-3" />
            </button>
            <button
              onClick={() => handleNudge(0, moveStep)}
              className="p-1 hover:bg-cyan-600 hover:text-white rounded text-slate-400 transition"
              title={`Move Down ${moveStep}mm (Arrow Down)`}
            >
              <ArrowDown className="h-3 w-3" />
            </button>
            <button
              onClick={() => handleNudge(moveStep, 0)}
              className="p-1 hover:bg-cyan-600 hover:text-white rounded text-slate-400 transition"
              title={`Move Right ${moveStep}mm (Arrow Right)`}
            >
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          {/* Quick Rotate */}
          <button
            onClick={() => handleRotate(90)}
            className="flex items-center gap-0.5 rounded bg-slate-800 px-1.5 py-0.5 text-slate-300 hover:bg-cyan-600 hover:text-white transition text-[11px]"
            title="Rotate 90°"
          >
            <RotateCw className="h-3 w-3" />
            <span>90°</span>
          </button>

          {/* Quick Duplicate / Copy */}
          <button
            onClick={handleDuplicate}
            className="p-1 rounded bg-slate-800 text-slate-300 hover:bg-cyan-600 hover:text-white transition"
            title="Duplicate Object"
          >
            <Copy className="h-3 w-3" />
          </button>

          {/* Quick Add Dimension */}
          {(entity?.type === 'line' || entity?.type === 'wall') && (
            <button
              onClick={handleAddDimensionAnnotation}
              className="flex items-center gap-1 rounded bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 px-2 py-0.5 hover:bg-cyan-600 hover:text-white transition text-[11px] font-semibold"
              title="Attach permanent CAD dimension line"
            >
              <Plus className="h-3 w-3" />
              <span>Dimension</span>
            </button>
          )}

          {/* Quick Delete */}
          <button
            onClick={deleteSelected}
            className="p-1 rounded bg-slate-800 text-rose-400 hover:bg-rose-600 hover:text-white transition"
            title="Delete Selected (Del)"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      ) : (
        /* Inline Edit Form */
        <div className="flex items-center gap-1.5 text-[11px]">
          <div className="flex items-center gap-1">
            <span className="text-amber-400 font-semibold">Width:</span>
            <input
              type="number"
              value={editLength}
              autoFocus
              onChange={(e) => setEditLength(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleApplyLength();
                else if (e.key === 'Escape') setIsEditing(false);
              }}
              className="w-20 rounded bg-slate-900 px-1.5 py-0.5 font-mono text-xs font-bold text-amber-300 border border-amber-500/80 outline-none"
            />
            <span className="text-[10px] text-slate-400">{project.settings.units}</span>
          </div>

          <div className="flex items-center gap-1">
            <span className="text-cyan-400 font-semibold">
              {entity?.type === 'wall' ? 'Thk:' : 'Height/Depth:'}
            </span>
            <input
              type="number"
              value={editWidth}
              onChange={(e) => setEditWidth(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleApplyLength();
                else if (e.key === 'Escape') setIsEditing(false);
              }}
              className="w-16 rounded bg-slate-900 px-1.5 py-0.5 font-mono text-xs font-bold text-cyan-300 border border-cyan-500/80 outline-none"
            />
            <span className="text-[10px] text-slate-400">{entity?.type === 'wall' ? 'mm' : 'mm'}</span>
          </div>

          <button
            onClick={handleApplyLength}
            className="flex items-center rounded bg-emerald-600 p-1 text-white hover:bg-emerald-500"
            title="Apply Dimension"
          >
            <Check className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setIsEditing(false)}
            className="flex items-center rounded bg-slate-800 p-1 text-slate-400 hover:bg-slate-700 hover:text-slate-200"
            title="Cancel"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
