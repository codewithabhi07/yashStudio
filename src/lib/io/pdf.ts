import { jsPDF } from 'jspdf';
import { CADProject } from '@/types/cad';
import { getEntitiesBoundingBox } from '../geometry/math2d';
import { getWallPolygon } from '../geometry/architectural';

export interface PDFExportOptions {
  paperSize: 'a4' | 'a3' | 'a2' | 'a1' | 'a0';
  orientation: 'landscape' | 'portrait';
  title: string;
  projectNumber: string;
  author: string;
  revision: string;
  scaleText: string;
  includeTitleBlock: boolean;
}

export function exportToPDF(project: CADProject, options: PDFExportOptions): jsPDF {
  const doc = new jsPDF({
    orientation: options.orientation,
    unit: 'mm',
    format: options.paperSize,
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Background
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  // Drawing Margins
  const margin = 10;
  const drawingBox = {
    x: margin,
    y: margin,
    width: pageWidth - margin * 2,
    height: pageHeight - margin * 2 - (options.includeTitleBlock ? 35 : 0),
  };

  // Outer Border
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.7);
  doc.rect(margin, margin, pageWidth - margin * 2, pageHeight - margin * 2);

  // Drawing Content Scaling
  const bbox = getEntitiesBoundingBox(project.entities);
  if (bbox && bbox.width > 0 && bbox.height > 0) {
    const scaleX = drawingBox.width / (bbox.width * 1.1);
    const scaleY = drawingBox.height / (bbox.height * 1.1);
    const scale = Math.min(scaleX, scaleY);

    const offsetX = drawingBox.x + (drawingBox.width - bbox.width * scale) / 2 - bbox.minX * scale;
    const offsetY = drawingBox.y + (drawingBox.height - bbox.height * scale) / 2 - bbox.minY * scale;

    const toPdfX = (wx: number) => offsetX + wx * scale;
    const toPdfY = (wy: number) => offsetY + wy * scale;

    doc.setLineWidth(0.3);
    doc.setDrawColor(30, 41, 59);

    for (const entity of project.entities) {
      switch (entity.type) {
        case 'line':
          doc.line(toPdfX(entity.start.x), toPdfY(entity.start.y), toPdfX(entity.end.x), toPdfY(entity.end.y));
          break;

        case 'wall': {
          const poly = getWallPolygon(entity);
          doc.setFillColor(220, 225, 230);
          const pts = [
            [toPdfX(poly.p1.x), toPdfY(poly.p1.y)],
            [toPdfX(poly.p2.x), toPdfY(poly.p2.y)],
            [toPdfX(poly.p3.x), toPdfY(poly.p3.y)],
            [toPdfX(poly.p4.x), toPdfY(poly.p4.y)],
          ];
          doc.lines(
            [
              [pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]],
              [pts[2][0] - pts[1][0], pts[2][1] - pts[1][1]],
              [pts[3][0] - pts[2][0], pts[3][1] - pts[2][1]],
              [pts[0][0] - pts[3][0], pts[0][1] - pts[3][1]],
            ],
            pts[0][0],
            pts[0][1],
            [1, 1],
            'FD'
          );
          break;
        }

        case 'rectangle':
          doc.rect(toPdfX(entity.x), toPdfY(entity.y), entity.width * scale, entity.height * scale);
          break;

        case 'circle':
          doc.circle(toPdfX(entity.cx), toPdfY(entity.cy), entity.radius * scale);
          break;

        case 'polyline':
        case 'polygon':
        case 'room': {
          if (entity.points.length > 1) {
            for (let i = 0; i < entity.points.length - 1; i++) {
              doc.line(
                toPdfX(entity.points[i].x),
                toPdfY(entity.points[i].y),
                toPdfX(entity.points[i + 1].x),
                toPdfY(entity.points[i + 1].y)
              );
            }
            if (entity.type !== 'polyline' || ('closed' in entity && entity.closed)) {
              doc.line(
                toPdfX(entity.points[entity.points.length - 1].x),
                toPdfY(entity.points[entity.points.length - 1].y),
                toPdfX(entity.points[0].x),
                toPdfY(entity.points[0].y)
              );
            }
          }
          break;
        }

        case 'text':
          doc.setFontSize(Math.max(6, (entity.fontSize || 100) * scale * 2));
          doc.text(entity.text, toPdfX(entity.position.x), toPdfY(entity.position.y));
          break;

        case 'furniture':
          doc.rect(
            toPdfX(entity.position.x - entity.width / 2),
            toPdfY(entity.position.y - entity.depth / 2),
            entity.width * scale,
            entity.depth * scale
          );
          doc.setFontSize(6);
          doc.text(entity.label || entity.modelType, toPdfX(entity.position.x), toPdfY(entity.position.y), {
            align: 'center',
          });
          break;
      }
    }
  }

  // Engineering Title Block
  if (options.includeTitleBlock) {
    const tbHeight = 30;
    const tbY = pageHeight - margin - tbHeight;
    const tbWidth = pageWidth - margin * 2;

    doc.setLineWidth(0.5);
    doc.line(margin, tbY, margin + tbWidth, tbY);

    // Title Block Grid
    const col1 = margin + tbWidth * 0.45;
    const col2 = margin + tbWidth * 0.75;
    doc.line(col1, tbY, col1, pageHeight - margin);
    doc.line(col2, tbY, col2, pageHeight - margin);

    // Row lines
    const rowMid = tbY + tbHeight / 2;
    doc.line(col1, rowMid, margin + tbWidth, rowMid);

    // Texts
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(options.title || project.name || 'YASH STUDIO DESIGN', margin + 6, tbY + 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text('Yash Studio — Professional 2D & 3D Engineering Workspace', margin + 6, tbY + 20);

    // Col 2
    doc.setFontSize(7);
    doc.text('PROJECT NUMBER:', col1 + 4, tbY + 6);
    doc.setFontSize(9);
    doc.text(options.projectNumber || 'PRJ-2026-001', col1 + 4, tbY + 12);

    doc.setFontSize(7);
    doc.text('AUTHOR / DESIGNER:', col1 + 4, rowMid + 6);
    doc.setFontSize(9);
    doc.text(options.author || project.author || 'Lead Architect', col1 + 4, rowMid + 12);

    // Col 3
    doc.setFontSize(7);
    doc.text('SCALE / UNITS:', col2 + 4, tbY + 6);
    doc.setFontSize(9);
    doc.text(`${options.scaleText || '1:100'} (${project.settings.units})`, col2 + 4, tbY + 12);

    doc.setFontSize(7);
    doc.text('DATE / REV:', col2 + 4, rowMid + 6);
    doc.setFontSize(9);
    const dateStr = new Date().toLocaleDateString();
    doc.text(`${dateStr} | Rev ${options.revision || '1.0'}`, col2 + 4, rowMid + 12);
  }

  return doc;
}
