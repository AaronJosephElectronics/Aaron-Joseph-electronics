import * as THREE from 'three';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type CadFeatureKind =
  | 'extrude-rect'
  | 'extrude-circle'
  | 'extrude-polygon'
  | 'sketch-extrude'
  | 'revolve'
  | 'imported';

export interface SketchPoint2D {
  x: number;
  y: number;
}

export interface CadFeature {
  id: string;
  name: string;
  kind: CadFeatureKind;
  visible: boolean;
  mode: 'add' | 'cut';
  color: string;
  // Position in mm (Y is height above bed, X/Z are bed plane)
  posX: number;
  posY: number;
  posZ: number;
  rotYDeg: number;
  // Core dimensions (mm)
  width: number;
  depth: number;
  height: number;
  radius: number;
  innerRadius: number;
  cornerRadius: number;
  sides: number;
  wallThickness: number; // >0 creates a hollow wall box for extrude-rect
  bevel: number;
  // Sketch & Revolve points
  sketchPoints: SketchPoint2D[];
  revolvePoints: Array<{ r: number; y: number }>;
  // Linear pattern
  patternXCount: number;
  patternXSpacing: number;
  patternZCount: number;
  patternZSpacing: number;
  // Imported geometry key (kept in memory map)
  importedKey?: string;
  scaleFactor?: number;
}

export interface CadTemplate {
  id: string;
  label: string;
  description: string;
  features: CadFeature[];
}

export interface OverhangReport {
  hasOverhang: boolean;
  overhangFaceCount: number;
  overhangAreaPct: number;
  minOverhangHeightMm: number;
  message: string;
  tip: string;
  supportPillars: Array<{ x: number; z: number; topY: number; radius: number }>;
}

export interface SliceLayer {
  zMm: number;
  polylines: Array<Array<{ x: number; y: number }>>;
  supportPolylines: Array<Array<{ x: number; y: number }>>;
}

export interface SliceResult {
  gcode: string;
  layers: SliceLayer[];
  layerCount: number;
  widthMm: number;
  depthMm: number;
  heightMm: number;
  exceedsBed: boolean;
  estimatedSeconds: number;
  splitBlocksX: number;
  splitBlocksY: number;
  warning: string | null;
}

export interface SliceOptions {
  bedX: number;
  bedY: number;
  bedZ: number;
  layerHeight: number;
  feedRate: number;
  zHopMm: number;
  pauseEachLayer: boolean;
  includeSupports: boolean;
  centerOnBed: boolean;
  splitBlockSizeMm: number;
  selectedBlockX: number; // -1 means whole model
  selectedBlockY: number;
}

export const CAD_COLORS = [
  '#0284C7',
  '#475569',
  '#0D9488',
  '#D97706',
  '#4F46E5',
  '#334155',
];

export const DEFAULT_SKETCH_L: SketchPoint2D[] = [
  { x: -12, y: -12 },
  { x: 12, y: -12 },
  { x: 12, y: -4 },
  { x: -4, y: -4 },
  { x: -4, y: 12 },
  { x: -12, y: 12 },
];

export const DEFAULT_REVOLVE_KNOB: Array<{ r: number; y: number }> = [
  { r: 0, y: 0 },
  { r: 10, y: 0 },
  { r: 10, y: 3.5 },
  { r: 7.5, y: 5 },
  { r: 7.5, y: 10 },
  { r: 6.2, y: 11.5 },
  { r: 0, y: 11.5 },
];

// In-memory store for imported STL/OBJ/GLTF BufferGeometries (normalized so bottom sits on Y=0)
const importedGeometryStore = new Map<string, THREE.BufferGeometry>();

export function storeImportedGeometry(key: string, geometry: THREE.BufferGeometry) {
  const prev = importedGeometryStore.get(key);
  if (prev) prev.dispose();
  importedGeometryStore.set(key, geometry);
}

export function getImportedGeometry(key: string): THREE.BufferGeometry | undefined {
  return importedGeometryStore.get(key);
}

export function deleteImportedGeometry(key: string) {
  const prev = importedGeometryStore.get(key);
  if (prev) {
    prev.dispose();
    importedGeometryStore.delete(key);
  }
}

export function createFeatureId(prefix = 'feat'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function makeDefaultFeature(kind: CadFeatureKind, index = 1): CadFeature {
  const base: CadFeature = {
    id: createFeatureId(kind),
    name:
      kind === 'extrude-rect'
        ? `Box ${index}`
        : kind === 'extrude-circle'
          ? `Cylinder ${index}`
          : kind === 'extrude-polygon'
            ? `Polygon ${index}`
            : kind === 'sketch-extrude'
              ? `Sketch ${index}`
              : kind === 'revolve'
                ? `Revolve ${index}`
                : `Imported ${index}`,
    kind,
    visible: true,
    mode: 'add',
    color: CAD_COLORS[(index - 1) % CAD_COLORS.length],
    posX: 0,
    posY: 0,
    posZ: 0,
    rotYDeg: 0,
    width: 24,
    depth: 18,
    height: 10,
    radius: 10,
    innerRadius: 0,
    cornerRadius: 1.5,
    sides: 6,
    wallThickness: 0,
    bevel: 0.4,
    sketchPoints: DEFAULT_SKETCH_L.map((p) => ({ ...p })),
    revolvePoints: DEFAULT_REVOLVE_KNOB.map((p) => ({ ...p })),
    patternXCount: 1,
    patternXSpacing: 14,
    patternZCount: 1,
    patternZSpacing: 14,
    scaleFactor: 1,
  };

  if (kind === 'extrude-circle') {
    base.radius = 9;
    base.innerRadius = 3;
    base.height = 10;
  } else if (kind === 'extrude-polygon') {
    base.sides = 6;
    base.radius = 10;
    base.innerRadius = 4;
    base.height = 6;
  } else if (kind === 'sketch-extrude') {
    base.height = 8;
  } else if (kind === 'revolve') {
    base.height = 11.5;
  }

  return base;
}

export function getStarterTemplates(): CadTemplate[] {
  return [
    {
      id: 'l-bracket',
      label: 'L-Bracket',
      description: 'Flat corner mount with two screw holes — fits 38×38 mm bed.',
      features: [
        {
          ...makeDefaultFeature('sketch-extrude', 1),
          id: 'tpl_l_body',
          name: 'L-Bracket Body',
          color: '#0284C7',
          height: 5,
          bevel: 0.3,
          sketchPoints: [
            { x: -13, y: -13 },
            { x: 13, y: -13 },
            { x: 13, y: -4 },
            { x: -4, y: -4 },
            { x: -4, y: 13 },
            { x: -13, y: 13 },
          ],
        },
        {
          ...makeDefaultFeature('extrude-circle', 2),
          id: 'tpl_l_hole1',
          name: 'Screw Hole 1',
          mode: 'cut',
          color: '#DC2626',
          posX: 6.5,
          posZ: 8.5,
          radius: 2.2,
          innerRadius: 0,
          height: 7,
        },
        {
          ...makeDefaultFeature('extrude-circle', 3),
          id: 'tpl_l_hole2',
          name: 'Screw Hole 2',
          mode: 'cut',
          color: '#DC2626',
          posX: -8.5,
          posZ: -6.5,
          radius: 2.2,
          innerRadius: 0,
          height: 7,
        },
      ],
    },
    {
      id: 'hollow-box',
      label: 'Hollow Box',
      description: 'Small 26×22×10 mm open-top case for mini electronics.',
      features: [
        {
          ...makeDefaultFeature('extrude-rect', 1),
          id: 'tpl_box_floor',
          name: 'Base Floor',
          color: '#475569',
          width: 26,
          depth: 22,
          height: 2,
          cornerRadius: 2,
          wallThickness: 0,
          bevel: 0.2,
        },
        {
          ...makeDefaultFeature('extrude-rect', 2),
          id: 'tpl_box_walls',
          name: 'Outer Walls',
          color: '#0284C7',
          width: 26,
          depth: 22,
          height: 8,
          posY: 2,
          cornerRadius: 2,
          wallThickness: 2.2,
          bevel: 0.2,
        },
      ],
    },
    {
      id: 'knob-pulley',
      label: 'Knob / Pulley',
      description: 'Revolved stepped knob with grip base & center shaft bore.',
      features: [
        {
          ...makeDefaultFeature('revolve', 1),
          id: 'tpl_knob_body',
          name: 'Revolved Knob',
          color: '#0D9488',
          revolvePoints: DEFAULT_REVOLVE_KNOB.map((p) => ({ ...p })),
        },
        {
          ...makeDefaultFeature('extrude-circle', 2),
          id: 'tpl_knob_shaft',
          name: 'Shaft Bore',
          mode: 'cut',
          color: '#DC2626',
          radius: 3.1,
          innerRadius: 0,
          height: 14,
        },
      ],
    },
  ];
}

function addRoundedRectPath(path: THREE.Shape | THREE.Path, w: number, d: number, r: number) {
  const hw = Math.max(0.5, w / 2);
  const hd = Math.max(0.5, d / 2);
  const cr = Math.max(0, Math.min(r, hw - 0.1, hd - 0.1));
  path.moveTo(-hw + cr, -hd);
  path.lineTo(hw - cr, -hd);
  if (cr > 0) path.quadraticCurveTo(hw, -hd, hw, -hd + cr);
  path.lineTo(hw, hd - cr);
  if (cr > 0) path.quadraticCurveTo(hw, hd, hw - cr, hd);
  path.lineTo(-hw + cr, hd);
  if (cr > 0) path.quadraticCurveTo(-hw, hd, -hw, hd - cr);
  path.lineTo(-hw, -hd + cr);
  if (cr > 0) path.quadraticCurveTo(-hw, -hd, -hw + cr, -hd);
}

function buildExtrudeFromShape(shape: THREE.Shape, height: number, bevel: number): THREE.BufferGeometry {
  const h = Math.max(0.4, height);
  const b = Math.max(0, Math.min(bevel, h * 0.25, 1.2));
  const extrudeDepth = Math.max(0.2, h - b * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: b > 0.05,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 24,
  });
  // ExtrudeGeometry extrudes along +Z; rotate so it stands UP along +Y starting at y=0
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, b, 0);
  geo.computeVertexNormals();
  return geo;
}

function normalizeToNonIndexedPositionOnly(raw: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw.clone();
  const pos = g.getAttribute('position');
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', pos.clone());
  out.computeVertexNormals();
  g.dispose();
  return out;
}

export function buildSingleFeatureGeometry(feat: CadFeature): THREE.BufferGeometry {
  if (feat.kind === 'extrude-rect') {
    const shape = new THREE.Shape();
    addRoundedRectPath(shape, feat.width, feat.depth, feat.cornerRadius);
    if (feat.wallThickness > 0.2) {
      const iw = feat.width - feat.wallThickness * 2;
      const id = feat.depth - feat.wallThickness * 2;
      if (iw > 1 && id > 1) {
        const hole = new THREE.Path();
        addRoundedRectPath(hole, iw, id, Math.max(0, feat.cornerRadius - feat.wallThickness));
        shape.holes.push(hole);
      }
    }
    return buildExtrudeFromShape(shape, feat.height, feat.bevel);
  }

  if (feat.kind === 'extrude-circle') {
    const r = Math.max(0.5, feat.radius);
    const shape = new THREE.Shape();
    shape.absarc(0, 0, r, 0, Math.PI * 2, false);
    if (feat.innerRadius > 0.2 && feat.innerRadius < r - 0.3) {
      const hole = new THREE.Path();
      hole.absarc(0, 0, feat.innerRadius, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
    return buildExtrudeFromShape(shape, feat.height, feat.bevel);
  }

  if (feat.kind === 'extrude-polygon') {
    const sides = Math.max(3, Math.min(12, Math.round(feat.sides)));
    const r = Math.max(1, feat.radius);
    const shape = new THREE.Shape();
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    if (feat.innerRadius > 0.2 && feat.innerRadius < r - 0.4) {
      const hole = new THREE.Path();
      hole.absarc(0, 0, feat.innerRadius, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
    return buildExtrudeFromShape(shape, feat.height, feat.bevel);
  }

  if (feat.kind === 'sketch-extrude') {
    const pts = feat.sketchPoints.length >= 3 ? feat.sketchPoints : DEFAULT_SKETCH_L;
    const shape = new THREE.Shape();
    pts.forEach((p, idx) => {
      if (idx === 0) shape.moveTo(p.x, p.y);
      else shape.lineTo(p.x, p.y);
    });
    shape.closePath();
    return buildExtrudeFromShape(shape, feat.height, feat.bevel);
  }

  if (feat.kind === 'revolve') {
    const pts = (feat.revolvePoints.length >= 3 ? feat.revolvePoints : DEFAULT_REVOLVE_KNOB).map(
      (p) => new THREE.Vector2(Math.max(0, p.r), p.y)
    );
    const geo = new THREE.LatheGeometry(pts, 36);
    geo.computeBoundingBox();
    if (geo.boundingBox) {
      geo.translate(0, -geo.boundingBox.min.y, 0);
    }
    geo.computeVertexNormals();
    return geo;
  }

  // Imported mesh
  const stored = feat.importedKey ? getImportedGeometry(feat.importedKey) : undefined;
  if (stored) {
    const cloned = stored.clone();
    const s = Math.max(0.05, Math.min(20, feat.scaleFactor ?? 1));
    cloned.scale(s, s, s);
    cloned.computeBoundingBox();
    if (cloned.boundingBox) {
      cloned.translate(0, -cloned.boundingBox.min.y, 0);
    }
    cloned.computeVertexNormals();
    return cloned;
  }

  const fallback = new THREE.BoxGeometry(10, 10, 10);
  fallback.translate(0, 5, 0);
  return fallback;
}

export function buildFeatureInstanceMatrices(feat: CadFeature): THREE.Matrix4[] {
  const matrices: THREE.Matrix4[] = [];
  const nx = Math.max(1, Math.min(6, Math.round(feat.patternXCount || 1)));
  const nz = Math.max(1, Math.min(6, Math.round(feat.patternZCount || 1)));
  const rotRad = THREE.MathUtils.degToRad(feat.rotYDeg || 0);
  const quat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotRad);
  const scale = new THREE.Vector3(1, 1, 1);

  for (let ix = 0; ix < nx; ix++) {
    for (let iz = 0; iz < nz; iz++) {
      const m = new THREE.Matrix4();
      const pos = new THREE.Vector3(
        feat.posX + ix * feat.patternXSpacing,
        Math.max(0, feat.posY),
        feat.posZ + iz * feat.patternZSpacing
      );
      m.compose(pos, quat, scale);
      matrices.push(m);
    }
  }
  return matrices;
}

export function buildMergedSolidGeometry(
  features: CadFeature[],
  modeFilter: 'add' | 'cut' = 'add'
): THREE.BufferGeometry | null {
  const geos: THREE.BufferGeometry[] = [];
  for (const feat of features) {
    if (!feat.visible || feat.mode !== modeFilter) continue;
    const base = buildSingleFeatureGeometry(feat);
    const matrices = buildFeatureInstanceMatrices(feat);
    for (const mat of matrices) {
      const g = normalizeToNonIndexedPositionOnly(base);
      g.applyMatrix4(mat);
      geos.push(g);
    }
    base.dispose();
  }
  if (geos.length === 0) return null;
  if (geos.length === 1) return geos[0];
  const merged = mergeGeometries(geos, false);
  geos.forEach((g) => g.dispose());
  if (!merged) return null;
  merged.computeVertexNormals();
  return merged;
}

export function computeFeaturesBounds(features: CadFeature[]): {
  widthMm: number;
  depthMm: number;
  heightMm: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
} {
  const merged = buildMergedSolidGeometry(features, 'add');
  if (!merged) {
    return {
      widthMm: 0,
      depthMm: 0,
      heightMm: 0,
      minX: 0,
      maxX: 0,
      minY: 0,
      maxY: 0,
      minZ: 0,
      maxZ: 0,
    };
  }
  merged.computeBoundingBox();
  const bb = merged.boundingBox!;
  const res = {
    widthMm: +(bb.max.x - bb.min.x).toFixed(1),
    depthMm: +(bb.max.z - bb.min.z).toFixed(1),
    heightMm: +(bb.max.y - bb.min.y).toFixed(1),
    minX: bb.min.x,
    maxX: bb.max.x,
    minY: bb.min.y,
    maxY: bb.max.y,
    minZ: bb.min.z,
    maxZ: bb.max.z,
  };
  merged.dispose();
  return res;
}

/**
 * Checks solid geometry for downward-facing floating overhangs (> ~55° overhang above build plate)
 * and builds simple vertical pillar locations for optional 3D-pen support printing.
 */
export function analyzeOverhangs(features: CadFeature[]): OverhangReport {
  const merged = buildMergedSolidGeometry(features, 'add');
  if (!merged) {
    return {
      hasOverhang: false,
      overhangFaceCount: 0,
      overhangAreaPct: 0,
      minOverhangHeightMm: 0,
      message: 'Add a 3D part first to check for overhangs.',
      tip: '',
      supportPillars: [],
    };
  }

  const pos = merged.getAttribute('position');
  const norm = merged.getAttribute('normal');
  const triCount = Math.floor(pos.count / 3);
  let totalArea = 0;
  let overhangArea = 0;
  let overhangFaces = 0;
  let minOhY = Infinity;

  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const cross = new THREE.Vector3();
  const n = new THREE.Vector3();

  // Cell buckets (5mm x 5mm grid) for optional vertical pillar supports
  const cellMap = new Map<string, { xSum: number; zSum: number; count: number; maxY: number }>();
  const CELL = 6;

  for (let i = 0; i < triCount; i++) {
    const i0 = i * 3;
    vA.fromBufferAttribute(pos, i0);
    vB.fromBufferAttribute(pos, i0 + 1);
    vC.fromBufferAttribute(pos, i0 + 2);
    e1.subVectors(vB, vA);
    e2.subVectors(vC, vA);
    cross.crossVectors(e1, e2);
    const area = cross.length() * 0.5;
    totalArea += area;

    n.fromBufferAttribute(norm, i0);
    if (cross.lengthSq() > 1e-8) {
      n.copy(cross).normalize();
    }

    const avgY = (vA.y + vB.y + vC.y) / 3;
    if (n.y < -0.58 && avgY > 0.9) {
      overhangArea += area;
      overhangFaces += 1;
      if (avgY < minOhY) minOhY = avgY;

      const avgX = (vA.x + vB.x + vC.x) / 3;
      const avgZ = (vA.z + vB.z + vC.z) / 3;
      const key = `${Math.round(avgX / CELL)}_${Math.round(avgZ / CELL)}`;
      const bucket = cellMap.get(key);
      if (bucket) {
        bucket.xSum += avgX;
        bucket.zSum += avgZ;
        bucket.count += 1;
        if (avgY > bucket.maxY) bucket.maxY = avgY;
      } else {
        cellMap.set(key, { xSum: avgX, zSum: avgZ, count: 1, maxY: avgY });
      }
    }
  }

  merged.dispose();

  const pct = totalArea > 0 ? +((overhangArea / totalArea) * 100).toFixed(1) : 0;
  const hasOverhang = overhangFaces > 0 && pct >= 0.8;

  const pillars: OverhangReport['supportPillars'] = [];
  if (hasOverhang) {
    for (const bucket of cellMap.values()) {
      pillars.push({
        x: bucket.xSum / bucket.count,
        z: bucket.zSum / bucket.count,
        topY: bucket.maxY,
        radius: 1.6,
      });
    }
  }

  return {
    hasOverhang,
    overhangFaceCount: overhangFaces,
    overhangAreaPct: pct,
    minOverhangHeightMm: Number.isFinite(minOhY) ? +minOhY.toFixed(1) : 0,
    message: hasOverhang
      ? `Overhang detected (${pct}% of surface floats above ${minOhY.toFixed(1)} mm).`
      : 'No floating overhangs found — ready to print flat without supports.',
    tip: hasOverhang
      ? 'For a 3D pen, it is easiest to flip/rotate the part flat or split it into pieces. You can also turn on Simple Pillar Supports below, or download .STL for Cura/PrusaSlicer tree supports.'
      : 'Keep the flat bottom resting on the bed for clean layer adhesion.',
    supportPillars: pillars.slice(0, 60),
  };
}

interface Seg2D {
  ax: number;
  ay: number;
  bx: number;
  by: number;
}

function intersectTriWithPlaneY(
  v0: THREE.Vector3,
  v1: THREE.Vector3,
  v2: THREE.Vector3,
  yPlane: number
): Seg2D | null {
  const verts = [v0, v1, v2];
  const d = [v0.y - yPlane, v1.y - yPlane, v2.y - yPlane];
  const pts: Array<{ x: number; y: number }> = [];

  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3;
    const di = d[i];
    const dj = d[j];
    if (Math.abs(di) < 1e-5 && Math.abs(dj) < 1e-5) continue;
    if ((di <= 0 && dj > 0) || (di > 0 && dj <= 0)) {
      const t = di / (di - dj);
      pts.push({
        x: verts[i].x + t * (verts[j].x - verts[i].x),
        // Map Three +Z to CNC -Y so top-down view matches CAD front
        y: -(verts[i].z + t * (verts[j].z - verts[i].z)),
      });
    }
  }
  if (pts.length < 2) return null;
  const dx = pts[0].x - pts[1].x;
  const dy = pts[0].y - pts[1].y;
  if (dx * dx + dy * dy < 1e-4) return null;
  return { ax: pts[0].x, ay: pts[0].y, bx: pts[1].x, by: pts[1].y };
}

function chainSegments(segments: Seg2D[]): Array<Array<{ x: number; y: number }>> {
  const used = new Uint8Array(segments.length);
  const chains: Array<Array<{ x: number; y: number }>> = [];
  const TOL_SQ = 0.08 * 0.08;

  for (let start = 0; start < segments.length; start++) {
    if (used[start]) continue;
    used[start] = 1;
    const s = segments[start];
    const poly: Array<{ x: number; y: number }> = [
      { x: s.ax, y: s.ay },
      { x: s.bx, y: s.by },
    ];

    let extended = true;
    while (extended) {
      extended = false;
      const tail = poly[poly.length - 1];
      for (let i = 0; i < segments.length; i++) {
        if (used[i]) continue;
        const c = segments[i];
        const da = (c.ax - tail.x) ** 2 + (c.ay - tail.y) ** 2;
        if (da <= TOL_SQ) {
          used[i] = 1;
          poly.push({ x: c.bx, y: c.by });
          extended = true;
          break;
        }
        const db = (c.bx - tail.x) ** 2 + (c.by - tail.y) ** 2;
        if (db <= TOL_SQ) {
          used[i] = 1;
          poly.push({ x: c.ax, y: c.ay });
          extended = true;
          break;
        }
      }
    }

    // Simplify tiny collinear noise
    if (poly.length >= 2) {
      chains.push(poly);
    }
  }
  return chains;
}

function pointInsideBox2D(
  x: number,
  y: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number
) {
  return x >= minX - 0.1 && x <= maxX + 0.1 && y >= minY - 0.1 && y <= maxY + 0.1;
}

export function sliceFeaturesToGcode(
  features: CadFeature[],
  options: SliceOptions,
  overhangReport?: OverhangReport
): SliceResult {
  const merged = buildMergedSolidGeometry(features, 'add');
  if (!merged) {
    return {
      gcode: '; Empty 3D model\n',
      layers: [],
      layerCount: 0,
      widthMm: 0,
      depthMm: 0,
      heightMm: 0,
      exceedsBed: false,
      estimatedSeconds: 0,
      splitBlocksX: 1,
      splitBlocksY: 1,
      warning: 'No visible 3D solid parts to slice.',
    };
  }

  merged.computeBoundingBox();
  const bb = merged.boundingBox!;
  const totalW = bb.max.x - bb.min.x;
  const totalD = bb.max.z - bb.min.z;
  const totalH = bb.max.y - bb.min.y;

  const blockSz = Math.max(10, options.splitBlockSizeMm || 35);
  const splitBlocksX = Math.max(1, Math.ceil(totalW / blockSz));
  const splitBlocksY = Math.max(1, Math.ceil(totalD / blockSz));

  const usingBlock =
    options.selectedBlockX >= 0 &&
    options.selectedBlockY >= 0 &&
    (splitBlocksX > 1 || splitBlocksY > 1);

  // CNC Y is -Three Z
  const rawMinX = bb.min.x;
  const rawMaxX = bb.max.x;
  const rawMinY = -bb.max.z;
  const rawMaxY = -bb.min.z;

  const cropMinX = usingBlock ? rawMinX + options.selectedBlockX * blockSz : rawMinX;
  const cropMaxX = usingBlock ? Math.min(rawMaxX, cropMinX + blockSz) : rawMaxX;
  const cropMinY = usingBlock ? rawMinY + options.selectedBlockY * blockSz : rawMinY;
  const cropMaxY = usingBlock ? Math.min(rawMaxY, cropMinY + blockSz) : rawMaxY;

  const outW = +(cropMaxX - cropMinX).toFixed(1);
  const outD = +(cropMaxY - cropMinY).toFixed(1);
  const outH = +totalH.toFixed(1);

  const offsetX = options.centerOnBed ? options.bedX / 2 - (cropMinX + cropMaxX) / 2 : 0;
  const offsetY = options.centerOnBed ? options.bedY / 2 - (cropMinY + cropMaxY) / 2 : 0;

  const pos = merged.getAttribute('position');
  const triCount = Math.floor(pos.count / 3);
  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();

  // Pre-collect cut boxes so holes drawn as cylinders/boxes can be carved cleanly as toolpath cutouts
  const cutBoxes: Array<{ minX: number; maxX: number; minY: number; maxY: number; radius?: number; cx: number; cy: number; isCircle: boolean }> = [];
  for (const feat of features) {
    if (!feat.visible || feat.mode !== 'cut') continue;
    for (const m of buildFeatureInstanceMatrices(feat)) {
      const p = new THREE.Vector3().setFromMatrixPosition(m);
      const cy = -p.z;
      const r = feat.kind === 'extrude-circle' || feat.kind === 'extrude-polygon' ? feat.radius : Math.max(feat.width, feat.depth) / 2;
      cutBoxes.push({
        cx: p.x,
        cy,
        radius: r,
        isCircle: feat.kind === 'extrude-circle',
        minX: p.x - feat.width / 2,
        maxX: p.x + feat.width / 2,
        minY: cy - feat.depth / 2,
        maxY: cy + feat.depth / 2,
      });
    }
  }

  const lh = Math.max(0.2, Math.min(2, options.layerHeight || 0.5));
  const maxLayers = 120;
  const rawLayerCount = Math.max(1, Math.ceil(totalH / lh));
  const effectiveLh = rawLayerCount > maxLayers ? totalH / maxLayers : lh;
  const layerCount = Math.min(maxLayers, rawLayerCount);

  const layers: SliceLayer[] = [];
  const pillars = options.includeSupports && overhangReport?.supportPillars ? overhangReport.supportPillars : [];

  for (let li = 0; li < layerCount; li++) {
    const zSlice = bb.min.y + Math.min(totalH - 0.05, li * effectiveLh + effectiveLh * 0.5);
    const segs: Seg2D[] = [];

    for (let t = 0; t < triCount; t++) {
      const i = t * 3;
      v0.fromBufferAttribute(pos, i);
      v1.fromBufferAttribute(pos, i + 1);
      v2.fromBufferAttribute(pos, i + 2);
      const minTy = Math.min(v0.y, v1.y, v2.y);
      const maxTy = Math.max(v0.y, v1.y, v2.y);
      if (zSlice < minTy || zSlice > maxTy) continue;
      const seg = intersectTriWithPlaneY(v0, v1, v2, zSlice);
      if (!seg) continue;

      if (usingBlock) {
        const midX = (seg.ax + seg.bx) / 2;
        const midY = (seg.ay + seg.by) / 2;
        if (!pointInsideBox2D(midX, midY, cropMinX, cropMaxX, cropMinY, cropMaxY)) continue;
      }
      segs.push(seg);
    }

    const chains = chainSegments(segs).map((poly) =>
      poly.map((p) => ({ x: p.x + offsetX, y: p.y + offsetY }))
    );

    // Add hole outlines for any cut cylinders/boxes inside slice bounds
    for (const hole of cutBoxes) {
      if (usingBlock && !pointInsideBox2D(hole.cx, hole.cy, cropMinX, cropMaxX, cropMinY, cropMaxY)) {
        continue;
      }
      if (hole.isCircle && hole.radius) {
        const circle: Array<{ x: number; y: number }> = [];
        const steps = 18;
        for (let k = 0; k <= steps; k++) {
          const a = (k / steps) * Math.PI * 2;
          circle.push({
            x: hole.cx + Math.cos(a) * hole.radius + offsetX,
            y: hole.cy + Math.sin(a) * hole.radius + offsetY,
          });
        }
        chains.push(circle);
      }
    }

    // Add optional simple pillar support rings under overhanging clusters
    const supportPolylines: Array<Array<{ x: number; y: number }>> = [];
    for (const p of pillars) {
      if (zSlice > p.topY - effectiveLh * 0.6) continue;
      const py = -p.z;
      if (usingBlock && !pointInsideBox2D(p.x, py, cropMinX, cropMaxX, cropMinY, cropMaxY)) continue;
      const r = p.radius;
      const ring: Array<{ x: number; y: number }> = [];
      for (let k = 0; k <= 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        ring.push({ x: p.x + Math.cos(a) * r + offsetX, y: py + Math.sin(a) * r + offsetY });
      }
      supportPolylines.push(ring);
    }

    layers.push({
      zMm: +(zSlice - bb.min.y).toFixed(2),
      polylines: chains,
      supportPolylines,
    });
  }

  merged.dispose();

  const lines: string[] = [
    '; St. Joseph 3D — Outline Layer Slicer (GRBL 1.1)',
    `; Size: ${outW} x ${outD} x ${outH} mm | Layers: ${layers.length} (${effectiveLh.toFixed(2)} mm)`,
    options.includeSupports ? `; Simple Pillar Supports: ON (${pillars.length} pillars)` : '; Supports: OFF',
    usingBlock ? `; Split Block: X${options.selectedBlockX + 1} Y${options.selectedBlockY + 1} of ${splitBlocksX}x${splitBlocksY}` : '; Whole Model',
    'G21 ; millimeters',
    'G90 ; absolute positioning',
    `G0 Z${(options.zHopMm + 2).toFixed(2)}`,
    'M5',
  ];

  let totalDist = 0;
  let lastX = 0;
  let lastY = 0;
  const f = Math.max(60, Math.min(2000, Math.round(options.feedRate || 320)));

  layers.forEach((layer, idx) => {
    const zWork = Math.max(0.2, +(idx * effectiveLh + effectiveLh).toFixed(2));
    lines.push(`; LAYER ${idx + 1}/${layers.length} Z=${zWork.toFixed(2)}`);
    if (idx > 0 && options.pauseEachLayer) {
      lines.push('M5');
      lines.push(`G0 Z${(zWork + options.zHopMm).toFixed(2)}`);
      lines.push('M0 ; Press Resume when ready for next layer');
    }

    const emitGroup = (group: Array<Array<{ x: number; y: number }>>, isSupport: boolean) => {
      if (isSupport && group.length > 0) lines.push('; Support pillars');
      for (const poly of group) {
        if (poly.length < 2) continue;
        const p0 = poly[0];
        lines.push(`G0 Z${(zWork + options.zHopMm).toFixed(2)}`);
        lines.push(`G0 X${p0.x.toFixed(2)} Y${p0.y.toFixed(2)}`);
        lines.push(`G1 Z${zWork.toFixed(2)} F${Math.round(f * 0.6)}`);
        if (!options.pauseEachLayer) lines.push('M3 S1000');
        lastX = p0.x;
        lastY = p0.y;
        for (let k = 1; k < poly.length; k++) {
          const p = poly[k];
          totalDist += Math.hypot(p.x - lastX, p.y - lastY);
          lastX = p.x;
          lastY = p.y;
          lines.push(`G1 X${p.x.toFixed(2)} Y${p.y.toFixed(2)} F${f}`);
        }
        if (!options.pauseEachLayer) lines.push('M5');
      }
    };

    emitGroup(layer.supportPolylines, true);
    emitGroup(layer.polylines, false);
  });

  lines.push('M5');
  lines.push(`G0 Z${Math.min(options.bedZ, outH + 4).toFixed(2)}`);
  lines.push('G0 X0 Y0');

  const exceedsBed = outW > options.bedX + 0.2 || outD > options.bedY + 0.2 || outH > options.bedZ + 0.2;
  const estSec = Math.max(5, Math.round((totalDist / f) * 60 + layers.length * 1.5));

  return {
    gcode: lines.join('\n'),
    layers,
    layerCount: layers.length,
    widthMm: outW,
    depthMm: outD,
    heightMm: outH,
    exceedsBed,
    estimatedSeconds: estSec,
    splitBlocksX,
    splitBlocksY,
    warning: exceedsBed
      ? `Part (${outW}×${outD}×${outH} mm) is larger than your ${options.bedX}×${options.bedY}×${options.bedZ} mm bed. Scale it down or use Split Blocks.`
      : null,
  };
}

/**
 * Exports all visible "add" features to a binary STL oriented Z-up for Cura / PrusaSlicer.
 */
export function exportFeaturesToStlBlob(features: CadFeature[]): Blob | null {
  const merged = buildMergedSolidGeometry(features, 'add');
  if (!merged) return null;
  // Convert Three.js Y-up to standard 3D slicer Z-up
  merged.rotateX(Math.PI / 2);
  merged.computeBoundingBox();
  if (merged.boundingBox) {
    merged.translate(0, 0, -merged.boundingBox.min.z);
  }
  const mesh = new THREE.Mesh(merged);
  const exporter = new STLExporter();
  const dataView = exporter.parse(mesh, { binary: true });
  merged.dispose();
  const buffer = dataView instanceof DataView ? dataView.buffer.slice(dataView.byteOffset, dataView.byteOffset + dataView.byteLength) : new TextEncoder().encode(String(dataView)).buffer;
  return new Blob([buffer as ArrayBuffer], { type: 'application/octet-stream' });
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 500);
}

/**
 * Imports .stl, .obj, or .gltf/.glb into a single centered BufferGeometry resting flat on y = 0.
 */
export async function importCadModelFile(
  file: File,
  targetMaxMm = 30
): Promise<{ key: string; geometry: THREE.BufferGeometry; name: string; originalSizeMm: { x: number; y: number; z: number }; autoScaled: boolean }> {
  const lower = file.name.toLowerCase();
  let rawGeo: THREE.BufferGeometry | null = null;

  if (lower.endsWith('.stl')) {
    const buffer = await file.arrayBuffer();
    const loader = new STLLoader();
    rawGeo = loader.parse(buffer);
    // Most STLs are Z-up; rotate into Three Y-up
    rawGeo.rotateX(-Math.PI / 2);
  } else if (lower.endsWith('.obj')) {
    const text = await file.text();
    const loader = new OBJLoader();
    const obj = loader.parse(text);
    const parts: THREE.BufferGeometry[] = [];
    obj.updateMatrixWorld(true);
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const g = normalizeToNonIndexedPositionOnly(mesh.geometry);
        g.applyMatrix4(mesh.matrixWorld);
        parts.push(g);
      }
    });
    if (parts.length === 1) rawGeo = parts[0];
    else if (parts.length > 1) {
      rawGeo = mergeGeometries(parts, false);
      parts.forEach((p) => p.dispose());
    }
  } else if (lower.endsWith('.glb') || lower.endsWith('.gltf')) {
    const buffer = await file.arrayBuffer();
    const loader = new GLTFLoader();
    const gltf = await loader.parseAsync(buffer, '');
    const parts: THREE.BufferGeometry[] = [];
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const g = normalizeToNonIndexedPositionOnly(mesh.geometry);
        g.applyMatrix4(mesh.matrixWorld);
        parts.push(g);
      }
    });
    if (parts.length === 1) rawGeo = parts[0];
    else if (parts.length > 1) {
      rawGeo = mergeGeometries(parts, false);
      parts.forEach((p) => p.dispose());
    }
  } else {
    throw new Error('Please pick a .stl, .obj, .gltf, or .glb 3D model file.');
  }

  if (!rawGeo || !rawGeo.getAttribute('position') || rawGeo.getAttribute('position').count === 0) {
    throw new Error('No 3D mesh triangles were found in that file.');
  }

  rawGeo.computeBoundingBox();
  const bb = rawGeo.boundingBox!;
  const origX = bb.max.x - bb.min.x;
  const origY = bb.max.y - bb.min.y;
  const origZ = bb.max.z - bb.min.z;

  // Center X/Z at 0 and sit bottom flush at Y=0
  rawGeo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);

  // Auto-scale only if huge relative to typical CNC bed (> 4x target) or tiny (< 1 mm)
  const maxDim = Math.max(origX, origY, origZ, 0.001);
  let autoScaled = false;
  if (maxDim > targetMaxMm * 2 || maxDim < 2) {
    const factor = targetMaxMm / maxDim;
    rawGeo.scale(factor, factor, factor);
    autoScaled = true;
  }

  rawGeo.computeVertexNormals();
  const key = createFeatureId('mesh');
  storeImportedGeometry(key, rawGeo);

  return {
    key,
    geometry: rawGeo,
    name: file.name.replace(/\.(stl|obj|gltf|glb)$/i, '').slice(0, 28) || 'Imported Part',
    originalSizeMm: { x: +origX.toFixed(1), y: +origY.toFixed(1), z: +origZ.toFixed(1) },
    autoScaled,
  };
}
