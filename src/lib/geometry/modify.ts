import {
  CADEntity,
  CADPoint,
  LineEntity,
  PolylineEntity,
  RectEntity,
  CircleEntity,
  ArcEntity,
  WallEntity,
} from '@/types/cad';
import {
  rotatePoint,
  scalePoint,
  mirrorPoint,
  distance,
  angleBetween,
  DEG2RAD,
} from './math2d';

function generateId(): string {
  return 'ent_' + Math.random().toString(36).substring(2, 9);
}

export function moveEntity(entity: CADEntity, dx: number, dy: number): CADEntity {
  const e = JSON.parse(JSON.stringify(entity)) as CADEntity;

  switch (e.type) {
    case 'line':
    case 'wall':
      e.start = { x: e.start.x + dx, y: e.start.y + dy };
      e.end = { x: e.end.x + dx, y: e.end.y + dy };
      break;

    case 'rectangle':
      e.x += dx;
      e.y += dy;
      break;

    case 'circle':
    case 'arc':
    case 'ellipse':
      e.cx += dx;
      e.cy += dy;
      break;

    case 'polyline':
    case 'polygon':
    case 'spline':
    case 'room':
      e.points = e.points.map((p) => ({ x: p.x + dx, y: p.y + dy }));
      break;

    case 'point':
    case 'text':
    case 'door':
    case 'window':
    case 'furniture':
    case 'block':
      e.position = { x: e.position.x + dx, y: e.position.y + dy };
      break;

    case 'dimension':
      e.start = { x: e.start.x + dx, y: e.start.y + dy };
      e.end = { x: e.end.x + dx, y: e.end.y + dy };
      break;

    case 'leader':
      e.points = e.points.map((p) => ({ x: p.x + dx, y: p.y + dy }));
      break;

    case 'hatch':
      e.boundaryPoints = e.boundaryPoints.map((p) => ({ x: p.x + dx, y: p.y + dy }));
      break;
  }

  return e;
}

export function copyEntities(entities: CADEntity[], dx: number, dy: number): CADEntity[] {
  return entities.map((ent) => {
    const moved = moveEntity(ent, dx, dy);
    moved.id = generateId();
    return moved;
  });
}

export function rotateEntity(entity: CADEntity, center: CADPoint, angleDeg: number): CADEntity {
  const e = JSON.parse(JSON.stringify(entity)) as CADEntity;
  e.rotation = ((e.rotation || 0) + angleDeg) % 360;

  switch (e.type) {
    case 'line':
    case 'wall':
      e.start = rotatePoint(e.start, center, angleDeg);
      e.end = rotatePoint(e.end, center, angleDeg);
      break;

    case 'rectangle': {
      const p = rotatePoint({ x: e.x, y: e.y }, center, angleDeg);
      e.x = p.x;
      e.y = p.y;
      break;
    }

    case 'circle':
    case 'ellipse': {
      const c = rotatePoint({ x: e.cx, y: e.cy }, center, angleDeg);
      e.cx = c.x;
      e.cy = c.y;
      break;
    }

    case 'arc': {
      const c = rotatePoint({ x: e.cx, y: e.cy }, center, angleDeg);
      e.cx = c.x;
      e.cy = c.y;
      e.startAngle = (e.startAngle + angleDeg) % 360;
      e.endAngle = (e.endAngle + angleDeg) % 360;
      break;
    }

    case 'polyline':
    case 'polygon':
    case 'spline':
    case 'room':
      e.points = e.points.map((p) => rotatePoint(p, center, angleDeg));
      break;

    case 'point':
    case 'text':
    case 'door':
    case 'window':
    case 'furniture':
    case 'block':
      e.position = rotatePoint(e.position, center, angleDeg);
      break;

    case 'dimension':
      e.start = rotatePoint(e.start, center, angleDeg);
      e.end = rotatePoint(e.end, center, angleDeg);
      break;

    case 'leader':
      e.points = e.points.map((p) => rotatePoint(p, center, angleDeg));
      break;

    case 'hatch':
      e.boundaryPoints = e.boundaryPoints.map((p) => rotatePoint(p, center, angleDeg));
      break;
  }

  return e;
}

export function scaleEntity(
  entity: CADEntity,
  center: CADPoint,
  factorX: number,
  factorY: number
): CADEntity {
  const e = JSON.parse(JSON.stringify(entity)) as CADEntity;

  switch (e.type) {
    case 'line':
    case 'wall':
      e.start = scalePoint(e.start, center, factorX, factorY);
      e.end = scalePoint(e.end, center, factorX, factorY);
      break;

    case 'rectangle': {
      const p = scalePoint({ x: e.x, y: e.y }, center, factorX, factorY);
      e.x = p.x;
      e.y = p.y;
      e.width *= factorX;
      e.height *= factorY;
      break;
    }

    case 'circle': {
      const c = scalePoint({ x: e.cx, y: e.cy }, center, factorX, factorY);
      e.cx = c.x;
      e.cy = c.y;
      e.radius *= (Math.abs(factorX) + Math.abs(factorY)) / 2;
      break;
    }

    case 'arc': {
      const c = scalePoint({ x: e.cx, y: e.cy }, center, factorX, factorY);
      e.cx = c.x;
      e.cy = c.y;
      e.radius *= (Math.abs(factorX) + Math.abs(factorY)) / 2;
      break;
    }

    case 'ellipse': {
      const c = scalePoint({ x: e.cx, y: e.cy }, center, factorX, factorY);
      e.cx = c.x;
      e.cy = c.y;
      e.rx *= Math.abs(factorX);
      e.ry *= Math.abs(factorY);
      break;
    }

    case 'polyline':
    case 'polygon':
    case 'spline':
    case 'room':
      e.points = e.points.map((p) => scalePoint(p, center, factorX, factorY));
      break;

    case 'point':
    case 'text':
    case 'door':
    case 'window':
    case 'furniture':
    case 'block':
      e.position = scalePoint(e.position, center, factorX, factorY);
      if ('width' in e) e.width *= Math.abs(factorX);
      if ('height' in e) e.height *= Math.abs(factorY);
      if ('depth' in e) e.depth *= Math.abs(factorY);
      break;

    case 'dimension':
      e.start = scalePoint(e.start, center, factorX, factorY);
      e.end = scalePoint(e.end, center, factorX, factorY);
      break;

    case 'leader':
      e.points = e.points.map((p) => scalePoint(p, center, factorX, factorY));
      break;

    case 'hatch':
      e.boundaryPoints = e.boundaryPoints.map((p) => scalePoint(p, center, factorX, factorY));
      break;
  }

  return e;
}

export function mirrorEntity(entity: CADEntity, axisStart: CADPoint, axisEnd: CADPoint): CADEntity {
  const e = JSON.parse(JSON.stringify(entity)) as CADEntity;

  switch (e.type) {
    case 'line':
    case 'wall':
      e.start = mirrorPoint(e.start, axisStart, axisEnd);
      e.end = mirrorPoint(e.end, axisStart, axisEnd);
      break;

    case 'rectangle': {
      const p1 = mirrorPoint({ x: e.x, y: e.y }, axisStart, axisEnd);
      const p2 = mirrorPoint({ x: e.x + e.width, y: e.y + e.height }, axisStart, axisEnd);
      e.x = Math.min(p1.x, p2.x);
      e.y = Math.min(p1.y, p2.y);
      e.width = Math.abs(p2.x - p1.x);
      e.height = Math.abs(p2.y - p1.y);
      break;
    }

    case 'circle':
    case 'ellipse': {
      const c = mirrorPoint({ x: e.cx, y: e.cy }, axisStart, axisEnd);
      e.cx = c.x;
      e.cy = c.y;
      break;
    }

    case 'arc': {
      const c = mirrorPoint({ x: e.cx, y: e.cy }, axisStart, axisEnd);
      e.cx = c.x;
      e.cy = c.y;
      e.startAngle = (360 - e.endAngle) % 360;
      e.endAngle = (360 - e.startAngle) % 360;
      break;
    }

    case 'polyline':
    case 'polygon':
    case 'spline':
    case 'room':
      e.points = e.points.map((p) => mirrorPoint(p, axisStart, axisEnd));
      break;

    case 'point':
    case 'text':
    case 'door':
    case 'window':
    case 'furniture':
    case 'block':
      e.position = mirrorPoint(e.position, axisStart, axisEnd);
      break;

    case 'dimension':
      e.start = mirrorPoint(e.start, axisStart, axisEnd);
      e.end = mirrorPoint(e.end, axisStart, axisEnd);
      break;

    case 'leader':
      e.points = e.points.map((p) => mirrorPoint(p, axisStart, axisEnd));
      break;

    case 'hatch':
      e.boundaryPoints = e.boundaryPoints.map((p) => mirrorPoint(p, axisStart, axisEnd));
      break;
  }

  return e;
}

export function offsetEntity(entity: CADEntity, offsetDistance: number): CADEntity | null {
  if (entity.type === 'line' || entity.type === 'wall') {
    const dx = entity.end.x - entity.start.x;
    const dy = entity.end.y - entity.start.y;
    const len = Math.hypot(dx, dy);
    if (len === 0) return null;

    const nx = (-dy / len) * offsetDistance;
    const ny = (dx / len) * offsetDistance;

    const e = JSON.parse(JSON.stringify(entity)) as LineEntity | WallEntity;
    e.id = generateId();
    e.start = { x: e.start.x + nx, y: e.start.y + ny };
    e.end = { x: e.end.x + nx, y: e.end.y + ny };
    return e;
  }

  if (entity.type === 'circle') {
    const e = JSON.parse(JSON.stringify(entity)) as CircleEntity;
    e.id = generateId();
    e.radius = Math.max(10, e.radius + offsetDistance);
    return e;
  }

  if (entity.type === 'rectangle') {
    const e = JSON.parse(JSON.stringify(entity)) as RectEntity;
    e.id = generateId();
    e.x -= offsetDistance;
    e.y -= offsetDistance;
    e.width += 2 * offsetDistance;
    e.height += 2 * offsetDistance;
    return e;
  }

  return null;
}

export function createRectangularArray(
  entities: CADEntity[],
  rows: number,
  cols: number,
  rowSpacing: number,
  colSpacing: number
): CADEntity[] {
  const result: CADEntity[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (r === 0 && c === 0) continue; // Skip original
      const dx = c * colSpacing;
      const dy = r * rowSpacing;
      const copies = copyEntities(entities, dx, dy);
      result.push(...copies);
    }
  }
  return result;
}

export function createPolarArray(
  entities: CADEntity[],
  center: CADPoint,
  count: number,
  totalAngle: number = 360
): CADEntity[] {
  if (count <= 1) return [];
  const result: CADEntity[] = [];
  const step = totalAngle / count;

  for (let i = 1; i < count; i++) {
    const angle = i * step;
    for (const ent of entities) {
      const rotated = rotateEntity(ent, center, angle);
      rotated.id = generateId();
      result.push(rotated);
    }
  }
  return result;
}

export function explodeEntity(entity: CADEntity): CADEntity[] {
  const result: CADEntity[] = [];

  if (entity.type === 'rectangle') {
    const p1 = { x: entity.x, y: entity.y };
    const p2 = { x: entity.x + entity.width, y: entity.y };
    const p3 = { x: entity.x + entity.width, y: entity.y + entity.height };
    const p4 = { x: entity.x, y: entity.y + entity.height };

    const lines: [CADPoint, CADPoint][] = [
      [p1, p2],
      [p2, p3],
      [p3, p4],
      [p4, p1],
    ];

    for (const [start, end] of lines) {
      result.push({
        id: generateId(),
        type: 'line',
        layerId: entity.layerId,
        start,
        end,
        stroke: entity.stroke,
        strokeWidth: entity.strokeWidth,
        lineType: entity.lineType,
      });
    }
  } else if (entity.type === 'polyline' || entity.type === 'polygon' || entity.type === 'room') {
    const pts = entity.points;
    const isClosed = entity.type !== 'polyline' || ('closed' in entity && entity.closed);
    const count = isClosed ? pts.length : pts.length - 1;

    for (let i = 0; i < count; i++) {
      const start = pts[i];
      const end = pts[(i + 1) % pts.length];
      result.push({
        id: generateId(),
        type: 'line',
        layerId: entity.layerId,
        start,
        end,
        stroke: entity.stroke,
        strokeWidth: entity.strokeWidth,
        lineType: entity.lineType,
      });
    }
  }

  return result;
}
