import {
  CADPoint,
  CADEntity,
  SnapPoint,
  SnapSettings,
  GridSettings,
  ViewportState,
} from '@/types/cad';
import {
  distance,
  projectPointOntoLine,
  lineIntersection,
  DEG2RAD,
} from './math2d';

export function findSnapPoint(
  cursorWorld: CADPoint,
  entities: CADEntity[],
  snapSettings: SnapSettings,
  gridSettings: GridSettings,
  viewport: ViewportState,
  referencePoint: CADPoint | null = null
): SnapPoint | null {
  if (!snapSettings.enabled) return null;

  const worldTolerance = snapSettings.snapTolerance / viewport.zoom;
  const candidates: SnapPoint[] = [];

  // 1. Grid Snap
  if (snapSettings.snapToGrid && gridSettings.visible) {
    const gx = Math.round(cursorWorld.x / gridSettings.size) * gridSettings.size;
    const gy = Math.round(cursorWorld.y / gridSettings.size) * gridSettings.size;
    const gridPt: CADPoint = { x: gx, y: gy };
    const d = distance(cursorWorld, gridPt);
    if (d <= worldTolerance) {
      candidates.push({
        point: gridPt,
        type: 'grid',
        distance: d,
        label: `Grid (${gx.toFixed(0)}, ${gy.toFixed(0)})`,
      });
    }
  }

  // 2. Scan Entity Snaps
  for (const entity of entities) {
    if (entity.locked) continue;

    // Endpoints & Midpoints
    if (entity.type === 'line' || entity.type === 'wall') {
      if (snapSettings.snapToEndpoint) {
        const d1 = distance(cursorWorld, entity.start);
        if (d1 <= worldTolerance) {
          candidates.push({
            point: entity.start,
            type: 'endpoint',
            sourceEntityId: entity.id,
            distance: d1,
            label: 'Endpoint',
          });
        }
        const d2 = distance(cursorWorld, entity.end);
        if (d2 <= worldTolerance) {
          candidates.push({
            point: entity.end,
            type: 'endpoint',
            sourceEntityId: entity.id,
            distance: d2,
            label: 'Endpoint',
          });
        }
      }

      if (snapSettings.snapToMidpoint) {
        const mid: CADPoint = {
          x: (entity.start.x + entity.end.x) / 2,
          y: (entity.start.y + entity.end.y) / 2,
        };
        const dm = distance(cursorWorld, mid);
        if (dm <= worldTolerance) {
          candidates.push({
            point: mid,
            type: 'midpoint',
            sourceEntityId: entity.id,
            distance: dm,
            label: 'Midpoint',
          });
        }
      }

      // Perpendicular to line if reference point exists
      if (snapSettings.snapToPerpendicular && referencePoint) {
        const proj = projectPointOntoLine(referencePoint, entity.start, entity.end);
        const dp = distance(cursorWorld, proj);
        if (dp <= worldTolerance) {
          candidates.push({
            point: proj,
            type: 'perpendicular',
            sourceEntityId: entity.id,
            distance: dp,
            label: 'Perpendicular',
          });
        }
      }
    }

    if (entity.type === 'rectangle') {
      const p1 = { x: entity.x, y: entity.y };
      const p2 = { x: entity.x + entity.width, y: entity.y };
      const p3 = { x: entity.x + entity.width, y: entity.y + entity.height };
      const p4 = { x: entity.x, y: entity.y + entity.height };
      const corners = [p1, p2, p3, p4];

      if (snapSettings.snapToEndpoint) {
        for (const c of corners) {
          const d = distance(cursorWorld, c);
          if (d <= worldTolerance) {
            candidates.push({ point: c, type: 'endpoint', distance: d, label: 'Corner' });
          }
        }
      }

      if (snapSettings.snapToMidpoint) {
        const mids = [
          { x: (p1.x + p2.x) / 2, y: p1.y },
          { x: p2.x, y: (p2.y + p3.y) / 2 },
          { x: (p3.x + p4.x) / 2, y: p3.y },
          { x: p1.x, y: (p1.y + p4.y) / 2 },
        ];
        for (const m of mids) {
          const d = distance(cursorWorld, m);
          if (d <= worldTolerance) {
            candidates.push({ point: m, type: 'midpoint', distance: d, label: 'Midpoint' });
          }
        }
      }

      if (snapSettings.snapToCenter) {
        const center = { x: entity.x + entity.width / 2, y: entity.y + entity.height / 2 };
        const d = distance(cursorWorld, center);
        if (d <= worldTolerance) {
          candidates.push({ point: center, type: 'center', distance: d, label: 'Center' });
        }
      }
    }

    if (entity.type === 'circle' || entity.type === 'arc') {
      const center = { x: entity.cx, y: entity.cy };
      if (snapSettings.snapToCenter) {
        const dc = distance(cursorWorld, center);
        if (dc <= worldTolerance) {
          candidates.push({ point: center, type: 'center', distance: dc, label: 'Center' });
        }
      }

      if (snapSettings.snapToQuadrant) {
        const quads = [
          { x: entity.cx + entity.radius, y: entity.cy },
          { x: entity.cx - entity.radius, y: entity.cy },
          { x: entity.cx, y: entity.cy + entity.radius },
          { x: entity.cx, y: entity.cy - entity.radius },
        ];
        for (const q of quads) {
          const dq = distance(cursorWorld, q);
          if (dq <= worldTolerance) {
            candidates.push({ point: q, type: 'quadrant', distance: dq, label: 'Quadrant' });
          }
        }
      }
    }

    if (entity.type === 'polyline' || entity.type === 'polygon' || entity.type === 'room') {
      const pts = entity.points;
      for (let i = 0; i < pts.length; i++) {
        if (snapSettings.snapToEndpoint) {
          const d = distance(cursorWorld, pts[i]);
          if (d <= worldTolerance) {
            candidates.push({ point: pts[i], type: 'endpoint', distance: d, label: 'Vertex' });
          }
        }

        const next = pts[(i + 1) % pts.length];
        if (snapSettings.snapToMidpoint && (entity.type !== 'polyline' || i < pts.length - 1)) {
          const mid = { x: (pts[i].x + next.x) / 2, y: (pts[i].y + next.y) / 2 };
          const dm = distance(cursorWorld, mid);
          if (dm <= worldTolerance) {
            candidates.push({ point: mid, type: 'midpoint', distance: dm, label: 'Midpoint' });
          }
        }
      }
    }
  }

  // 3. Intersections between line segments
  if (snapSettings.snapToIntersection && entities.length > 1) {
    const lineSegments: { p1: CADPoint; p2: CADPoint }[] = [];
    for (const ent of entities) {
      if (ent.type === 'line' || ent.type === 'wall') {
        lineSegments.push({ p1: ent.start, p2: ent.end });
      }
    }

    for (let i = 0; i < lineSegments.length; i++) {
      for (let j = i + 1; j < lineSegments.length; j++) {
        const inter = lineIntersection(
          lineSegments[i].p1,
          lineSegments[i].p2,
          lineSegments[j].p1,
          lineSegments[j].p2
        );
        if (inter) {
          const d = distance(cursorWorld, inter);
          if (d <= worldTolerance) {
            candidates.push({
              point: inter,
              type: 'intersection',
              distance: d,
              label: 'Intersection',
            });
          }
        }
      }
    }
  }

  // 4. Return closest snap point (prioritize object snaps over grid)
  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    // Prioritize non-grid snaps
    if (a.type !== 'grid' && b.type === 'grid') return -1;
    if (a.type === 'grid' && b.type !== 'grid') return 1;
    return (a.distance ?? 0) - (b.distance ?? 0);
  });

  return candidates[0];
}

export function applyOrthoAndPolar(
  cursorWorld: CADPoint,
  referencePoint: CADPoint | null,
  snapSettings: SnapSettings,
  polarIncrement: number = 45
): { point: CADPoint; guideAngle: number | null } {
  if (!referencePoint) return { point: cursorWorld, guideAngle: null };

  const dx = cursorWorld.x - referencePoint.x;
  const dy = cursorWorld.y - referencePoint.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1e-4) return { point: cursorWorld, guideAngle: null };

  const rawAngle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const normalizedAngle = (rawAngle + 360) % 360;

  // Ortho Mode: Snap strictly to 0, 90, 180, 270 degrees
  if (snapSettings.orthoMode) {
    if (Math.abs(dx) >= Math.abs(dy)) {
      return {
        point: { x: cursorWorld.x, y: referencePoint.y },
        guideAngle: dx >= 0 ? 0 : 180,
      };
    } else {
      return {
        point: { x: referencePoint.x, y: cursorWorld.y },
        guideAngle: dy >= 0 ? 90 : 270,
      };
    }
  }

  // Polar Tracking: Snap within +/- 4 degrees to increments of polarIncrement
  if (snapSettings.polarTracking) {
    const inc = Math.max(5, Math.min(90, polarIncrement || 45));
    const count = Math.round(360 / inc);
    const snapAngles: number[] = [];
    for (let i = 0; i <= count; i++) {
      snapAngles.push(i * inc);
    }
    const threshold = 3.5; // degrees

    for (const sa of snapAngles) {
      if (Math.abs(normalizedAngle - sa) <= threshold || Math.abs(normalizedAngle - (sa - 360)) <= threshold) {
        const rad = sa * DEG2RAD;
        return {
          point: {
            x: referencePoint.x + dist * Math.cos(rad),
            y: referencePoint.y + dist * Math.sin(rad),
          },
          guideAngle: sa % 360,
        };
      }
    }
  }

  return { point: cursorWorld, guideAngle: null };
}
