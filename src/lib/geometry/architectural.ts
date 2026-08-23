import {
  CADPoint,
  WallEntity,
  DoorEntity,
  WindowEntity,
  RoomEntity,
} from '@/types/cad';
import {
  distance,
  angleBetween,
  polygonArea,
  polygonPerimeter,
  DEG2RAD,
} from './math2d';

export interface WallPolygon {
  p1: CADPoint;
  p2: CADPoint;
  p3: CADPoint;
  p4: CADPoint;
}

export function getWallPolygon(wall: WallEntity): WallPolygon {
  const dx = wall.end.x - wall.start.x;
  const dy = wall.end.y - wall.start.y;
  const len = Math.hypot(dx, dy);
  if (len === 0) {
    return {
      p1: { ...wall.start },
      p2: { ...wall.start },
      p3: { ...wall.start },
      p4: { ...wall.start },
    };
  }

  const halfT = wall.thickness / 2;
  const nx = (-dy / len) * halfT;
  const ny = (dx / len) * halfT;

  return {
    p1: { x: wall.start.x - nx, y: wall.start.y - ny },
    p2: { x: wall.start.x + nx, y: wall.start.y + ny },
    p3: { x: wall.end.x + nx, y: wall.end.y + ny },
    p4: { x: wall.end.x - nx, y: wall.end.y - ny },
  };
}

export interface DoorGeometry {
  hingePoint: CADPoint;
  leafEndPoint: CADPoint;
  arcStartAngle: number;
  arcEndAngle: number;
  wallOpeningStart: CADPoint;
  wallOpeningEnd: CADPoint;
}

export function calculateDoorGeometry(door: DoorEntity, wall?: WallEntity): DoorGeometry {
  const angleDeg = door.rotation || (wall ? angleBetween(wall.start, wall.end) : 0);
  const rad = angleDeg * DEG2RAD;
  const halfW = door.width / 2;

  const openingStart: CADPoint = {
    x: door.position.x - halfW * Math.cos(rad),
    y: door.position.y - halfW * Math.sin(rad),
  };

  const openingEnd: CADPoint = {
    x: door.position.x + halfW * Math.cos(rad),
    y: door.position.y + halfW * Math.sin(rad),
  };

  const hingePoint = door.openDirection === 'right' ? openingEnd : openingStart;
  const swingDir = door.openDirection === 'inward' || door.openDirection === 'left' ? 1 : -1;
  const swingRad = rad + (swingDir * Math.PI) / 2;

  const leafEndPoint: CADPoint = {
    x: hingePoint.x + door.width * Math.cos(swingRad),
    y: hingePoint.y + door.width * Math.sin(swingRad),
  };

  const arcStart = angleDeg;
  const arcEnd = (angleDeg + (swingDir * door.swingAngle) + 360) % 360;

  return {
    hingePoint,
    leafEndPoint,
    arcStartAngle: Math.min(arcStart, arcEnd),
    arcEndAngle: Math.max(arcStart, arcEnd),
    wallOpeningStart: openingStart,
    wallOpeningEnd: openingEnd,
  };
}

export interface WindowGeometry {
  openingStart: CADPoint;
  openingEnd: CADPoint;
  outerFrame1: CADPoint;
  outerFrame2: CADPoint;
  innerFrame1: CADPoint;
  innerFrame2: CADPoint;
  glassStart: CADPoint;
  glassEnd: CADPoint;
}

export function calculateWindowGeometry(
  windowEnt: WindowEntity,
  wallThickness: number = 200,
  wall?: WallEntity
): WindowGeometry {
  const angleDeg = windowEnt.rotation || (wall ? angleBetween(wall.start, wall.end) : 0);
  const rad = angleDeg * DEG2RAD;
  const halfW = windowEnt.width / 2;
  const halfT = wallThickness / 2;

  const dirX = Math.cos(rad);
  const dirY = Math.sin(rad);
  const normX = -dirY;
  const normY = dirX;

  const center = windowEnt.position;

  return {
    openingStart: { x: center.x - halfW * dirX, y: center.y - halfW * dirY },
    openingEnd: { x: center.x + halfW * dirX, y: center.y + halfW * dirY },
    outerFrame1: {
      x: center.x - halfW * dirX - halfT * normX,
      y: center.y - halfW * dirY - halfT * normY,
    },
    outerFrame2: {
      x: center.x + halfW * dirX - halfT * normX,
      y: center.y + halfW * dirY - halfT * normY,
    },
    innerFrame1: {
      x: center.x - halfW * dirX + halfT * normX,
      y: center.y - halfW * dirY + halfT * normY,
    },
    innerFrame2: {
      x: center.x + halfW * dirX + halfT * normX,
      y: center.y + halfW * dirY + halfT * normY,
    },
    glassStart: { x: center.x - halfW * dirX, y: center.y - halfW * dirY },
    glassEnd: { x: center.x + halfW * dirX, y: center.y + halfW * dirY },
  };
}

export function calculateRoomMetrics(room: RoomEntity): { areaSqM: number; perimeterM: number } {
  // Assuming raw units are in mm (1 mm² = 1e-6 m²)
  const rawArea = polygonArea(room.points);
  const rawPeri = polygonPerimeter(room.points);

  return {
    areaSqM: rawArea / 1_000_000,
    perimeterM: rawPeri / 1_000,
  };
}
