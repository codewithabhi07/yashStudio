import { CADPoint, CADVector, BoundingBox, CADEntity, UnitType, ViewportState } from '@/types/cad';

export const DEG2RAD = Math.PI / 180;
export const RAD2DEG = 180 / Math.PI;

export function distance(p1: CADPoint, p2: CADPoint): number {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  return Math.hypot(dx, dy);
}

export function angleBetween(p1: CADPoint, p2: CADPoint): number {
  const ang = Math.atan2(p2.y - p1.y, p2.x - p1.x) * RAD2DEG;
  return (ang + 360) % 360;
}

export function rotatePoint(p: CADPoint, center: CADPoint, angleDeg: number): CADPoint {
  const rad = angleDeg * DEG2RAD;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = p.x - center.x;
  const dy = p.y - center.y;
  return {
    x: center.x + (dx * cos - dy * sin),
    y: center.y + (dx * sin + dy * cos),
  };
}

export function scalePoint(p: CADPoint, center: CADPoint, scaleX: number, scaleY: number): CADPoint {
  return {
    x: center.x + (p.x - center.x) * scaleX,
    y: center.y + (p.y - center.y) * scaleY,
  };
}

export function mirrorPoint(p: CADPoint, axisStart: CADPoint, axisEnd: CADPoint): CADPoint {
  const dx = axisEnd.x - axisStart.x;
  const dy = axisEnd.y - axisStart.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return { ...p };

  const u = ((p.x - axisStart.x) * dx + (p.y - axisStart.y) * dy) / lenSq;
  const projX = axisStart.x + u * dx;
  const projY = axisStart.y + u * dy;

  return {
    x: 2 * projX - p.x,
    y: 2 * projY - p.y,
  };
}

export function projectPointOntoLine(p: CADPoint, l1: CADPoint, l2: CADPoint): CADPoint {
  const dx = l2.x - l1.x;
  const dy = l2.y - l1.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return { ...l1 };
  const t = Math.max(0, Math.min(1, ((p.x - l1.x) * dx + (p.y - l1.y) * dy) / lenSq));
  return {
    x: l1.x + t * dx,
    y: l1.y + t * dy,
  };
}

export function distanceToLineSegment(p: CADPoint, l1: CADPoint, l2: CADPoint): number {
  const proj = projectPointOntoLine(p, l1, l2);
  return distance(p, proj);
}

export function lineIntersection(
  p1: CADPoint,
  p2: CADPoint,
  p3: CADPoint,
  p4: CADPoint
): CADPoint | null {
  const d = (p1.x - p2.x) * (p3.y - p4.y) - (p1.y - p2.y) * (p3.x - p4.x);
  if (Math.abs(d) < 1e-9) return null;

  const t = ((p1.x - p3.x) * (p3.y - p4.y) - (p1.y - p3.y) * (p3.x - p4.x)) / d;
  const u = -((p1.x - p2.x) * (p1.y - p3.y) - (p1.y - p2.y) * (p1.x - p3.x)) / d;

  if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
    return {
      x: p1.x + t * (p2.x - p1.x),
      y: p1.y + t * (p2.y - p1.y),
    };
  }
  return null;
}

export function polygonArea(points: CADPoint[]): number {
  if (points.length < 3) return 0;
  let area = 0;
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % points.length;
    area += points[i].x * points[j].y;
    area -= points[j].x * points[i].y;
  }
  return Math.abs(area) / 2;
}

export function polygonPerimeter(points: CADPoint[]): number {
  if (points.length < 2) return 0;
  let peri = 0;
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % points.length;
    peri += distance(points[i], points[j]);
  }
  return peri;
}

export function polygonCentroid(points: CADPoint[]): CADPoint {
  if (points.length === 0) return { x: 0, y: 0 };
  let cx = 0;
  let cy = 0;
  for (const p of points) {
    cx += p.x;
    cy += p.y;
  }
  return { x: cx / points.length, y: cy / points.length };
}

export function isPointInPolygon(point: CADPoint, vs: CADPoint[]): boolean {
  const x = point.x;
  const y = point.y;
  let inside = false;
  for (let i = 0, j = vs.length - 1; i < vs.length; j = i++) {
    const xi = vs[i].x,
      yi = vs[i].y;
    const xj = vs[j].x,
      yj = vs[j].y;
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function worldToScreen(p: CADPoint, vp: ViewportState, canvasWidth: number, canvasHeight: number): CADPoint {
  return {
    x: canvasWidth / 2 + (p.x - vp.panX) * vp.zoom,
    y: canvasHeight / 2 + (p.y - vp.panY) * vp.zoom,
  };
}

export function screenToWorld(p: CADPoint, vp: ViewportState, canvasWidth: number, canvasHeight: number): CADPoint {
  return {
    x: vp.panX + (p.x - canvasWidth / 2) / vp.zoom,
    y: vp.panY + (p.y - canvasHeight / 2) / vp.zoom,
  };
}

export function parseCoordinateInput(
  input: string,
  currentPoint: CADPoint
): { point: CADPoint; isRelative: boolean } | null {
  const raw = input.trim();
  if (!raw) return null;

  let str = raw;
  const isRelative = str.startsWith('@');
  if (isRelative) {
    str = str.substring(1).trim();
  }

  // Polar coordinate format: distance<angle e.g. 5000<45
  if (str.includes('<')) {
    const parts = str.split('<');
    if (parts.length === 2) {
      const dist = parseFloat(parts[0]);
      const angle = parseFloat(parts[1]);
      if (!isNaN(dist) && !isNaN(angle)) {
        const rad = angle * DEG2RAD;
        const dx = dist * Math.cos(rad);
        const dy = dist * Math.sin(rad);
        if (isRelative) {
          return {
            point: { x: currentPoint.x + dx, y: currentPoint.y + dy },
            isRelative: true,
          };
        } else {
          return {
            point: { x: dx, y: dy },
            isRelative: false,
          };
        }
      }
    }
  }

  // Cartesian coordinate format: x,y e.g. 5000,3000 or -200,400
  if (str.includes(',')) {
    const parts = str.split(',');
    if (parts.length === 2) {
      const x = parseFloat(parts[0]);
      const y = parseFloat(parts[1]);
      if (!isNaN(x) && !isNaN(y)) {
        if (isRelative) {
          return {
            point: { x: currentPoint.x + x, y: currentPoint.y + y },
            isRelative: true,
          };
        } else {
          return {
            point: { x, y },
            isRelative: false,
          };
        }
      }
    }
  }

  // Single number interpreted as distance along ortho/current direction
  const num = parseFloat(str);
  if (!isNaN(num)) {
    return {
      point: { x: currentPoint.x + num, y: currentPoint.y },
      isRelative: true,
    };
  }

  return null;
}

export function formatUnit(valueInMm: number, unit: UnitType, precision: number = 2): string {
  let val = valueInMm;
  let suffix = 'mm';

  switch (unit) {
    case 'cm':
      val = valueInMm / 10;
      suffix = 'cm';
      break;
    case 'm':
      val = valueInMm / 1000;
      suffix = 'm';
      break;
    case 'in':
      val = valueInMm / 25.4;
      suffix = '"';
      break;
    case 'ft':
      val = valueInMm / 304.8;
      suffix = '\'';
      break;
    case 'mm':
    default:
      val = valueInMm;
      suffix = 'mm';
      break;
  }

  return `${val.toFixed(precision)} ${suffix}`;
}

export function getEntityBoundingBox(entity: CADEntity): BoundingBox {
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;

  switch (entity.type) {
    case 'line':
      minX = Math.min(entity.start.x, entity.end.x);
      minY = Math.min(entity.start.y, entity.end.y);
      maxX = Math.max(entity.start.x, entity.end.x);
      maxY = Math.max(entity.start.y, entity.end.y);
      break;

    case 'rectangle':
      minX = entity.x;
      minY = entity.y;
      maxX = entity.x + entity.width;
      maxY = entity.y + entity.height;
      break;

    case 'circle':
      minX = entity.cx - entity.radius;
      minY = entity.cy - entity.radius;
      maxX = entity.cx + entity.radius;
      maxY = entity.cy + entity.radius;
      break;

    case 'arc':
      minX = entity.cx - entity.radius;
      minY = entity.cy - entity.radius;
      maxX = entity.cx + entity.radius;
      maxY = entity.cy + entity.radius;
      break;

    case 'ellipse':
      minX = entity.cx - entity.rx;
      minY = entity.cy - entity.ry;
      maxX = entity.cx + entity.rx;
      maxY = entity.cy + entity.ry;
      break;

    case 'polyline':
    case 'polygon':
    case 'spline':
    case 'room':
      for (const pt of entity.points) {
        minX = Math.min(minX, pt.x);
        minY = Math.min(minY, pt.y);
        maxX = Math.max(maxX, pt.x);
        maxY = Math.max(maxY, pt.y);
      }
      break;

    case 'wall':
      minX = Math.min(entity.start.x, entity.end.x) - entity.thickness / 2;
      minY = Math.min(entity.start.y, entity.end.y) - entity.thickness / 2;
      maxX = Math.max(entity.start.x, entity.end.x) + entity.thickness / 2;
      maxY = Math.max(entity.start.y, entity.end.y) + entity.thickness / 2;
      break;

    case 'door':
    case 'window':
      minX = entity.position.x - entity.width / 2;
      minY = entity.position.y - entity.width / 2;
      maxX = entity.position.x + entity.width / 2;
      maxY = entity.position.y + entity.width / 2;
      break;

    case 'furniture':
      minX = entity.position.x - entity.width / 2;
      minY = entity.position.y - entity.depth / 2;
      maxX = entity.position.x + entity.width / 2;
      maxY = entity.position.y + entity.depth / 2;
      break;

    case 'point':
    case 'text':
    case 'block':
      minX = entity.position.x - 20;
      minY = entity.position.y - 20;
      maxX = entity.position.x + 20;
      maxY = entity.position.y + 20;
      break;

    case 'dimension':
      minX = Math.min(entity.start.x, entity.end.x) - Math.abs(entity.offset);
      minY = Math.min(entity.start.y, entity.end.y) - Math.abs(entity.offset);
      maxX = Math.max(entity.start.x, entity.end.x) + Math.abs(entity.offset);
      maxY = Math.max(entity.start.y, entity.end.y) + Math.abs(entity.offset);
      break;

    case 'hatch':
      for (const pt of entity.boundaryPoints) {
        minX = Math.min(minX, pt.x);
        minY = Math.min(minY, pt.y);
        maxX = Math.max(maxX, pt.x);
        maxY = Math.max(maxY, pt.y);
      }
      break;

    default:
      minX = 0;
      minY = 0;
      maxX = 0;
      maxY = 0;
      break;
  }

  if (minX === Infinity) {
    minX = 0;
    minY = 0;
    maxX = 100;
    maxY = 100;
  }

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
  };
}

export function getEntitiesBoundingBox(entities: CADEntity[]): BoundingBox | null {
  if (entities.length === 0) return null;
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;

  for (const entity of entities) {
    const b = getEntityBoundingBox(entity);
    minX = Math.min(minX, b.minX);
    minY = Math.min(minY, b.minY);
    maxX = Math.max(maxX, b.maxX);
    maxY = Math.max(maxY, b.maxY);
  }

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
  };
}

export function isPointInsideOrNearEntity(
  p: CADPoint,
  entity: CADEntity,
  toleranceWorld: number = 8
): boolean {
  switch (entity.type) {
    case 'line':
      return distanceToLineSegment(p, entity.start, entity.end) <= toleranceWorld;

    case 'wall':
      return distanceToLineSegment(p, entity.start, entity.end) <= (entity.thickness / 2 + toleranceWorld);

    case 'rectangle': {
      const inX = p.x >= entity.x - toleranceWorld && p.x <= entity.x + entity.width + toleranceWorld;
      const inY = p.y >= entity.y - toleranceWorld && p.y <= entity.y + entity.height + toleranceWorld;
      return inX && inY;
    }

    case 'circle': {
      const d = distance(p, { x: entity.cx, y: entity.cy });
      return Math.abs(d - entity.radius) <= toleranceWorld || d < entity.radius;
    }

    case 'arc': {
      const d = distance(p, { x: entity.cx, y: entity.cy });
      if (Math.abs(d - entity.radius) > toleranceWorld) return false;
      const ang = angleBetween({ x: entity.cx, y: entity.cy }, p);
      const s = (entity.startAngle + 360) % 360;
      const e = (entity.endAngle + 360) % 360;
      if (s <= e) {
        return ang >= s && ang <= e;
      } else {
        return ang >= s || ang <= e;
      }
    }

    case 'polyline':
    case 'polygon':
    case 'spline': {
      for (let i = 0; i < entity.points.length - 1; i++) {
        if (distanceToLineSegment(p, entity.points[i], entity.points[i + 1]) <= toleranceWorld) {
          return true;
        }
      }
      if (entity.type === 'polygon' || ('closed' in entity && entity.closed)) {
        if (distanceToLineSegment(p, entity.points[entity.points.length - 1], entity.points[0]) <= toleranceWorld) {
          return true;
        }
        if (isPointInPolygon(p, entity.points)) return true;
      }
      return false;
    }

    case 'room': {
      if (isPointInPolygon(p, entity.points)) return true;
      for (let i = 0; i < entity.points.length; i++) {
        const next = (i + 1) % entity.points.length;
        if (distanceToLineSegment(p, entity.points[i], entity.points[next]) <= toleranceWorld) return true;
      }
      return false;
    }

    case 'door':
    case 'window':
    case 'furniture': {
      const b = getEntityBoundingBox(entity);
      return p.x >= b.minX - toleranceWorld && p.x <= b.maxX + toleranceWorld &&
             p.y >= b.minY - toleranceWorld && p.y <= b.maxY + toleranceWorld;
    }

    case 'point':
    case 'text':
      return distance(p, entity.position) <= Math.max(toleranceWorld, 15);

    case 'dimension':
      return distanceToLineSegment(p, entity.start, entity.end) <= (Math.abs(entity.offset) + toleranceWorld);

    default: {
      const box = getEntityBoundingBox(entity);
      return p.x >= box.minX && p.x <= box.maxX && p.y >= box.minY && p.y <= box.maxY;
    }
  }
}
