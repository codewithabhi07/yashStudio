import { CADProject, CADEntity } from '@/types/cad';
import { getEntitiesBoundingBox } from '../geometry/math2d';
import { getWallPolygon, calculateDoorGeometry, calculateWindowGeometry } from '../geometry/architectural';

export function exportToSVG(project: CADProject): string {
  const bbox = getEntitiesBoundingBox(project.entities) || {
    minX: 0,
    minY: 0,
    maxX: 1000,
    maxY: 1000,
    width: 1000,
    height: 1000,
    centerX: 500,
    centerY: 500,
  };

  const pad = 100;
  const vbX = bbox.minX - pad;
  const vbY = bbox.minY - pad;
  const vbW = bbox.width + pad * 2;
  const vbH = bbox.height + pad * 2;

  const layerMap = new Map(project.layers.map((l) => [l.id, l]));

  const elements: string[] = [];

  for (const entity of project.entities) {
    const layer = layerMap.get(entity.layerId);
    if (layer && !layer.visible) continue;

    const stroke = entity.stroke || layer?.color || '#ffffff';
    const strokeWidth = entity.strokeWidth || layer?.lineWidth || 1.5;
    const fill = entity.fill || 'none';
    const opacity = entity.opacity ?? layer?.opacity ?? 1;

    switch (entity.type) {
      case 'line':
        elements.push(
          `<line x1="${entity.start.x}" y1="${entity.start.y}" x2="${entity.end.x}" y2="${entity.end.y}" stroke="${stroke}" stroke-width="${strokeWidth}" opacity="${opacity}" />`
        );
        break;

      case 'wall': {
        const p = getWallPolygon(entity);
        elements.push(
          `<polygon points="${p.p1.x},${p.p1.y} ${p.p2.x},${p.p2.y} ${p.p3.x},${p.p3.y} ${p.p4.x},${p.p4.y}" fill="#374151" stroke="${stroke}" stroke-width="${strokeWidth}" opacity="${opacity}" />`
        );
        break;
      }

      case 'door': {
        const geom = calculateDoorGeometry(entity);
        elements.push(
          `<line x1="${geom.hingePoint.x}" y1="${geom.hingePoint.y}" x2="${geom.leafEndPoint.x}" y2="${geom.leafEndPoint.y}" stroke="${stroke}" stroke-width="${strokeWidth}" />`
        );
        elements.push(
          `<path d="M ${geom.hingePoint.x} ${geom.hingePoint.y} A ${entity.width} ${entity.width} 0 0 1 ${geom.leafEndPoint.x} ${geom.leafEndPoint.y}" fill="none" stroke="${stroke}" stroke-width="${strokeWidth * 0.75}" stroke-dasharray="4,4" />`
        );
        break;
      }

      case 'window': {
        const geom = calculateWindowGeometry(entity);
        elements.push(
          `<line x1="${geom.outerFrame1.x}" y1="${geom.outerFrame1.y}" x2="${geom.outerFrame2.x}" y2="${geom.outerFrame2.y}" stroke="${stroke}" stroke-width="${strokeWidth}" />`
        );
        elements.push(
          `<line x1="${geom.innerFrame1.x}" y1="${geom.innerFrame1.y}" x2="${geom.innerFrame2.x}" y2="${geom.innerFrame2.y}" stroke="${stroke}" stroke-width="${strokeWidth}" />`
        );
        elements.push(
          `<line x1="${geom.glassStart.x}" y1="${geom.glassStart.y}" x2="${geom.glassEnd.x}" y2="${geom.glassEnd.y}" stroke="#60a5fa" stroke-width="${strokeWidth * 1.5}" />`
        );
        break;
      }

      case 'rectangle':
        elements.push(
          `<rect x="${entity.x}" y="${entity.y}" width="${entity.width}" height="${entity.height}" stroke="${stroke}" stroke-width="${strokeWidth}" fill="${fill}" opacity="${opacity}" />`
        );
        break;

      case 'circle':
        elements.push(
          `<circle cx="${entity.cx}" cy="${entity.cy}" r="${entity.radius}" stroke="${stroke}" stroke-width="${strokeWidth}" fill="${fill}" opacity="${opacity}" />`
        );
        break;

      case 'arc': {
        const r = entity.radius;
        const rad1 = (entity.startAngle * Math.PI) / 180;
        const rad2 = (entity.endAngle * Math.PI) / 180;
        const x1 = entity.cx + r * Math.cos(rad1);
        const y1 = entity.cy + r * Math.sin(rad1);
        const x2 = entity.cx + r * Math.cos(rad2);
        const y2 = entity.cy + r * Math.sin(rad2);
        const largeArc = Math.abs(entity.endAngle - entity.startAngle) > 180 ? 1 : 0;
        elements.push(
          `<path d="M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}" stroke="${stroke}" stroke-width="${strokeWidth}" fill="none" opacity="${opacity}" />`
        );
        break;
      }

      case 'polyline':
      case 'polygon':
      case 'room': {
        const ptsStr = entity.points.map((p) => `${p.x},${p.y}`).join(' ');
        const isClosed = entity.type !== 'polyline' || ('closed' in entity && entity.closed);
        const tag = isClosed ? 'polygon' : 'polyline';
        elements.push(
          `<${tag} points="${ptsStr}" stroke="${stroke}" stroke-width="${strokeWidth}" fill="${entity.type === 'room' ? 'rgba(59, 130, 246, 0.15)' : fill}" opacity="${opacity}" />`
        );
        if (entity.type === 'room') {
          const cx = entity.points.reduce((a, b) => a + b.x, 0) / entity.points.length;
          const cy = entity.points.reduce((a, b) => a + b.y, 0) / entity.points.length;
          elements.push(
            `<text x="${cx}" y="${cy}" fill="#f3f4f6" font-size="140" text-anchor="middle" font-family="sans-serif" font-weight="600">${entity.name}</text>`
          );
        }
        break;
      }

      case 'text':
        elements.push(
          `<text x="${entity.position.x}" y="${entity.position.y}" fill="${stroke}" font-size="${entity.fontSize || 140}" font-family="sans-serif">${entity.text}</text>`
        );
        break;

      case 'furniture': {
        elements.push(
          `<rect x="${entity.position.x - entity.width / 2}" y="${entity.position.y - entity.depth / 2}" width="${entity.width}" height="${entity.depth}" rx="10" fill="#1e293b" stroke="${stroke}" stroke-width="${strokeWidth}" opacity="${opacity}" />`
        );
        elements.push(
          `<text x="${entity.position.x}" y="${entity.position.y + 4}" fill="#94a3b8" font-size="60" text-anchor="middle" font-family="sans-serif">${entity.label || entity.modelType}</text>`
        );
        break;
      }
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vbX} ${vbY} ${vbW} ${vbH}" width="100%" height="100%" style="background-color: #111827;">
  <g id="cad-drawing">
    ${elements.join('\n    ')}
  </g>
</svg>`;
}

export function parseSVG(svgString: string): { entities: CADEntity[] } {
  const entities: CADEntity[] = [];
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgString, 'image/svg+xml');

  // Rectangles
  const rects = doc.querySelectorAll('rect');
  rects.forEach((r) => {
    const x = parseFloat(r.getAttribute('x') || '0');
    const y = parseFloat(r.getAttribute('y') || '0');
    const w = parseFloat(r.getAttribute('width') || '100');
    const h = parseFloat(r.getAttribute('height') || '100');
    entities.push({
      id: 'svg_' + Math.random().toString(36).substring(2, 9),
      type: 'rectangle',
      layerId: 'default',
      x,
      y,
      width: w,
      height: h,
      stroke: r.getAttribute('stroke') || '#00e5ff',
    });
  });

  // Lines
  const lines = doc.querySelectorAll('line');
  lines.forEach((l) => {
    entities.push({
      id: 'svg_' + Math.random().toString(36).substring(2, 9),
      type: 'line',
      layerId: 'default',
      start: {
        x: parseFloat(l.getAttribute('x1') || '0'),
        y: parseFloat(l.getAttribute('y1') || '0'),
      },
      end: {
        x: parseFloat(l.getAttribute('x2') || '0'),
        y: parseFloat(l.getAttribute('y2') || '0'),
      },
      stroke: l.getAttribute('stroke') || '#00e5ff',
    });
  });

  // Circles
  const circles = doc.querySelectorAll('circle');
  circles.forEach((c) => {
    entities.push({
      id: 'svg_' + Math.random().toString(36).substring(2, 9),
      type: 'circle',
      layerId: 'default',
      cx: parseFloat(c.getAttribute('cx') || '0'),
      cy: parseFloat(c.getAttribute('cy') || '0'),
      radius: parseFloat(c.getAttribute('r') || '50'),
      stroke: c.getAttribute('stroke') || '#00e5ff',
    });
  });

  return { entities };
}
