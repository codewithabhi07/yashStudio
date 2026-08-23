import { CADProject, CADEntity, CADLayer } from '@/types/cad';
import { getWallPolygon } from '../geometry/architectural';

export function exportToDXF(project: CADProject): string {
  const lines: string[] = [];

  const add = (groupCode: number | string, value: number | string) => {
    lines.push(groupCode.toString());
    lines.push(value.toString());
  };

  // Header Section
  add(0, 'SECTION');
  add(2, 'HEADER');
  add(9, '$ACADVER');
  add(1, 'AC1015'); // AutoCAD 2000 format
  add(9, '$INSUNITS');
  add(70, project.settings.units === 'in' ? 1 : project.settings.units === 'ft' ? 2 : project.settings.units === 'm' ? 6 : 4);
  add(0, 'ENDSEC');

  // Tables Section: Layers
  add(0, 'SECTION');
  add(2, 'TABLES');
  add(0, 'TABLE');
  add(2, 'LAYER');
  add(70, project.layers.length);

  for (const layer of project.layers) {
    add(0, 'LAYER');
    add(2, layer.name);
    add(70, layer.locked ? 4 : 0);
    add(62, layerColorToDXFIndex(layer.color));
    add(6, layer.lineType === 'dashed' ? 'DASHED' : layer.lineType === 'dotted' ? 'DOT' : 'CONTINUOUS');
  }

  add(0, 'ENDTAB');
  add(0, 'ENDSEC');

  // Entities Section
  add(0, 'SECTION');
  add(2, 'ENTITIES');

  const layerMap = new Map<string, string>();
  for (const l of project.layers) {
    layerMap.set(l.id, l.name);
  }

  for (const entity of project.entities) {
    const layerName = layerMap.get(entity.layerId) || '0';

    switch (entity.type) {
      case 'line':
        add(0, 'LINE');
        add(8, layerName);
        add(10, entity.start.x);
        add(20, -entity.start.y); // DXF Y is inverted compared to standard screen coordinates
        add(30, 0);
        add(11, entity.end.x);
        add(21, -entity.end.y);
        add(31, 0);
        break;

      case 'wall': {
        const poly = getWallPolygon(entity);
        add(0, 'LWPOLYLINE');
        add(8, layerName);
        add(90, 4); // 4 vertices
        add(70, 1); // Closed
        add(43, 0); // Constant width
        const pts = [poly.p1, poly.p2, poly.p3, poly.p4];
        for (const p of pts) {
          add(10, p.x);
          add(20, -p.y);
        }
        break;
      }

      case 'rectangle': {
        add(0, 'LWPOLYLINE');
        add(8, layerName);
        add(90, 4);
        add(70, 1); // closed
        add(10, entity.x);
        add(20, -entity.y);
        add(10, entity.x + entity.width);
        add(20, -entity.y);
        add(10, entity.x + entity.width);
        add(20, -(entity.y + entity.height));
        add(10, entity.x);
        add(20, -(entity.y + entity.height));
        break;
      }

      case 'circle':
        add(0, 'CIRCLE');
        add(8, layerName);
        add(10, entity.cx);
        add(20, -entity.cy);
        add(30, 0);
        add(40, entity.radius);
        break;

      case 'arc':
        add(0, 'ARC');
        add(8, layerName);
        add(10, entity.cx);
        add(20, -entity.cy);
        add(30, 0);
        add(40, entity.radius);
        add(50, entity.startAngle);
        add(51, entity.endAngle);
        break;

      case 'polyline':
      case 'polygon':
      case 'room': {
        add(0, 'LWPOLYLINE');
        add(8, layerName);
        add(90, entity.points.length);
        add(70, entity.type !== 'polyline' || ('closed' in entity && entity.closed) ? 1 : 0);
        for (const p of entity.points) {
          add(10, p.x);
          add(20, -p.y);
        }
        break;
      }

      case 'text':
        add(0, 'TEXT');
        add(8, layerName);
        add(10, entity.position.x);
        add(20, -entity.position.y);
        add(30, 0);
        add(40, entity.fontSize || 120);
        add(1, entity.text);
        if (entity.rotation) {
          add(50, entity.rotation);
        }
        break;

      case 'point':
        add(0, 'POINT');
        add(8, layerName);
        add(10, entity.position.x);
        add(20, -entity.position.y);
        add(30, 0);
        break;
    }
  }

  add(0, 'ENDSEC');
  add(0, 'EOF');

  return lines.join('\n');
}

function layerColorToDXFIndex(hex: string): number {
  if (!hex) return 7; // White
  const h = hex.toLowerCase();
  if (h.includes('red') || h === '#ff0000' || h === '#ef4444') return 1;
  if (h.includes('yellow') || h === '#ffff00' || h === '#eab308') return 2;
  if (h.includes('green') || h === '#00ff00' || h === '#22c55e') return 3;
  if (h.includes('cyan') || h === '#00ffff' || h === '#06b6d4') return 4;
  if (h.includes('blue') || h === '#0000ff' || h === '#3b82f6') return 5;
  if (h.includes('magenta') || h === '#ff00ff' || h === '#ec4899') return 6;
  return 7; // White/Black
}

export function parseDXF(dxfString: string): { entities: CADEntity[]; layers: CADLayer[] } {
  const lines = dxfString.split(/\r?\n/).map((l) => l.trim());
  const entities: CADEntity[] = [];
  const layerMap = new Map<string, CADLayer>();

  let i = 0;
  let inEntitiesSection = false;
  let inTablesSection = false;

  const getNextPair = (): { code: number; value: string } | null => {
    if (i + 1 >= lines.length) return null;
    const code = parseInt(lines[i], 10);
    const value = lines[i + 1];
    i += 2;
    return { code, value };
  };

  while (i < lines.length) {
    const pair = getNextPair();
    if (!pair) break;

    if (pair.code === 0 && pair.value === 'SECTION') {
      const next = getNextPair();
      if (next && next.code === 2) {
        if (next.value === 'ENTITIES') inEntitiesSection = true;
        if (next.value === 'TABLES') inTablesSection = true;
      }
    } else if (pair.code === 0 && pair.value === 'ENDSEC') {
      inEntitiesSection = false;
      inTablesSection = false;
    } else if (inEntitiesSection && pair.code === 0) {
      const entityType = pair.value;
      const entityData: Record<number, string[]> = {};

      while (i < lines.length && parseInt(lines[i], 10) !== 0) {
        const prop = getNextPair();
        if (!prop) break;
        if (!entityData[prop.code]) entityData[prop.code] = [];
        entityData[prop.code].push(prop.value);
      }

      const layerName = entityData[8]?.[0] || 'Default';
      const entityId = 'dxf_' + Math.random().toString(36).substring(2, 9);

      if (entityType === 'LINE') {
        const x1 = parseFloat(entityData[10]?.[0] || '0');
        const y1 = -parseFloat(entityData[20]?.[0] || '0');
        const x2 = parseFloat(entityData[11]?.[0] || '0');
        const y2 = -parseFloat(entityData[21]?.[0] || '0');
        entities.push({
          id: entityId,
          type: 'line',
          layerId: layerName,
          start: { x: x1, y: y1 },
          end: { x: x2, y: y2 },
        });
      } else if (entityType === 'CIRCLE') {
        const cx = parseFloat(entityData[10]?.[0] || '0');
        const cy = -parseFloat(entityData[20]?.[0] || '0');
        const r = parseFloat(entityData[40]?.[0] || '10');
        entities.push({
          id: entityId,
          type: 'circle',
          layerId: layerName,
          cx,
          cy,
          radius: r,
        });
      } else if (entityType === 'LWPOLYLINE') {
        const xs = entityData[10] || [];
        const ys = entityData[20] || [];
        const isClosed = (parseInt(entityData[70]?.[0] || '0', 10) & 1) === 1;
        const pts = [];
        for (let idx = 0; idx < Math.min(xs.length, ys.length); idx++) {
          pts.push({
            x: parseFloat(xs[idx]),
            y: -parseFloat(ys[idx]),
          });
        }
        if (pts.length > 0) {
          entities.push({
            id: entityId,
            type: 'polyline',
            layerId: layerName,
            points: pts,
            closed: isClosed,
          });
        }
      } else if (entityType === 'TEXT') {
        const x = parseFloat(entityData[10]?.[0] || '0');
        const y = -parseFloat(entityData[20]?.[0] || '0');
        const size = parseFloat(entityData[40]?.[0] || '14');
        const text = entityData[1]?.[0] || 'Text';
        entities.push({
          id: entityId,
          type: 'text',
          layerId: layerName,
          position: { x, y },
          text,
          fontSize: size,
        });
      }
    }
  }

  const layers: CADLayer[] = [
    {
      id: 'Default',
      name: 'Default',
      color: '#00e5ff',
      visible: true,
      locked: false,
      lineType: 'solid',
      lineWidth: 1.5,
      opacity: 1,
      isDefault: true,
    },
  ];

  return { entities, layers };
}
