'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useCADStore } from '@/store/useCADStore';
import {
  CADPoint,
  CADEntity,
  SnapPoint,
  BoundingBox,
  LineEntity,
  RectEntity,
  CircleEntity,
  ArcEntity,
  WallEntity,
  DoorEntity,
  WindowEntity,
  RoomEntity,
  FurnitureEntity,
  DimensionEntity,
  TextEntity,
  PolylineEntity,
  PolygonEntity,
} from '@/types/cad';
import {
  worldToScreen,
  screenToWorld,
  distance,
  angleBetween,
  getEntitiesBoundingBox,
  isPointInsideOrNearEntity,
  formatUnit,
  DEG2RAD,
} from '@/lib/geometry/math2d';
import { findSnapPoint, applyOrthoAndPolar } from '@/lib/geometry/snapping';
import { getWallPolygon, calculateDoorGeometry, calculateWindowGeometry, calculateRoomMetrics } from '@/lib/geometry/architectural';
import { OnCanvasLineEditor } from './OnCanvasLineEditor';

function genId(prefix: string = 'ent'): string {
  return `${prefix}_${Math.random().toString(36).substring(2, 9)}`;
}

export const CADCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const {
    project,
    viewport,
    activeTool,
    drawingPoints,
    previewPoint,
    activeSnapPoint,
    selectedIds,
    selectionBox,
    modifyAction,
    modifyBasePoint,
    furnitureToPlace,
    setViewport,
    setActiveTool,
    setDrawingPoints,
    addDrawingPoint,
    setPreviewPoint,
    setActiveSnapPoint,
    guideAngle,
    setGuideAngle,
    selectEntity,
    setSelectedIds,
    deselectAll,
    addEntity,
    updateEntity,
    setSelectionBox,
    applyModifyOperation,
    moveSelectedEntities,
    pushHistory,
    addLog,
  } = useCADStore();

  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState<CADPoint>({ x: 0, y: 0 });
  const [cursorWorld, setCursorWorld] = useState<CADPoint>({ x: 0, y: 0 });
  const [cursorScreen, setCursorScreen] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Transform handle interaction state
  const [activeGizmoHandle, setActiveGizmoHandle] = useState<string | null>(null);
  const [dragStartPoint, setDragStartPoint] = useState<CADPoint | null>(null);
  const [isDraggingEntities, setIsDraggingEntities] = useState(false);
  const [hasMovedEntities, setHasMovedEntities] = useState(false);

  // Touch gesture state tracking (Pinch to zoom & two-finger pan)
  const touchStateRef = useRef<{
    initialDist: number;
    initialZoom: number;
    initialMid: { x: number; y: number };
    initialPan: { x: number; y: number };
    lastTouchCount: number;
  }>({
    initialDist: 0,
    initialZoom: 1,
    initialMid: { x: 0, y: 0 },
    initialPan: { x: 0, y: 0 },
    lastTouchCount: 0,
  });

  // Direct dimension commit handler from HUD / dynamic input
  const handleCommitMeasurement = (dist: number, angleDeg?: number) => {
    if (drawingPoints.length === 0) return;
    const start = drawingPoints[drawingPoints.length - 1];
    const ang = angleDeg !== undefined ? angleDeg : (guideAngle !== null ? guideAngle : 0);
    const rad = ang * DEG2RAD;
    const targetWorld: CADPoint = {
      x: start.x + dist * Math.cos(rad),
      y: start.y + dist * Math.sin(rad),
    };

    if (activeTool === 'line' || activeTool === 'wall') {
      const newEntity: CADEntity =
        activeTool === 'wall'
          ? {
              id: genId('wall'),
              type: 'wall',
              layerId: project.activeLayerId || 'layer_walls',
              start,
              end: targetWorld,
              thickness: 200,
              height: 3000,
              wallType: 'exterior',
              material: 'brick',
            }
          : {
              id: genId('line'),
              type: 'line',
              layerId: project.activeLayerId || 'layer_walls',
              start,
              end: targetWorld,
            };

      addEntity(newEntity);

      if (project.settings.autoDimension) {
        const dimEnt: DimensionEntity = {
          id: genId('dim'),
          type: 'dimension',
          layerId: 'layer_dimensions',
          dimType: 'aligned',
          start,
          end: targetWorld,
          offset: -300,
          customText: formatUnit(dist, project.settings.units, 0),
        };
        addEntity(dimEnt);
      }

      setDrawingPoints([]);
      setPreviewPoint(null);
      addLog(`Created ${newEntity.type} (${formatUnit(dist, project.settings.units, 0)} at ${ang.toFixed(1)}°)`, 'success');
      return;
    }

    if (activeTool === 'rectangle') {
      const w = dist;
      const h = dist * 0.7;
      const newRect: RectEntity = {
        id: genId('rect'),
        type: 'rectangle',
        layerId: project.activeLayerId || 'layer_walls',
        x: start.x,
        y: start.y,
        width: w,
        height: h,
      };
      addEntity(newRect);
      if (project.settings.autoDimension) {
        addEntity({
          id: genId('dim'),
          type: 'dimension',
          layerId: 'layer_dimensions',
          dimType: 'linear-h',
          start: { x: start.x, y: start.y - 250 },
          end: { x: start.x + w, y: start.y - 250 },
          offset: -250,
          customText: formatUnit(w, project.settings.units, 0),
        });
      }
      setDrawingPoints([]);
      setPreviewPoint(null);
      addLog(`Created rectangle (${formatUnit(w, project.settings.units, 0)})`, 'success');
      return;
    }

    if (activeTool === 'circle') {
      const newCircle: CircleEntity = {
        id: genId('circ'),
        type: 'circle',
        layerId: project.activeLayerId || 'layer_walls',
        cx: start.x,
        cy: start.y,
        radius: dist,
      };
      addEntity(newCircle);
      setDrawingPoints([]);
      setPreviewPoint(null);
      addLog(`Created circle (Radius: ${formatUnit(dist, project.settings.units, 0)})`, 'success');
      return;
    }
  };

  const [canvasSize, setCanvasSize] = useState<{ width: number; height: number }>({ width: 1200, height: 800 });

  // Resize canvas to parent container
  useEffect(() => {
    const handleResize = () => {
      if (!canvasRef.current || !containerRef.current) return;
      const dpr = window.devicePixelRatio || 1;
      const width = containerRef.current.clientWidth;
      const height = containerRef.current.clientHeight;

      setCanvasSize({ width, height });
      canvasRef.current.width = width * dpr;
      canvasRef.current.height = height * dpr;
      canvasRef.current.style.width = `${width}px`;
      canvasRef.current.style.height = `${height}px`;
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Main Canvas Render Loop
  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.width / dpr;
    const height = canvas.height / dpr;

    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Canvas Background
    const isDark = project.settings.theme === 'dark';
    ctx.fillStyle = project.settings.backgroundColor || (isDark ? '#121316' : '#f8fafc');
    ctx.fillRect(0, 0, width, height);

    // 2. Infinite Grid
    if (project.gridSettings.visible) {
      const baseGridSize = project.gridSettings.size;
      const stepScreen = baseGridSize * viewport.zoom;

      // Dynamic sub-stepping to prevent grid crowding or disappearing
      let effectiveStep = baseGridSize;
      if (stepScreen < 15) {
        effectiveStep = baseGridSize * 5;
      } else if (stepScreen < 35) {
        effectiveStep = baseGridSize * 2;
      } else if (stepScreen > 200) {
        effectiveStep = baseGridSize / 2;
      }

      const screenStep = effectiveStep * viewport.zoom;
      const startWorldX = viewport.panX - width / 2 / viewport.zoom;
      const startWorldY = viewport.panY - height / 2 / viewport.zoom;
      const endWorldX = viewport.panX + width / 2 / viewport.zoom;
      const endWorldY = viewport.panY + height / 2 / viewport.zoom;

      const firstGridX = Math.floor(startWorldX / effectiveStep) * effectiveStep;
      const firstGridY = Math.floor(startWorldY / effectiveStep) * effectiveStep;

      ctx.lineWidth = 0.5;

      // Minor grid lines
      ctx.strokeStyle = isDark ? '#1e2229' : '#e2e8f0';
      ctx.beginPath();
      for (let x = firstGridX; x <= endWorldX; x += effectiveStep) {
        const sx = width / 2 + (x - viewport.panX) * viewport.zoom;
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, height);
      }
      for (let y = firstGridY; y <= endWorldY; y += effectiveStep) {
        const sy = height / 2 + (y - viewport.panY) * viewport.zoom;
        ctx.moveTo(0, sy);
        ctx.lineTo(width, sy);
      }
      ctx.stroke();

      // Major grid lines (every majorStep)
      const majorStepWorld = effectiveStep * (project.gridSettings.majorStep || 5);
      const firstMajorX = Math.floor(startWorldX / majorStepWorld) * majorStepWorld;
      const firstMajorY = Math.floor(startWorldY / majorStepWorld) * majorStepWorld;

      ctx.lineWidth = 1;
      ctx.strokeStyle = isDark ? '#2a303c' : '#cbd5e1';
      ctx.beginPath();
      for (let x = firstMajorX; x <= endWorldX; x += majorStepWorld) {
        const sx = width / 2 + (x - viewport.panX) * viewport.zoom;
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, height);
      }
      for (let y = firstMajorY; y <= endWorldY; y += majorStepWorld) {
        const sy = height / 2 + (y - viewport.panY) * viewport.zoom;
        ctx.moveTo(0, sy);
        ctx.lineTo(width, sy);
      }
      ctx.stroke();

      // World Axes (X=0 Red, Y=0 Green)
      const axisX = width / 2 + (0 - viewport.panX) * viewport.zoom;
      const axisY = height / 2 + (0 - viewport.panY) * viewport.zoom;

      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#ef4444'; // X Axis Red
      ctx.beginPath();
      ctx.moveTo(0, axisY);
      ctx.lineTo(width, axisY);
      ctx.stroke();

      ctx.strokeStyle = '#22c55e'; // Y Axis Green
      ctx.beginPath();
      ctx.moveTo(axisX, 0);
      ctx.lineTo(axisX, height);
      ctx.stroke();

      // Origin Marker
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(axisX, axisY, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Helper functions for drawing
    const toScreen = (p: CADPoint): CADPoint => worldToScreen(p, viewport, width, height);

    const layerMap = new Map(project.layers.map((l) => [l.id, l]));

    // 3. Render CAD Entities
    for (const entity of project.entities) {
      const layer = layerMap.get(entity.layerId);
      if (layer && !layer.visible) continue;

      const isSelected = selectedIds.includes(entity.id);
      const strokeColor = isSelected
        ? project.settings.selectionColor || '#00e5ff'
        : entity.stroke || layer?.color || (isDark ? '#e2e8f0' : '#1e293b');

      const strokeWidth = (entity.strokeWidth || layer?.lineWidth || 1.5) * (isSelected ? 1.5 : 1);
      const opacity = entity.opacity ?? layer?.opacity ?? 1;

      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = strokeWidth;

      // Line style
      const ltype = entity.lineType || layer?.lineType || 'solid';
      if (ltype === 'dashed') ctx.setLineDash([8, 6]);
      else if (ltype === 'dotted') ctx.setLineDash([3, 4]);
      else if (ltype === 'dashdot') ctx.setLineDash([10, 4, 2, 4]);
      else ctx.setLineDash([]);

      switch (entity.type) {
        case 'line': {
          const s = toScreen(entity.start);
          const e = toScreen(entity.end);
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(e.x, e.y);
          ctx.stroke();

          if (isSelected) {
            drawSelectionGrip(ctx, s);
            drawSelectionGrip(ctx, e);

            // Floating dimension badge on selected line
            const midX = (s.x + e.x) / 2;
            const midY = (s.y + e.y) / 2;
            const lDist = distance(entity.start, entity.end);
            const badgeTxt = `L: ${formatUnit(lDist, project.settings.units, 0)} • W: ${entity.strokeWidth ?? 1.5}px`;
            ctx.save();
            ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)';
            ctx.font = 'bold 11px monospace';
            const tw = ctx.measureText(badgeTxt).width;
            ctx.fillRect(midX - tw / 2 - 6, midY - 20, tw + 12, 18);
            ctx.strokeStyle = '#00e5ff';
            ctx.lineWidth = 1;
            ctx.setLineDash([]);
            ctx.strokeRect(midX - tw / 2 - 6, midY - 20, tw + 12, 18);
            ctx.fillStyle = '#00e5ff';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(badgeTxt, midX, midY - 11);
            ctx.restore();
          }
          break;
        }

        case 'wall': {
          const poly = getWallPolygon(entity);
          const p1 = toScreen(poly.p1);
          const p2 = toScreen(poly.p2);
          const p3 = toScreen(poly.p3);
          const p4 = toScreen(poly.p4);

          ctx.fillStyle = isSelected
            ? 'rgba(0, 229, 255, 0.25)'
            : isDark
            ? '#334155'
            : '#e2e8f0';

          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.lineTo(p3.x, p3.y);
          ctx.lineTo(p4.x, p4.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Wall centerline
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = isSelected ? strokeColor : isDark ? '#64748b' : '#94a3b8';
          ctx.lineWidth = 1;
          const s = toScreen(entity.start);
          const e = toScreen(entity.end);
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(e.x, e.y);
          ctx.stroke();

          if (isSelected) {
            drawSelectionGrip(ctx, s);
            drawSelectionGrip(ctx, e);

            const midX = (s.x + e.x) / 2;
            const midY = (s.y + e.y) / 2;
            const wDist = distance(entity.start, entity.end);
            const badgeTxt = `Wall: ${formatUnit(wDist, project.settings.units, 0)} • Thk: ${entity.thickness}mm`;
            ctx.save();
            ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)';
            ctx.font = 'bold 11px monospace';
            const tw = ctx.measureText(badgeTxt).width;
            ctx.fillRect(midX - tw / 2 - 6, midY - 20, tw + 12, 18);
            ctx.strokeStyle = '#00e5ff';
            ctx.lineWidth = 1;
            ctx.setLineDash([]);
            ctx.strokeRect(midX - tw / 2 - 6, midY - 20, tw + 12, 18);
            ctx.fillStyle = '#00e5ff';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(badgeTxt, midX, midY - 11);
            ctx.restore();
          }
          break;
        }

        case 'door': {
          const geom = calculateDoorGeometry(entity);
          const hinge = toScreen(geom.hingePoint);
          const leaf = toScreen(geom.leafEndPoint);
          const opStart = toScreen(geom.wallOpeningStart);
          const opEnd = toScreen(geom.wallOpeningEnd);
          const radiusScreen = entity.width * viewport.zoom;

          // Wall Opening & Door Jambs
          ctx.strokeStyle = isSelected ? '#00e5ff' : isDark ? '#94a3b8' : '#475569';
          ctx.lineWidth = Math.max(2, strokeWidth * 1.5);
          ctx.beginPath();
          ctx.moveTo(opStart.x, opStart.y);
          ctx.lineTo(opEnd.x, opEnd.y);
          ctx.stroke();

          // Door Leaf
          ctx.strokeStyle = isSelected ? strokeColor : isDark ? '#38bdf8' : '#0284c7';
          ctx.lineWidth = Math.max(2, strokeWidth * 2);
          ctx.beginPath();
          ctx.moveTo(hinge.x, hinge.y);
          ctx.lineTo(leaf.x, leaf.y);
          ctx.stroke();

          // Door Swing Arc
          ctx.strokeStyle = isSelected ? strokeColor : isDark ? 'rgba(56, 189, 248, 0.6)' : 'rgba(2, 132, 199, 0.6)';
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(
            hinge.x,
            hinge.y,
            radiusScreen,
            geom.arcStartAngle * DEG2RAD,
            geom.arcEndAngle * DEG2RAD
          );
          ctx.stroke();
          ctx.setLineDash([]);

          if (isSelected) {
            drawSelectionGrip(ctx, hinge);
            drawSelectionGrip(ctx, leaf);

            // Dimension Badge
            const badgeTxt = `Door: ${entity.width}mm • ${entity.doorType?.toUpperCase() || 'SINGLE'}`;
            ctx.save();
            ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)';
            ctx.font = 'bold 11px monospace';
            const tw = ctx.measureText(badgeTxt).width;
            ctx.fillRect(hinge.x - tw / 2 - 6, hinge.y - 24, tw + 12, 18);
            ctx.strokeStyle = '#00e5ff';
            ctx.lineWidth = 1;
            ctx.strokeRect(hinge.x - tw / 2 - 6, hinge.y - 24, tw + 12, 18);
            ctx.fillStyle = '#00e5ff';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(badgeTxt, hinge.x, hinge.y - 15);
            ctx.restore();
          }
          break;
        }

        case 'window': {
          const geom = calculateWindowGeometry(entity);
          const o1 = toScreen(geom.outerFrame1);
          const o2 = toScreen(geom.outerFrame2);
          const i1 = toScreen(geom.innerFrame1);
          const i2 = toScreen(geom.innerFrame2);
          const g1 = toScreen(geom.glassStart);
          const g2 = toScreen(geom.glassEnd);

          // Outer frame lines
          ctx.beginPath();
          ctx.moveTo(o1.x, o1.y);
          ctx.lineTo(o2.x, o2.y);
          ctx.moveTo(i1.x, i1.y);
          ctx.lineTo(i2.x, i2.y);
          ctx.stroke();

          // Glass pane (cyan/blue)
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = strokeWidth * 1.8;
          ctx.beginPath();
          ctx.moveTo(g1.x, g1.y);
          ctx.lineTo(g2.x, g2.y);
          ctx.stroke();
          break;
        }

        case 'rectangle': {
          const p = toScreen({ x: entity.x, y: entity.y });
          const w = entity.width * viewport.zoom;
          const h = entity.height * viewport.zoom;

          if (entity.fill) {
            ctx.fillStyle = entity.fill;
            ctx.fillRect(p.x, p.y, w, h);
          }
          ctx.strokeRect(p.x, p.y, w, h);
          break;
        }

        case 'circle': {
          const c = toScreen({ x: entity.cx, y: entity.cy });
          const r = entity.radius * viewport.zoom;

          ctx.beginPath();
          ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
          if (entity.fill) {
            ctx.fillStyle = entity.fill;
            ctx.fill();
          }
          ctx.stroke();
          break;
        }

        case 'arc': {
          const c = toScreen({ x: entity.cx, y: entity.cy });
          const r = entity.radius * viewport.zoom;

          ctx.beginPath();
          ctx.arc(
            c.x,
            c.y,
            r,
            entity.startAngle * DEG2RAD,
            entity.endAngle * DEG2RAD,
            entity.counterClockwise
          );
          ctx.stroke();
          break;
        }

        case 'polyline':
        case 'polygon': {
          if (entity.points.length > 0) {
            ctx.beginPath();
            const first = toScreen(entity.points[0]);
            ctx.moveTo(first.x, first.y);
            for (let i = 1; i < entity.points.length; i++) {
              const pt = toScreen(entity.points[i]);
              ctx.lineTo(pt.x, pt.y);
            }
            if (entity.type === 'polygon' || ('closed' in entity && entity.closed)) {
              ctx.closePath();
              if (entity.fill) {
                ctx.fillStyle = entity.fill;
                ctx.fill();
              }
            }
            ctx.stroke();
          }
          break;
        }

        case 'room': {
          if (entity.points.length > 2) {
            ctx.beginPath();
            const first = toScreen(entity.points[0]);
            ctx.moveTo(first.x, first.y);
            for (let i = 1; i < entity.points.length; i++) {
              const pt = toScreen(entity.points[i]);
              ctx.lineTo(pt.x, pt.y);
            }
            ctx.closePath();

            // Floor material tinted fill
            ctx.fillStyle = isSelected
              ? 'rgba(0, 229, 255, 0.15)'
              : isDark
              ? 'rgba(59, 130, 246, 0.08)'
              : 'rgba(59, 130, 246, 0.05)';
            ctx.fill();

            ctx.strokeStyle = isSelected ? strokeColor : '#3b82f6';
            ctx.setLineDash([6, 4]);
            ctx.stroke();

            // Center Label & Metrics
            const metrics = calculateRoomMetrics(entity);
            const cx = entity.points.reduce((a, b) => a + b.x, 0) / entity.points.length;
            const cy = entity.points.reduce((a, b) => a + b.y, 0) / entity.points.length;
            const centerScreen = toScreen({ x: cx, y: cy });

            ctx.setLineDash([]);
            ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
            ctx.font = `600 ${Math.max(11, 14 * viewport.zoom * 8)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(entity.name, centerScreen.x, centerScreen.y - 10);

            ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
            ctx.font = `500 ${Math.max(9, 11 * viewport.zoom * 8)}px sans-serif`;
            ctx.fillText(
              `${metrics.areaSqM.toFixed(1)} m² (${(metrics.areaSqM * 10.76).toFixed(0)} sq ft)`,
              centerScreen.x,
              centerScreen.y + 10
            );
          }
          break;
        }

        case 'furniture': {
          const p = toScreen({
            x: entity.position.x - entity.width / 2,
            y: entity.position.y - entity.depth / 2,
          });
          const fw = entity.width * viewport.zoom;
          const fd = entity.depth * viewport.zoom;
          const model = entity.modelType?.toLowerCase() || '';

          ctx.fillStyle = isSelected
            ? 'rgba(0, 229, 255, 0.2)'
            : isDark
            ? 'rgba(30, 41, 59, 0.85)'
            : 'rgba(241, 245, 249, 0.85)';
          ctx.strokeStyle = isSelected ? strokeColor : isDark ? '#64748b' : '#94a3b8';
          ctx.lineWidth = 1;

          // Main body box
          ctx.beginPath();
          ctx.roundRect(p.x, p.y, fw, fd, 4);
          ctx.fill();
          ctx.stroke();

          // Specialized 2D CAD architectural detailing
          if (model.includes('bed')) {
            // Headboard
            ctx.fillStyle = isDark ? '#334155' : '#cbd5e1';
            ctx.fillRect(p.x, p.y, fw, Math.max(3, fd * 0.12));
            // Pillows
            ctx.fillStyle = isDark ? '#475569' : '#ffffff';
            ctx.strokeStyle = isDark ? '#64748b' : '#94a3b8';
            const pilW = fw * 0.35;
            const pilH = fd * 0.2;
            ctx.strokeRect(p.x + fw * 0.1, p.y + fd * 0.16, pilW, pilH);
            ctx.strokeRect(p.x + fw * 0.55, p.y + fd * 0.16, pilW, pilH);
          } else if (model.includes('sofa') || model.includes('armchair')) {
            // Backrest & Armrests
            ctx.strokeStyle = isDark ? '#475569' : '#94a3b8';
            ctx.strokeRect(p.x, p.y, fw, Math.max(3, fd * 0.2));
            ctx.strokeRect(p.x, p.y, Math.max(3, fw * 0.15), fd);
            ctx.strokeRect(p.x + fw - Math.max(3, fw * 0.15), p.y, Math.max(3, fw * 0.15), fd);
          } else if (model.includes('toilet')) {
            // Tank
            ctx.fillStyle = isDark ? '#334155' : '#e2e8f0';
            ctx.fillRect(p.x, p.y, fw, fd * 0.3);
            // Oval Bowl
            ctx.beginPath();
            ctx.ellipse(p.x + fw / 2, p.y + fd * 0.65, fw * 0.4, fd * 0.3, 0, 0, Math.PI * 2);
            ctx.stroke();
          } else if (model.includes('bathtub') || model.includes('jacuzzi')) {
            // Inner Tub Rim & Drain
            ctx.beginPath();
            ctx.roundRect(p.x + fw * 0.08, p.y + fd * 0.08, fw * 0.84, fd * 0.84, Math.min(fw, fd) * 0.2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(p.x + fw * 0.2, p.y + fd / 2, Math.max(2, 4 * viewport.zoom * 10), 0, Math.PI * 2);
            ctx.stroke();
          } else if (model.includes('sink') || model.includes('vanity')) {
            // Basins & Water Tap
            ctx.strokeRect(p.x + fw * 0.1, p.y + fd * 0.15, fw * 0.8, fd * 0.7);
            ctx.beginPath();
            ctx.arc(p.x + fw / 2, p.y + fd * 0.2, Math.max(2, 3 * viewport.zoom * 10), 0, Math.PI * 2);
            ctx.stroke();
          } else if (model.includes('plant')) {
            // Circular pot + leaf star
            ctx.beginPath();
            ctx.arc(p.x + fw / 2, p.y + fd / 2, Math.min(fw, fd) * 0.45, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(34, 197, 94, 0.25)';
            ctx.fill();
            ctx.stroke();
            // Star petals
            for (let a = 0; a < 6; a++) {
              const rad = (a * 60 * Math.PI) / 180;
              ctx.beginPath();
              ctx.moveTo(p.x + fw / 2, p.y + fd / 2);
              ctx.lineTo(p.x + fw / 2 + Math.cos(rad) * (fw * 0.4), p.y + fd / 2 + Math.sin(rad) * (fd * 0.4));
              ctx.strokeStyle = '#22c55e';
              ctx.stroke();
            }
          } else if (model.includes('car')) {
            // Masterpiece Executive Luxury CAD Vehicle (Sedan / SUV)
            // 1. 4 Realistic Wheels with Rubber Tires & Alloy Hubs
            const tireW = fw * 0.14;
            const tireD = fd * 0.18;
            ctx.fillStyle = '#0f172a'; // Deep tire rubber
            ctx.strokeStyle = isDark ? '#475569' : '#334155';
            ctx.lineWidth = 1;
            // Front Left & Right Wheels
            ctx.fillRect(p.x + fw * 0.16, p.y - tireD * 0.35, tireW, tireD);
            ctx.strokeRect(p.x + fw * 0.16, p.y - tireD * 0.35, tireW, tireD);
            ctx.fillRect(p.x + fw * 0.16, p.y + fd - tireD * 0.65, tireW, tireD);
            ctx.strokeRect(p.x + fw * 0.16, p.y + fd - tireD * 0.65, tireW, tireD);
            // Rear Left & Right Wheels
            ctx.fillRect(p.x + fw * 0.7, p.y - tireD * 0.35, tireW, tireD);
            ctx.strokeRect(p.x + fw * 0.7, p.y - tireD * 0.35, tireW, tireD);
            ctx.fillRect(p.x + fw * 0.7, p.y + fd - tireD * 0.65, tireW, tireD);
            ctx.strokeRect(p.x + fw * 0.7, p.y + fd - tireD * 0.65, tireW, tireD);

            // 2. Sculpted Luxury Car Body Shell
            ctx.fillStyle = isDark ? 'rgba(30, 58, 138, 0.45)' : 'rgba(219, 234, 254, 0.85)';
            ctx.strokeStyle = isSelected ? strokeColor : isDark ? '#38bdf8' : '#0284c7';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(p.x, p.y, fw, fd, Math.min(fw, fd) * 0.22);
            ctx.fill();
            ctx.stroke();

            // 3. Contoured Greenhouse (Front Windshield, Panoramic Roof, Rear Window)
            const cabinX = p.x + fw * 0.24;
            const cabinY = p.y + fd * 0.12;
            const cabinW = fw * 0.52;
            const cabinH = fd * 0.76;
            ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(148, 163, 184, 0.85)';
            ctx.strokeStyle = isDark ? '#60a5fa' : '#0369a1';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(cabinX, cabinY, cabinW, cabinH, 6);
            ctx.fill();
            ctx.stroke();

            // Panoramic Sunroof glass partition
            ctx.strokeStyle = isDark ? '#38bdf8' : '#bae6fd';
            ctx.strokeRect(cabinX + cabinW * 0.25, cabinY + cabinH * 0.15, cabinW * 0.5, cabinH * 0.7);

            // 4. Interior Cockpit: Driver & Passenger Sport Seats + Steering Wheel
            ctx.fillStyle = isDark ? '#334155' : '#e2e8f0';
            const seatW = cabinW * 0.22;
            const seatH = cabinH * 0.32;
            // Driver Seat
            ctx.fillRect(cabinX + cabinW * 0.12, cabinY + cabinH * 0.12, seatW, seatH);
            // Passenger Seat
            ctx.fillRect(cabinX + cabinW * 0.12, cabinY + cabinH * 0.56, seatW, seatH);
            // Steering Wheel Arc
            ctx.beginPath();
            ctx.arc(cabinX + cabinW * 0.08, cabinY + cabinH * 0.28, Math.max(2, 4 * viewport.zoom * 6), -Math.PI / 2, Math.PI / 2);
            ctx.strokeStyle = '#f8fafc';
            ctx.stroke();

            // 5. Aerodynamic Side Wing Mirrors
            ctx.fillStyle = isDark ? '#1e293b' : '#94a3b8';
            ctx.fillRect(cabinX - 2, p.y - fd * 0.12, fw * 0.04, fd * 0.12);
            ctx.fillRect(cabinX - 2, p.y + fd, fw * 0.04, fd * 0.12);

            // Amber Turn Indicator Accents
            ctx.fillStyle = '#f59e0b';
            ctx.fillRect(cabinX + fw * 0.02, p.y - fd * 0.12, 3, fd * 0.06);
            ctx.fillRect(cabinX + fw * 0.02, p.y + fd + fd * 0.06, 3, fd * 0.06);

            // 6. Modern LED Matrix Projector Headlights
            ctx.fillStyle = '#ffffff';
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 4;
            ctx.fillRect(p.x + 2, p.y + fd * 0.14, fw * 0.05, fd * 0.16);
            ctx.fillRect(p.x + 2, p.y + fd * 0.7, fw * 0.05, fd * 0.16);
            ctx.shadowBlur = 0;

            // 7. Full-Width Rear OLED Taillight Lightbar
            ctx.fillStyle = '#ef4444';
            ctx.shadowColor = '#ef4444';
            ctx.shadowBlur = 4;
            ctx.fillRect(p.x + fw - 4, p.y + fd * 0.1, 4, fd * 0.8);
            ctx.shadowBlur = 0;
          } else if (model.includes('dining') || model.includes('table')) {
            // Executive Dining Table with Upholstered Chairs & Place Settings
            ctx.strokeStyle = isDark ? '#475569' : '#94a3b8';
            const numChairs = model.includes('6') ? 3 : model.includes('8') ? 4 : 2;
            const chairW = fw / (numChairs + 0.8);
            const chairD = Math.max(3, fd * 0.16);
            for (let c = 0; c < numChairs; c++) {
              const cx = p.x + (c + 0.4) * (fw / numChairs) - chairW / 2;
              // Top chairs with curved backrest
              ctx.beginPath();
              ctx.roundRect(cx, p.y - chairD - 3, chairW, chairD, 3);
              ctx.stroke();
              // Bottom chairs with curved backrest
              ctx.beginPath();
              ctx.roundRect(cx, p.y + fd + 3, chairW, chairD, 3);
              ctx.stroke();
            }
          }

          // Furniture Label
          ctx.fillStyle = isDark ? '#94a3b8' : '#475569';
          ctx.font = `500 ${Math.max(8, 10 * viewport.zoom * 6)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const centerScreen = toScreen(entity.position);
          ctx.fillText(entity.label || entity.modelType, centerScreen.x, centerScreen.y + (model.includes('bed') ? fd * 0.2 : 0));
          break;
        }

        case 'dimension': {
          const s = toScreen(entity.start);
          const e = toScreen(entity.end);
          const distWorld = distance(entity.start, entity.end);
          const txt = entity.customText || formatUnit(distWorld, project.settings.units, 0);

          ctx.strokeStyle = isSelected ? strokeColor : '#22c55e';
          ctx.lineWidth = 1.2;

          // Dimension Line
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(e.x, e.y);
          ctx.stroke();

          // Arrow ticks
          drawDimensionTick(ctx, s, angleBetween(entity.start, entity.end));
          drawDimensionTick(ctx, e, angleBetween(entity.start, entity.end) + 180);

          // Dimension Text Badge
          const midX = (s.x + e.x) / 2;
          const midY = (s.y + e.y) / 2;

          ctx.fillStyle = isDark ? '#121316' : '#ffffff';
          ctx.font = '600 11px monospace';
          const textWidth = ctx.measureText(txt).width;
          ctx.fillRect(midX - textWidth / 2 - 4, midY - 8, textWidth + 8, 16);

          ctx.fillStyle = '#22c55e';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(txt, midX, midY);
          break;
        }

        case 'text': {
          const p = toScreen(entity.position);
          ctx.fillStyle = strokeColor;
          const fSize = Math.max(10, (entity.fontSize || 120) * viewport.zoom);
          ctx.font = `${entity.bold ? 'bold' : ''} ${fSize}px ${entity.fontFamily || 'sans-serif'}`;
          ctx.textAlign = entity.align || 'left';
          ctx.fillText(entity.text, p.x, p.y);
          break;
        }
      }

      ctx.restore();
    }

    // 4. Live Drawing Previews & Rubber-band Lines
    if (drawingPoints.length > 0 && previewPoint) {
      ctx.save();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);

      const lastPt = drawingPoints[drawingPoints.length - 1];
      const s = toScreen(lastPt);
      const e = toScreen(previewPoint);

      switch (activeTool) {
        case 'line':
        case 'wall':
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(e.x, e.y);
          ctx.stroke();
          break;

        case 'rectangle': {
          const w = (previewPoint.x - lastPt.x) * viewport.zoom;
          const h = (previewPoint.y - lastPt.y) * viewport.zoom;
          ctx.strokeRect(s.x, s.y, w, h);
          break;
        }

        case 'circle': {
          const r = distance(lastPt, previewPoint) * viewport.zoom;
          ctx.beginPath();
          ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
          ctx.stroke();
          break;
        }

        case 'polyline':
        case 'polygon':
        case 'room': {
          ctx.beginPath();
          const firstScreen = toScreen(drawingPoints[0]);
          ctx.moveTo(firstScreen.x, firstScreen.y);
          for (let i = 1; i < drawingPoints.length; i++) {
            const pt = toScreen(drawingPoints[i]);
            ctx.lineTo(pt.x, pt.y);
          }
          ctx.lineTo(e.x, e.y);
          if (activeTool === 'room' || activeTool === 'polygon') {
            ctx.closePath();
            ctx.fillStyle = 'rgba(245, 158, 11, 0.1)';
            ctx.fill();
          }
          ctx.stroke();
          break;
        }

        case 'dimension':
        case 'measure-distance':
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(e.x, e.y);
          ctx.stroke();
          break;
      }

      // Live Measurement Label Badge Along Preview Line
      const midX = (s.x + e.x) / 2;
      const midY = (s.y + e.y) / 2;
      const liveDist = distance(lastPt, previewPoint);
      const liveTxt = formatUnit(liveDist, project.settings.units, project.settings.precision || 0);

      ctx.save();
      ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.95)';
      ctx.font = '600 11px monospace';
      const tw = ctx.measureText(liveTxt).width;
      ctx.fillRect(midX - tw / 2 - 5, midY - 16, tw + 10, 18);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1;
      ctx.setLineDash([]);
      ctx.strokeRect(midX - tw / 2 - 5, midY - 16, tw + 10, 18);
      ctx.fillStyle = '#f59e0b';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(liveTxt, midX, midY - 7);
      ctx.restore();

      // Extended Polar/Ortho Tracking Ray
      if (guideAngle !== null) {
        ctx.save();
        const rad = guideAngle * DEG2RAD;
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 1;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(s.x - 3000 * Math.cos(rad), s.y - 3000 * Math.sin(rad));
        ctx.lineTo(s.x + 3000 * Math.cos(rad), s.y + 3000 * Math.sin(rad));
        ctx.stroke();

        ctx.fillStyle = '#22c55e';
        ctx.font = '600 10px monospace';
        ctx.fillText(`Polar < ${guideAngle.toFixed(0)}°`, e.x + 15, e.y - 12);
        ctx.restore();
      }

      ctx.restore();
    }

    // 5. Furniture Placement Ghost Preview
    if (activeTool === 'furniture' && furnitureToPlace) {
      ctx.save();
      const p = toScreen({
        x: cursorWorld.x - furnitureToPlace.width / 2,
        y: cursorWorld.y - furnitureToPlace.depth / 2,
      });
      const fw = furnitureToPlace.width * viewport.zoom;
      const fd = furnitureToPlace.depth * viewport.zoom;

      ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(p.x, p.y, fw, fd);
      ctx.fillRect(p.x, p.y, fw, fd);
      ctx.restore();
    }

    // 6. Selection Box (Window vs Crossing)
    if (selectionBox) {
      ctx.save();
      const s = toScreen(selectionBox.start);
      const c = toScreen(selectionBox.current);
      const bx = Math.min(s.x, c.x);
      const by = Math.min(s.y, c.y);
      const bw = Math.abs(c.x - s.x);
      const bh = Math.abs(c.y - s.y);

      if (selectionBox.type === 'window') {
        ctx.fillStyle = 'rgba(59, 130, 246, 0.2)';
        ctx.strokeStyle = '#3b82f6';
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = 'rgba(34, 197, 94, 0.2)';
        ctx.strokeStyle = '#22c55e';
        ctx.setLineDash([6, 4]);
      }

      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeRect(bx, by, bw, bh);
      ctx.restore();
    }

    // 7. Multi-selection Transform Gizmo Bounding Box & Handles
    if (selectedIds.length > 0) {
      const selectedEntities = project.entities.filter((e) => selectedIds.includes(e.id));
      const bbox = getEntitiesBoundingBox(selectedEntities);
      if (bbox) {
        ctx.save();
        const minS = toScreen({ x: bbox.minX, y: bbox.minY });
        const maxS = toScreen({ x: bbox.maxX, y: bbox.maxY });
        const gw = maxS.x - minS.x;
        const gh = maxS.y - minS.y;

        ctx.strokeStyle = project.settings.selectionColor || '#00e5ff';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(minS.x, minS.y, gw, gh);

        // 8 Resize Handles
        const handles = [
          { id: 'nw', x: minS.x, y: minS.y },
          { id: 'n', x: minS.x + gw / 2, y: minS.y },
          { id: 'ne', x: maxS.x, y: minS.y },
          { id: 'e', x: maxS.x, y: minS.y + gh / 2 },
          { id: 'se', x: maxS.x, y: maxS.y },
          { id: 's', x: minS.x + gw / 2, y: maxS.y },
          { id: 'sw', x: minS.x, y: maxS.y },
          { id: 'w', x: minS.x, y: minS.y + gh / 2 },
        ];

        for (const h of handles) {
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#00e5ff';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([]);
          ctx.fillRect(h.x - 4, h.y - 4, 8, 8);
          ctx.strokeRect(h.x - 4, h.y - 4, 8, 8);
        }

        // Top Rotation Handle
        const rotStem = minS.y - 20;
        ctx.beginPath();
        ctx.moveTo(minS.x + gw / 2, minS.y);
        ctx.lineTo(minS.x + gw / 2, rotStem);
        ctx.stroke();

        ctx.fillStyle = '#00e5ff';
        ctx.beginPath();
        ctx.arc(minS.x + gw / 2, rotStem, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    // 8. Snapping Visual Indicators (Green Glyph Markers)
    if (activeSnapPoint) {
      ctx.save();
      const sp = toScreen(activeSnapPoint.point);
      ctx.strokeStyle = project.settings.snapIndicatorColor || '#22c55e';
      ctx.lineWidth = 2;
      ctx.setLineDash([]);

      const size = 6;
      switch (activeSnapPoint.type) {
        case 'endpoint':
          ctx.strokeRect(sp.x - size, sp.y - size, size * 2, size * 2);
          break;

        case 'midpoint':
          ctx.beginPath();
          ctx.moveTo(sp.x, sp.y - size);
          ctx.lineTo(sp.x + size, sp.y + size);
          ctx.lineTo(sp.x - size, sp.y + size);
          ctx.closePath();
          ctx.stroke();
          break;

        case 'center':
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, size + 1, 0, Math.PI * 2);
          ctx.stroke();
          break;

        case 'intersection':
          ctx.beginPath();
          ctx.moveTo(sp.x - size, sp.y - size);
          ctx.lineTo(sp.x + size, sp.y + size);
          ctx.moveTo(sp.x + size, sp.y - size);
          ctx.lineTo(sp.x - size, sp.y + size);
          ctx.stroke();
          break;

        case 'perpendicular':
          ctx.strokeRect(sp.x - size, sp.y - size, size * 1.5, size * 1.5);
          break;

        case 'grid':
        default:
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 3, 0, Math.PI * 2);
          ctx.stroke();
          break;
      }

      // Snapping Tag label
      if (activeSnapPoint.label) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.font = '500 10px monospace';
        const tw = ctx.measureText(activeSnapPoint.label).width;
        ctx.fillRect(sp.x + 10, sp.y - 12, tw + 8, 16);
        ctx.fillStyle = '#22c55e';
        ctx.fillText(activeSnapPoint.label, sp.x + 14, sp.y);
      }

      ctx.restore();
    }

    ctx.restore();
  }, [
    project,
    viewport,
    activeTool,
    drawingPoints,
    previewPoint,
    activeSnapPoint,
    selectedIds,
    selectionBox,
    furnitureToPlace,
    cursorWorld,
  ]);

  // Request Animation Frame Render Loop
  useEffect(() => {
    let animId: number;
    const loop = () => {
      render();
      animId = requestAnimationFrame(loop);
    };
    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [render]);

  // Mouse / Touch Event Handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current || !containerRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const dpr = window.devicePixelRatio || 1;
    const width = canvasRef.current.width / dpr;
    const height = canvasRef.current.height / dpr;

    // Middle click OR Space+Left Click = Pan
    if (e.button === 1 || e.buttons === 4 || (e.button === 0 && e.shiftKey && activeTool === 'select')) {
      setIsPanning(true);
      setPanStart({ x: sx, y: sy });
      return;
    }

    if (e.button !== 0) return; // Only process left click for drawing/selection

    const clickedWorld = activeSnapPoint ? activeSnapPoint.point : screenToWorld({ x: sx, y: sy }, viewport, width, height);

    // If active modify tool (Move, Copy, Rotate, Scale, Mirror, Offset)
    if (modifyAction) {
      if (!modifyBasePoint) {
        useCADStore.getState().setModifyAction(modifyAction, clickedWorld);
        addLog(`Specify target point for ${modifyAction.toUpperCase()}`, 'info');
      } else {
        applyModifyOperation(clickedWorld);
      }
      return;
    }

    // 1. Tool-Specific Drawing Logic
    if (activeTool === 'line' || activeTool === 'wall') {
      if (drawingPoints.length === 0) {
        addDrawingPoint(clickedWorld);
      } else {
        const start = drawingPoints[0];
        const newEntity: CADEntity =
          activeTool === 'wall'
            ? {
                id: genId('wall'),
                type: 'wall',
                layerId: project.activeLayerId || 'layer_walls',
                start,
                end: clickedWorld,
                thickness: 200,
                height: 3000,
                wallType: 'exterior',
                material: 'brick',
              }
            : {
                id: genId('line'),
                type: 'line',
                layerId: project.activeLayerId || 'layer_walls',
                start,
                end: clickedWorld,
              };

        addEntity(newEntity);

        if (project.settings.autoDimension) {
          const dimEnt: DimensionEntity = {
            id: genId('dim'),
            type: 'dimension',
            layerId: 'layer_dimensions',
            dimType: 'aligned',
            start,
            end: clickedWorld,
            offset: -300,
            customText: formatUnit(distance(start, clickedWorld), project.settings.units, 0),
          };
          addEntity(dimEnt);
        }

        setDrawingPoints([]);
        setPreviewPoint(null);
        addLog(`Created ${newEntity.type}`, 'success');
      }
      return;
    }

    if (activeTool === 'rectangle') {
      if (drawingPoints.length === 0) {
        addDrawingPoint(clickedWorld);
      } else {
        const p1 = drawingPoints[0];
        const minX = Math.min(p1.x, clickedWorld.x);
        const minY = Math.min(p1.y, clickedWorld.y);
        const w = Math.abs(clickedWorld.x - p1.x);
        const h = Math.abs(clickedWorld.y - p1.y);

        const newRect: RectEntity = {
          id: genId('rect'),
          type: 'rectangle',
          layerId: project.activeLayerId || 'layer_walls',
          x: minX,
          y: minY,
          width: w,
          height: h,
        };

        addEntity(newRect);

        if (project.settings.autoDimension) {
          addEntity({
            id: genId('dim'),
            type: 'dimension',
            layerId: 'layer_dimensions',
            dimType: 'linear-h',
            start: { x: minX, y: minY - 250 },
            end: { x: minX + w, y: minY - 250 },
            offset: -250,
            customText: formatUnit(w, project.settings.units, 0),
          });
        }

        setDrawingPoints([]);
        setPreviewPoint(null);
        addLog(`Created rectangle (${formatUnit(w, project.settings.units, 0)} × ${formatUnit(h, project.settings.units, 0)})`, 'success');
      }
      return;
    }

    if (activeTool === 'circle') {
      if (drawingPoints.length === 0) {
        addDrawingPoint(clickedWorld);
      } else {
        const center = drawingPoints[0];
        const r = distance(center, clickedWorld);
        const newCircle: CircleEntity = {
          id: genId('circ'),
          type: 'circle',
          layerId: project.activeLayerId || 'layer_walls',
          cx: center.x,
          cy: center.y,
          radius: r,
        };

        addEntity(newCircle);
        setDrawingPoints([]);
        setPreviewPoint(null);
        addLog(`Created circle (Radius: ${formatUnit(r, project.settings.units, 0)})`, 'success');
      }
      return;
    }

    if (activeTool === 'arc') {
      if (drawingPoints.length < 2) {
        addDrawingPoint(clickedWorld);
      } else {
        const center = drawingPoints[0];
        const p1 = drawingPoints[1];
        const r = distance(center, p1);
        const startAng = angleBetween(center, p1);
        const endAng = angleBetween(center, clickedWorld);

        const newArc: ArcEntity = {
          id: genId('arc'),
          type: 'arc',
          layerId: project.activeLayerId || 'layer_walls',
          cx: center.x,
          cy: center.y,
          radius: r,
          startAngle: startAng,
          endAngle: endAng,
        };

        addEntity(newArc);
        setDrawingPoints([]);
        setPreviewPoint(null);
        addLog(`Created arc`, 'success');
      }
      return;
    }

    if (activeTool === 'polyline' || activeTool === 'polygon' || activeTool === 'room') {
      addDrawingPoint(clickedWorld);
      addLog(`Added vertex #${drawingPoints.length + 1}. Double-click or press Enter to finish.`, 'info');
      return;
    }

    if (activeTool === 'door') {
      const newDoor: DoorEntity = {
        id: genId('door'),
        type: 'door',
        layerId: project.activeLayerId || 'layer_doors',
        position: clickedWorld,
        width: 900,
        doorType: 'single',
        swingAngle: 90,
        openDirection: 'inward',
        rotation: 0,
      };
      addEntity(newDoor);
      addLog('Placed 900mm architectural door', 'success');
      return;
    }

    if (activeTool === 'window') {
      const newWindow: WindowEntity = {
        id: genId('win'),
        type: 'window',
        layerId: project.activeLayerId || 'layer_doors',
        position: clickedWorld,
        width: 1400,
        windowType: 'double',
        height: 1400,
        elevation: 900,
        rotation: 0,
      };
      addEntity(newWindow);
      addLog('Placed 1400mm architectural window', 'success');
      return;
    }

    if (activeTool === 'furniture' && furnitureToPlace) {
      const newFur: FurnitureEntity = {
        id: genId('fur'),
        type: 'furniture',
        layerId: project.activeLayerId || 'layer_furniture',
        position: clickedWorld,
        width: furnitureToPlace.width,
        depth: furnitureToPlace.depth,
        height: furnitureToPlace.height,
        category: furnitureToPlace.category,
        modelType: furnitureToPlace.modelType,
        label: furnitureToPlace.label,
        iconType: furnitureToPlace.iconType,
      };
      addEntity(newFur);
      addLog(`Placed ${furnitureToPlace.label}`, 'success');
      return;
    }

    if (activeTool === 'dimension' || activeTool === 'measure-distance') {
      if (drawingPoints.length === 0) {
        // Direct click on existing line/wall to measure/dimension
        let hitEnt: CADEntity | null = null;
        const tolWorld = 14 / viewport.zoom;
        for (let i = project.entities.length - 1; i >= 0; i--) {
          const ent = project.entities[i];
          if ((ent.type === 'line' || ent.type === 'wall') && isPointInsideOrNearEntity(clickedWorld, ent, tolWorld)) {
            hitEnt = ent;
            break;
          }
        }

        if (hitEnt && (hitEnt.type === 'line' || hitEnt.type === 'wall')) {
          const distVal = distance(hitEnt.start, hitEnt.end);
          if (activeTool === 'dimension') {
            const newDim: DimensionEntity = {
              id: genId('dim'),
              type: 'dimension',
              layerId: project.activeLayerId || 'layer_dimensions',
              dimType: 'aligned',
              start: hitEnt.start,
              end: hitEnt.end,
              offset: -300,
              customText: formatUnit(distVal, project.settings.units, 0),
            };
            addEntity(newDim);
            addLog(`Attached dimension to ${hitEnt.type} (${formatUnit(distVal, project.settings.units, 0)})`, 'success');
          } else {
            addLog(`Measured ${hitEnt.type} Length: ${formatUnit(distVal, project.settings.units, 1)} (Scale: ${project.settings.scale || '1:100'})`, 'info');
          }
          return;
        }

        addDrawingPoint(clickedWorld);
        addLog('Select second point for dimension measurement', 'info');
      } else {
        const start = drawingPoints[0];
        const distVal = distance(start, clickedWorld);

        if (activeTool === 'dimension') {
          const newDim: DimensionEntity = {
            id: genId('dim'),
            type: 'dimension',
            layerId: project.activeLayerId || 'layer_dimensions',
            dimType: 'aligned',
            start,
            end: clickedWorld,
            offset: -300,
            customText: formatUnit(distVal, project.settings.units, 0),
          };
          addEntity(newDim);
          addLog(`Created dimension (${formatUnit(distVal, project.settings.units, 0)})`, 'success');
        } else {
          addLog(`Measured Distance: ${formatUnit(distVal, project.settings.units, 1)} (Scale: ${project.settings.scale || '1:100'})`, 'info');
        }

        setDrawingPoints([]);
        setPreviewPoint(null);
      }
      return;
    }

    // 2. Select Tool: Check Click on Entity OR start Selection Box
    if (activeTool === 'select') {
      let hitEntity: CADEntity | null = null;
      const tolWorld = 12 / viewport.zoom;

      // Scan top to bottom
      for (let i = project.entities.length - 1; i >= 0; i--) {
        const ent = project.entities[i];
        if (isPointInsideOrNearEntity(clickedWorld, ent, tolWorld)) {
          hitEntity = ent;
          break;
        }
      }

      if (hitEntity) {
        selectEntity(hitEntity.id, e.shiftKey);
        setIsDraggingEntities(true);
        setDragStartPoint(clickedWorld);
      } else {
        if (!e.shiftKey) deselectAll();
        // Start Box Selection
        setSelectionBox({
          start: clickedWorld,
          current: clickedWorld,
          type: 'window',
        });
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current || !containerRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const dpr = window.devicePixelRatio || 1;
    const width = canvasRef.current.width / dpr;
    const height = canvasRef.current.height / dpr;

    setCursorScreen({ x: sx, y: sy });

    // Handle Pan
    if (isPanning) {
      const dx = (sx - panStart.x) / viewport.zoom;
      const dy = (sy - panStart.y) / viewport.zoom;
      setViewport({
        panX: viewport.panX - dx,
        panY: viewport.panY - dy,
      });
      setPanStart({ x: sx, y: sy });
      return;
    }

    let worldPos = screenToWorld({ x: sx, y: sy }, viewport, width, height);

    // Apply Snapping Engine
    const refPt = drawingPoints.length > 0 ? drawingPoints[drawingPoints.length - 1] : null;
    const snap = findSnapPoint(
      worldPos,
      project.entities,
      project.snapSettings,
      project.gridSettings,
      viewport,
      refPt
    );

    if (snap) {
      worldPos = snap.point;
      setActiveSnapPoint(snap);
    } else {
      setActiveSnapPoint(null);
    }

    // Apply Ortho / Polar Tracking
    const { point: guidePt, guideAngle } = applyOrthoAndPolar(
      worldPos,
      refPt,
      project.snapSettings,
      project.settings.polarIncrementAngle || 45
    );
    worldPos = guidePt;
    setGuideAngle(guideAngle);

    setCursorWorld(worldPos);

    if (drawingPoints.length > 0) {
      setPreviewPoint(worldPos);
    }

    // Handle Box Selection drag
    if (selectionBox) {
      const boxType = worldPos.x >= selectionBox.start.x ? 'window' : 'crossing';
      setSelectionBox({
        start: selectionBox.start,
        current: worldPos,
        type: boxType,
      });
    }

    // Handle Entity Dragging (Live Move in 2D)
    if (isDraggingEntities && dragStartPoint && selectedIds.length > 0) {
      const dx = worldPos.x - dragStartPoint.x;
      const dy = worldPos.y - dragStartPoint.y;
      if (Math.hypot(dx, dy) > 0.5) {
        moveSelectedEntities(dx, dy);
        setDragStartPoint(worldPos);
        setHasMovedEntities(true);
      }
    }
  };

  const handleMouseUp = () => {
    if (isPanning) {
      setIsPanning(false);
    }

    if (isDraggingEntities && hasMovedEntities) {
      pushHistory(`Moved ${selectedIds.length} object(s)`);
      addLog(`Moved ${selectedIds.length} object(s)`, 'info');
      setHasMovedEntities(false);
    }

    if (selectionBox) {
      // Finalize Box Selection
      const minX = Math.min(selectionBox.start.x, selectionBox.current.x);
      const maxX = Math.max(selectionBox.start.x, selectionBox.current.x);
      const minY = Math.min(selectionBox.start.y, selectionBox.current.y);
      const maxY = Math.max(selectionBox.start.y, selectionBox.current.y);

      const isCrossing = selectionBox.type === 'crossing';
      const newlySelected: string[] = [];

      for (const ent of project.entities) {
        if (ent.locked) continue;
        const b = getEntitiesBoundingBox([ent]);
        if (!b) continue;

        if (isCrossing) {
          // Crossing: Intersects box
          const overlaps = !(b.maxX < minX || b.minX > maxX || b.maxY < minY || b.minY > maxY);
          if (overlaps) newlySelected.push(ent.id);
        } else {
          // Window: Fully enclosed inside box
          const enclosed = b.minX >= minX && b.maxX <= maxX && b.minY >= minY && b.maxY <= maxY;
          if (enclosed) newlySelected.push(ent.id);
        }
      }

      setSelectedIds(newlySelected);
      setSelectionBox(null);
    }

    setIsDraggingEntities(false);
    setDragStartPoint(null);
  };

  // Double click finishes polylines / polygons / rooms
  const handleDoubleClick = () => {
    if (drawingPoints.length > 2 && (activeTool === 'polyline' || activeTool === 'polygon' || activeTool === 'room')) {
      const isRoom = activeTool === 'room';
      const isPoly = activeTool === 'polygon';

      const entity: CADEntity = isRoom
        ? {
            id: genId('room'),
            type: 'room',
            layerId: project.activeLayerId || 'layer_rooms',
            points: [...drawingPoints],
            name: `Room ${project.entities.filter((e) => e.type === 'room').length + 1}`,
            floorMaterial: 'hardwood',
            ceilingHeight: 3000,
          }
        : isPoly
        ? {
            id: genId('poly'),
            type: 'polygon',
            layerId: project.activeLayerId || 'layer_walls',
            points: [...drawingPoints],
            sides: drawingPoints.length,
          }
        : {
            id: genId('pline'),
            type: 'polyline',
            layerId: project.activeLayerId || 'layer_walls',
            points: [...drawingPoints],
            closed: false,
          };

      addEntity(entity);
      setDrawingPoints([]);
      setPreviewPoint(null);
      addLog(`Created ${entity.type} with ${drawingPoints.length} vertices`, 'success');
    }
  };

  // Wheel Zoom Centered at Cursor
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (!canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const dpr = window.devicePixelRatio || 1;
    const width = canvasRef.current.width / dpr;
    const height = canvasRef.current.height / dpr;

    const zoomFactor = e.deltaY < 0 ? 1.15 : 0.85;
    const newZoom = Math.max(0.005, Math.min(25, viewport.zoom * zoomFactor));

    // Keep cursor world point pinned during zoom
    const worldBefore = screenToWorld({ x: sx, y: sy }, viewport, width, height);

    setViewport({
      zoom: newZoom,
      panX: worldBefore.x - (sx - width / 2) / newZoom,
      panY: worldBefore.y - (sy - height / 2) / newZoom,
    });
  };

  // Touch Event Handlers (Mobile Pinch-to-Zoom, Two-finger Pan & Single-touch Draw)
  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 2) {
      // Multi-touch Pinch / Pan
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
      const mid = {
        x: (t1.clientX + t2.clientX) / 2,
        y: (t1.clientY + t2.clientY) / 2,
      };
      touchStateRef.current = {
        initialDist: dist,
        initialZoom: viewport.zoom,
        initialMid: mid,
        initialPan: { x: viewport.panX, y: viewport.panY },
        lastTouchCount: 2,
      };
    } else if (e.touches.length === 1) {
      // Single touch: Emulate Mouse Down
      const t = e.touches[0];
      const syntheticMouseEvent = {
        clientX: t.clientX,
        clientY: t.clientY,
        button: 0,
        shiftKey: false,
        ctrlKey: false,
        altKey: false,
        preventDefault: () => {},
        stopPropagation: () => {},
      } as any;
      handleMouseDown(syntheticMouseEvent);
      touchStateRef.current.lastTouchCount = 1;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 2) {
      // Pinch to Zoom + Pan
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
      const mid = {
        x: (t1.clientX + t2.clientX) / 2,
        y: (t1.clientY + t2.clientY) / 2,
      };
      const { initialDist, initialZoom, initialMid, initialPan } = touchStateRef.current;
      if (initialDist > 0) {
        const scale = dist / initialDist;
        const newZoom = Math.max(0.005, Math.min(25, initialZoom * scale));
        const dx = (mid.x - initialMid.x) / newZoom;
        const dy = (mid.y - initialMid.y) / newZoom;
        setViewport({
          zoom: newZoom,
          panX: initialPan.x - dx,
          panY: initialPan.y - dy,
        });
      }
    } else if (e.touches.length === 1 && touchStateRef.current.lastTouchCount === 1) {
      // Single touch move: Emulate Mouse Move
      const t = e.touches[0];
      const syntheticMouseEvent = {
        clientX: t.clientX,
        clientY: t.clientY,
        preventDefault: () => {},
        stopPropagation: () => {},
      } as any;
      handleMouseMove(syntheticMouseEvent);
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 0) {
      handleMouseUp();
      touchStateRef.current.lastTouchCount = 0;
      touchStateRef.current.initialDist = 0;
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative flex-1 w-full h-full overflow-hidden select-none bg-slate-950 cursor-crosshair touch-none"
    >
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onDoubleClick={handleDoubleClick}
        onWheel={handleWheel}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        onContextMenu={(e) => e.preventDefault()}
        className="block w-full h-full touch-none"
      />

      {/* On-Canvas Direct Inline Line & Dimension Editor */}
      <OnCanvasLineEditor
        canvasWidth={canvasSize.width}
        canvasHeight={canvasSize.height}
      />
    </div>
  );
};

function drawSelectionGrip(ctx: CanvasRenderingContext2D, p: CADPoint) {
  ctx.fillStyle = '#00e5ff';
  ctx.fillRect(p.x - 3.5, p.y - 3.5, 7, 7);
}

function drawDimensionTick(ctx: CanvasRenderingContext2D, p: CADPoint, angleDeg: number) {
  const rad = (angleDeg + 45) * DEG2RAD;
  const len = 6;
  ctx.beginPath();
  ctx.moveTo(p.x - len * Math.cos(rad), p.y - len * Math.sin(rad));
  ctx.lineTo(p.x + len * Math.cos(rad), p.y + len * Math.sin(rad));
  ctx.stroke();
}
