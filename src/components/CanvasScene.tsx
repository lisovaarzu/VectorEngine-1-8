import { useEffect, useRef, useState } from 'react';
import {
  RasterRenderer,
  type LineAlg,
  type RGBA,
} from '../lib/raster/RasterRenderer';

import { Rect } from '../lib/shapes/Rect';
import { Line } from '../lib/shapes/Line';
import { Oval } from '../lib/shapes/Oval';
import { Triangle } from '../lib/shapes/Triangle';
import { QuadraticBezier } from '../lib/shapes/QuadraticBezier';
import { CubicBezier } from '../lib/shapes/CubicBezier';
import { PathBezier } from '../lib/shapes/PathBezier';

import type { Tool } from '../screens/Editor';
import { loadProject, saveProject } from '../lib/projectStorage';

type Point = {
  x: number;
  y: number;
};

export type LayerItem = {
  id: string;
  name: string;
  selected: boolean;
};

export type LayerMoveDirection = 'up' | 'down' | null;

type CanvasSceneProps = {
  projectId: string;
  saveSignal: number;
  tool: Tool;
  onToolChange: (tool: Tool) => void;

  selectedColor: RGBA;
  selectedColorSignal?: number;
  selectedStrokeWidth: number;
  selectedStrokeWidthSignal?: number;
  selectedOpacity: number;
  selectedOpacitySignal?: number;

  deleteSignal: number;
  duplicateSignal?: number;
  addPointSignal?: number;
  removePointSignal?: number;
  undoSignal?: number;
  redoSignal?: number;

  onLayersChange?: (layers: LayerItem[]) => void;
  selectedLayerId?: string | null;
  layerSelectSignal?: number;
  layerMoveSignal?: number;
  layerMoveDirection?: LayerMoveDirection;
};

type EditableShape = {
  id?: string;

  drawRaster(r: RasterRenderer): void;

  hitTest(px: number, py: number): boolean;

  getBounds(): {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
  };

  setBounds?: (
    minX: number,
    minY: number,
    maxX: number,
    maxY: number
  ) => void;

  transform: {
    x: number;
    y: number;
    rotation: number;
    scaleX: number;
    scaleY: number;
  };

  transformPointToDevice(x: number, y: number): Point;

  transformPointToLocal(x: number, y: number): Point;

  getControlPoints?: () => Point[];

  setControlPoint?: (
    index: number,
    pointOrX: Point | number,
    y?: number
  ) => void;

  toJSON?: () => any;

  clone?: () => EditableShape;

  fillStyle?: RGBA;
  strokeStyle?: RGBA;
  strokeWidth?: number;
};

const WORLD_WIDTH = 1400;
const WORLD_HEIGHT = 950;

const orange: RGBA = {
  r: 255,
  g: 140,
  b: 0,
  a: 255,
};

const white: RGBA = {
  r: 255,
  g: 255,
  b: 255,
  a: 255,
};

const black: RGBA = {
  r: 0,
  g: 0,
  b: 0,
  a: 255,
};

const selectBlue: RGBA = {
  r: 220,
  g: 38,
  b: 38,
  a: 255,
};

const handleRed: RGBA = {
  r: 248,
  g: 113,
  b: 113,
  a: 255,
};

function applyBaseData(
  shape: EditableShape,
  data: any
) {
  if (data.id) {
    shape.id = data.id;
  }

  if (data.transform) {
    shape.transform = data.transform;
  }

  if (data.fillStyle) {
    shape.fillStyle = data.fillStyle;
  }

  if (data.strokeStyle) {
    shape.strokeStyle = data.strokeStyle;
  }

  if (data.strokeWidth !== undefined) {
    shape.strokeWidth = data.strokeWidth;
  }
}

function shapeFromJSON(
  data: any
): EditableShape | null {
  let shape: EditableShape | null = null;

  if (data.type === 'rect') {
    shape = new Rect(data.w, data.h);
  }

  if (data.type === 'line') {
    shape = new Line(
      data.x1,
      data.y1,
      data.x2,
      data.y2
    );
  }

  if (data.type === 'oval') {
    shape = new Oval(data.rx, data.ry);
  }

  if (data.type === 'triangle') {
    shape = new Triangle(
      data.x1,
      data.y1,
      data.x2,
      data.y2,
      data.x3,
      data.y3
    );
  }

  if (data.type === 'quadraticBezier') {
    shape = new QuadraticBezier(
      data.x0,
      data.y0,
      data.x1,
      data.y1,
      data.x2,
      data.y2,
      data.steps ?? 40
    );
  }

  if (data.type === 'cubicBezier') {
    shape = new CubicBezier(
      data.x0,
      data.y0,
      data.x1,
      data.y1,
      data.x2,
      data.y2,
      data.x3,
      data.y3,
      data.steps ?? 40
    );
  }

  if (data.type === 'pathBezier') {
    shape = new PathBezier(
      data.points ?? [],
      data.mode ?? 'polyline',
      data.closed ?? false,
      data.steps ?? 40
    );
  }

  if (shape) {
    applyBaseData(shape, data);
  }

  return shape;
}

function createDemoShapes(): EditableShape[] {
  const shapes: EditableShape[] = [];

  const triRed = new Triangle(
    -120,
    -90,
    120,
    -90,
    0,
    110
  );

  triRed.transform.x = 250;
  triRed.transform.y = 200;

  triRed.fillStyle = {
    r: 255,
    g: 0,
    b: 0,
    a: 255,
  };

  triRed.strokeStyle = black;
  triRed.strokeWidth = 2;

  shapes.push(triRed);

  const blueCircle = new Oval(60, 60);

  blueCircle.transform.x = 300;
  blueCircle.transform.y = 180;

  blueCircle.fillStyle = {
    r: 0,
    g: 0,
    b: 255,
    a: 120,
  };

  blueCircle.strokeStyle = black;
  blueCircle.strokeWidth = 2;

  shapes.push(blueCircle);

  const rect = new Rect(140, 100);

  rect.transform.x = 650;
  rect.transform.y = 200;

  rect.fillStyle = {
    r: 255,
    g: 150,
    b: 150,
    a: 255,
  };

  rect.strokeStyle = black;
  rect.strokeWidth = 2;

  shapes.push(rect);

  const oval = new Oval(80, 55);

  oval.transform.x = 1050;
  oval.transform.y = 200;

  oval.fillStyle = {
    r: 100,
    g: 200,
    b: 100,
    a: 255,
  };

  oval.strokeStyle = black;
  oval.strokeWidth = 2;

  shapes.push(oval);

  const line = new Line(
    -120,
    0,
    120,
    0
  );

  line.transform.x = 250;
  line.transform.y = 430;

  line.strokeWidth = 8;

  line.strokeStyle = {
    r: 0,
    g: 200,
    b: 0,
    a: 255,
  };

  shapes.push(line);

  const triYellow = new Triangle(
    -80,
    60,
    80,
    60,
    0,
    -60
  );

  triYellow.transform.x = 650;
  triYellow.transform.y = 430;

  triYellow.fillStyle = {
    r: 255,
    g: 200,
    b: 0,
    a: 255,
  };

  triYellow.strokeStyle = black;
  triYellow.strokeWidth = 2;

  shapes.push(triYellow);

  const quad = new QuadraticBezier(
    -100,
    0,
    0,
    -130,
    100,
    0
  );

  quad.transform.x = 1050;
  quad.transform.y = 430;

  quad.strokeWidth = 1;

  quad.strokeStyle = {
    r: 200,
    g: 0,
    b: 200,
    a: 255,
  };

  shapes.push(quad);

  const cub = new CubicBezier(
    -110,
    0,
    -50,
    -110,
    50,
    110,
    110,
    0
  );

  cub.transform.x = 350;
  cub.transform.y = 650;

  cub.strokeWidth = 1;

  cub.strokeStyle = {
    r: 0,
    g: 80,
    b: 220,
    a: 255,
  };

  shapes.push(cub);

  const path = new PathBezier(
    [
      { x: 0, y: -55 },
      { x: 40, y: -20 },
      { x: 55, y: 25 },
      { x: 20, y: 55 },
      { x: -35, y: 35 },
      { x: -55, y: -20 },
    ],
    'catmull',
    true
  );

  path.transform.x = 900;
  path.transform.y = 650;

  path.strokeWidth = 1;

  path.strokeStyle = {
    r: 255,
    g: 100,
    b: 0,
    a: 255,
  };

  shapes.push(path);

  return shapes;
}


function serializeShape(shape: EditableShape) {
  const base =
    shape.toJSON?.() ?? {};

  return {
    ...base,
    id: shape.id,
    transform: shape.transform,
    fillStyle: shape.fillStyle,
    strokeStyle: shape.strokeStyle,
    strokeWidth: shape.strokeWidth,
  };
}

function getShapeId(
  shape: EditableShape,
  index: number
): string {
  return shape.id ?? `shape_${index}`;
}

function getShapeName(
  shape: EditableShape,
  index: number
): string {
  if (shape instanceof Rect) return `Прямоугольник ${index + 1}`;
  if (shape instanceof Oval) return `Овал ${index + 1}`;
  if (shape instanceof Line) return `Линия ${index + 1}`;
  if (shape instanceof Triangle) return `Треугольник ${index + 1}`;
  if (shape instanceof QuadraticBezier) return `Квадратичная кривая ${index + 1}`;
  if (shape instanceof CubicBezier) return `Кубическая кривая ${index + 1}`;
  if (shape instanceof PathBezier) return `Замкнутый путь ${index + 1}`;

  return `Объект ${index + 1}`;
}


function rgbaToString(color?: RGBA): string {
  if (!color) {
    return 'не задан';
  }

  return `rgba(${color.r}, ${color.g}, ${color.b}, ${(color.a / 255).toFixed(2)})`;
}

function shapeKind(shape: EditableShape): string {
  if (shape instanceof Rect) return 'Прямоугольник';
  if (shape instanceof Oval) return 'Овал';
  if (shape instanceof Line) return 'Линия';
  if (shape instanceof Triangle) return 'Треугольник';
  if (shape instanceof QuadraticBezier) return 'Квадратичная кривая';
  if (shape instanceof CubicBezier) return 'Кубическая кривая';
  if (shape instanceof PathBezier) return 'Замкнутый путь';

  return 'Объект';
}

function setShapeControlPoint(
  shape: EditableShape,
  index: number,
  point: Point
) {
  const fn = shape.setControlPoint as
    | ((index: number, point: Point) => void)
    | ((index: number, x: number, y: number) => void)
    | undefined;

  if (!fn) {
    return;
  }

  if (fn.length >= 3) {
    (fn as (index: number, x: number, y: number) => void).call(
      shape,
      index,
      point.x,
      point.y
    );
  } else {
    (fn as (index: number, point: Point) => void).call(
      shape,
      index,
      point
    );
  }
}

function loadShapes(
  projectId: string
): EditableShape[] {
  const key =
    `vectorengine.project.${projectId}.shapes`;

  const raw = localStorage.getItem(key);

  if (!raw) {
    return createDemoShapes();
  }

  try {
    const parsed = JSON.parse(raw);

    const restored = parsed
      .map((item: any) => shapeFromJSON(item))
      .filter(Boolean) as EditableShape[];

    return restored.length > 0
      ? restored
      : createDemoShapes();
  } catch {
    return createDemoShapes();
  }
}

async function loadProjectShapes(
  projectId: string
): Promise<{ shapes: EditableShape[]; lineAlgorithm?: LineAlg }> {
  const project = await loadProject(projectId);

  if (project && Array.isArray(project.shapes)) {
    const restored = project.shapes
      .map((item: any) => shapeFromJSON(item))
      .filter(Boolean) as EditableShape[];

    return {
      shapes: restored,
      lineAlgorithm:
        project.lineAlgorithm === 'wu' || project.lineAlgorithm === 'bresenham'
          ? project.lineAlgorithm
          : undefined,
    };
  }

  return {
    shapes: loadShapes(projectId),
    lineAlgorithm: undefined,
  };
}

export default function CanvasScene({
  projectId,
  saveSignal,
  tool,
  onToolChange,

  selectedColor,
  selectedColorSignal = 0,
  selectedStrokeWidth,
  selectedStrokeWidthSignal = 0,
  selectedOpacity,
  selectedOpacitySignal = 0,

  deleteSignal,
  duplicateSignal = 0,
  addPointSignal = 0,
  removePointSignal = 0,
  undoSignal = 0,
  redoSignal = 0,

  onLayersChange,
  selectedLayerId,
  layerSelectSignal = 0,
  layerMoveSignal = 0,
  layerMoveDirection = null,
}: CanvasSceneProps) {
  const viewportRef =
    useRef<HTMLDivElement>(null);

  const canvasRef =
    useRef<HTMLCanvasElement>(null);

  const rendererRef =
    useRef<RasterRenderer | null>(null);

  const shapesRef =
    useRef<EditableShape[]>([]);

  const selectedShapeRef =
    useRef<EditableShape | null>(null);

  const selectedShapesRef =
    useRef<EditableShape[]>([]);

  const hoverShapeRef =
    useRef<EditableShape | null>(null);

  const dragRef = useRef<
    | {
        type: 'control';
        shape: EditableShape;
        index: number;
      }
    | {
        type: 'shape';
        shape: EditableShape;
        lastPoint: Point;
      }
    | {
        type: 'resize';
        shape: EditableShape;
        corner: 'nw' | 'ne' | 'se' | 'sw';
        center: Point;
        startBounds: {
          minX: number;
          minY: number;
          maxX: number;
          maxY: number;
        };
        startScaleX: number;
        startScaleY: number;
      }
    | {
        type: 'rotate';
        shape: EditableShape;
        center: Point;
        startAngle: number;
        startRotation: number;
      }
    | {
        type: 'pan';
        lastClientX: number;
        lastClientY: number;
      }
    | null
  >(null);

  const [lineAlg, setLineAlg] =
    useState<LineAlg>('bresenham');

  const [zoom, setZoom] =
    useState(1);

  const [hoverInfo, setHoverInfo] =
    useState<{
      x: number;
      y: number;
      rows: { label: string; value: string }[];
    } | null>(null);

  const deleteHandledRef =
    useRef(0);

  const duplicateHandledRef =
    useRef(0);

  const addPointHandledRef =
    useRef(0);

  const removePointHandledRef =
    useRef(0);

  const undoHandledRef =
    useRef(0);

  const redoHandledRef =
    useRef(0);

  const historyRef =
    useRef<any[][]>([]);

  const redoHistoryRef =
    useRef<any[][]>([]);

  const layerSelectHandledRef =
    useRef(0);

  const layerMoveHandledRef =
    useRef(0);

  const colorHandledRef =
    useRef(0);

  const strokeWidthHandledRef =
    useRef(0);

  const opacityHandledRef =
    useRef(0);

  const getCanvasPoint = (
    event: React.MouseEvent<HTMLCanvasElement>
  ): Point => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return {
        x: 0,
        y: 0,
      };
    }

    const rect =
      canvas.getBoundingClientRect();

    return {
      x:
        (event.clientX - rect.left) *
        (canvas.width / rect.width),

      y:
        (event.clientY - rect.top) *
        (canvas.height / rect.height),
    };
  };


  const makeSnapshot = () =>
    shapesRef.current.map((shape) =>
      serializeShape(shape)
    );

  const restoreSnapshot = (
    snapshot: any[]
  ) => {
    const restored = snapshot
      .map((item: any) => shapeFromJSON(item))
      .filter(Boolean) as EditableShape[];

    shapesRef.current = restored;
    selectedShapeRef.current = null;
    selectedShapesRef.current = [];
    dragRef.current = null;
    emitLayers();
  };

  const pushHistory = () => {
    historyRef.current.push(makeSnapshot());

    if (historyRef.current.length > 80) {
      historyRef.current.shift();
    }

    redoHistoryRef.current = [];
  };

  const undo = () => {
    if (historyRef.current.length === 0) {
      return;
    }

    redoHistoryRef.current.push(makeSnapshot());

    const previous =
      historyRef.current.pop();

    if (previous) {
      restoreSnapshot(previous);
    }
  };

  const redo = () => {
    if (redoHistoryRef.current.length === 0) {
      return;
    }

    historyRef.current.push(makeSnapshot());

    const next =
      redoHistoryRef.current.pop();

    if (next) {
      restoreSnapshot(next);
    }
  };


  const saveCurrentProject = async () => {
    const now = new Date().toISOString();

    const data = shapesRef.current
      .map((shape) => serializeShape(shape))
      .filter(Boolean);

    const existingProject = await loadProject(projectId);

    await saveProject({
      id: projectId,
      name:
        existingProject?.name ??
        `Проект ${projectId}`,
      createdAt:
        existingProject?.createdAt ??
        now,
      updatedAt: now,
      lineAlgorithm: lineAlg,
      shapes: data,
    });

    const legacyKey =
      `vectorengine.project.${projectId}.shapes`;

    localStorage.setItem(
      legacyKey,
      JSON.stringify(data)
    );
  };

  const setSelection = (
    shape: EditableShape | null,
    multi = false
  ) => {
    if (!shape) {
      selectedShapeRef.current = null;
      selectedShapesRef.current = [];
      emitLayers();
      return;
    }

    if (!multi) {
      selectedShapeRef.current = shape;
      selectedShapesRef.current = [shape];
      emitLayers();
      return;
    }

    const exists =
      selectedShapesRef.current.includes(shape);

    if (exists) {
      selectedShapesRef.current =
        selectedShapesRef.current.filter(
          (item) => item !== shape
        );

      selectedShapeRef.current =
        selectedShapesRef.current[
          selectedShapesRef.current.length - 1
        ] ?? null;
    } else {
      selectedShapesRef.current = [
        ...selectedShapesRef.current,
        shape,
      ];

      selectedShapeRef.current = shape;
    }

    emitLayers();
  };

  const getActiveSelection = () => {
    if (selectedShapesRef.current.length > 0) {
      return selectedShapesRef.current;
    }

    return selectedShapeRef.current
      ? [selectedShapeRef.current]
      : [];
  };

  const findControlPoint = (
    p: Point
  ) => {
    const renderer =
      rendererRef.current;

    if (!renderer) {
      return null;
    }

    const threshold =
      10 * renderer.dpr;

    for (
      let s = shapesRef.current.length - 1;
      s >= 0;
      s--
    ) {
      const shape =
        shapesRef.current[s];

      if (
        !shape.getControlPoints ||
        !shape.setControlPoint
      ) {
        continue;
      }

      const controls =
        shape.getControlPoints();

      for (
        let i = 0;
        i < controls.length;
        i++
      ) {
        const device =
          shape.transformPointToDevice(
            controls[i].x,
            controls[i].y
          );

        const dist = Math.hypot(
          p.x - device.x,
          p.y - device.y
        );

        if (dist <= threshold) {
          return {
            shape,
            index: i,
          };
        }
      }
    }

    return null;
  };

  const findShape = (
    p: Point
  ): EditableShape | null => {
    for (
      let i = shapesRef.current.length - 1;
      i >= 0;
      i--
    ) {
      const shape =
        shapesRef.current[i];

      if (shape.hitTest(p.x, p.y)) {
        return shape;
      }
    }

    return null;
  };

  const emitLayers = () => {
    if (!onLayersChange) {
      return;
    }

    const layers = shapesRef.current
      .map((shape, index) => ({
        id: getShapeId(shape, index),
        name: getShapeName(shape, index),
        selected:
          shape === selectedShapeRef.current ||
          selectedShapesRef.current.includes(shape),
      }))
      .reverse();

    onLayersChange(layers);
  };

  const getSelectionBounds = () => {
    const selected =
      getActiveSelection();

    if (selected.length === 0) {
      return null;
    }

    const bounds =
      selected.map((shape) =>
        shape.getBounds()
      );

    return {
      minX: Math.min(
        ...bounds.map((b) => b.minX)
      ),
      minY: Math.min(
        ...bounds.map((b) => b.minY)
      ),
      maxX: Math.max(
        ...bounds.map((b) => b.maxX)
      ),
      maxY: Math.max(
        ...bounds.map((b) => b.maxY)
      ),
    };
  };

  const getResizeHandles = () => {
    const b = getSelectionBounds();

    if (!b) {
      return [];
    }

    return [
      {
        corner: 'nw' as const,
        x: b.minX,
        y: b.minY,
        opposite: {
          x: b.maxX,
          y: b.maxY,
        },
      },
      {
        corner: 'ne' as const,
        x: b.maxX,
        y: b.minY,
        opposite: {
          x: b.minX,
          y: b.maxY,
        },
      },
      {
        corner: 'se' as const,
        x: b.maxX,
        y: b.maxY,
        opposite: {
          x: b.minX,
          y: b.minY,
        },
      },
      {
        corner: 'sw' as const,
        x: b.minX,
        y: b.maxY,
        opposite: {
          x: b.maxX,
          y: b.minY,
        },
      },
    ];
  };

  const getRotateHandle = () => {
    const b = getSelectionBounds();

    if (!b) {
      return null;
    }

    return {
      x: (b.minX + b.maxX) / 2,
      y: b.minY - 38,
      center: {
        x: (b.minX + b.maxX) / 2,
        y: (b.minY + b.maxY) / 2,
      },
    };
  };

  const findResizeHandle = (
    p: Point
  ) => {
    const renderer =
      rendererRef.current;

    const selected =
      selectedShapeRef.current;

    if (!renderer || !selected) {
      return null;
    }

    const threshold =
      11 * renderer.dpr;

    for (const handle of getResizeHandles()) {
      const dist =
        Math.hypot(
          p.x - handle.x,
          p.y - handle.y
        );

      if (dist <= threshold) {
        return {
          shape: selected,
          corner: handle.corner,
          opposite: handle.opposite,
        };
      }
    }

    return null;
  };

  const findRotateHandle = (
    p: Point
  ) => {
    const renderer =
      rendererRef.current;

    const selected =
      selectedShapeRef.current;

    const handle =
      getRotateHandle();

    if (!renderer || !selected || !handle) {
      return null;
    }

    const threshold =
      13 * renderer.dpr;

    const dist =
      Math.hypot(
        p.x - handle.x,
        p.y - handle.y
      );

    if (dist > threshold) {
      return null;
    }

    return {
      shape: selected,
      center: handle.center,
      startAngle: Math.atan2(
        p.y - handle.center.y,
        p.x - handle.center.x
      ),
      startRotation: selected.transform.rotation,
    };
  };

  const resizeShapeFromCorner = (
    shape: EditableShape,
    center: Point,
    current: Point,
    startBounds: {
      minX: number;
      minY: number;
      maxX: number;
      maxY: number;
    },
    startScaleX: number,
    startScaleY: number
  ) => {
    const minSize = 28;

    const startHalfW = Math.max(
      minSize / 2,
      (startBounds.maxX - startBounds.minX) / 2
    );

    const startHalfH = Math.max(
      minSize / 2,
      (startBounds.maxY - startBounds.minY) / 2
    );

    const currentHalfW = Math.max(
      minSize / 2,
      Math.abs(current.x - center.x)
    );

    const currentHalfH = Math.max(
      minSize / 2,
      Math.abs(current.y - center.y)
    );

    const nextScaleX = startScaleX * (currentHalfW / startHalfW);
    const nextScaleY = startScaleY * (currentHalfH / startHalfH);

    shape.transform.scaleX = Math.max(
      0.08,
      Math.min(12, nextScaleX)
    );

    shape.transform.scaleY = Math.max(
      0.08,
      Math.min(12, nextScaleY)
    );
  };

  const duplicateSelected = () => {
    const selected =
      getActiveSelection();

    if (selected.length === 0) {
      return;
    }

    pushHistory();

    const duplicates: EditableShape[] = [];

    for (const shape of selected) {
      const data =
        serializeShape(shape);

      const duplicate =
        shapeFromJSON(data);

      if (!duplicate) {
        continue;
      }

      duplicate.id =
        `${data.id ?? 'shape'}_copy_${Date.now()}_${duplicates.length}`;

      duplicate.transform = {
        ...duplicate.transform,
        x: duplicate.transform.x + 28,
        y: duplicate.transform.y + 28,
      };

      shapesRef.current.push(duplicate);
      duplicates.push(duplicate);
    }

    selectedShapesRef.current =
      duplicates;

    selectedShapeRef.current =
      duplicates[duplicates.length - 1] ?? null;

    emitLayers();
  };

  const addPointToSelectedPath = () => {
    const selected =
      selectedShapeRef.current as any;

    if (!(selected instanceof PathBezier)) {
      return;
    }

    pushHistory();

    const b =
      selected.getBounds();

    const local =
      selected.transformPointToLocal(
        (b.minX + b.maxX) / 2,
        b.maxY + 30
      );

    selected.addPointLocal?.(
      local.x,
      local.y
    );

    emitLayers();
  };

  const removePointFromSelectedPath = () => {
    const selected =
      selectedShapeRef.current as any;

    if (!(selected instanceof PathBezier)) {
      return;
    }

    const controls =
      selected.getControlPoints?.() ?? [];

    if (controls.length <= 3) {
      return;
    }

    pushHistory();

    selected.removePoint?.(
      controls.length - 1
    );

    emitLayers();
  };


  const buildHoverRows = (
    shape: EditableShape,
    p: Point
  ) => {
    const index = shapesRef.current.indexOf(shape);
    const b = shape.getBounds();
    const local = shape.transformPointToLocal(p.x, p.y);

    return [
      {
        label: 'Тип',
        value: shapeKind(shape),
      },
      {
        label: 'Слой',
        value: `${index + 1}`,
      },
      {
        label: 'ID',
        value: getShapeId(shape, index),
      },
      {
        label: 'Позиция',
        value: `x: ${shape.transform.x.toFixed(1)}, y: ${shape.transform.y.toFixed(1)}`,
      },
      {
        label: 'Локальная точка',
        value: `x: ${local.x.toFixed(1)}, y: ${local.y.toFixed(1)}`,
      },
      {
        label: 'Размер bounds',
        value: `${(b.maxX - b.minX).toFixed(1)} × ${(b.maxY - b.minY).toFixed(1)}`,
      },
      {
        label: 'Поворот',
        value: `${((shape.transform.rotation * 180) / Math.PI).toFixed(1)}°`,
      },
      {
        label: 'Масштаб',
        value: `x: ${shape.transform.scaleX.toFixed(2)}, y: ${shape.transform.scaleY.toFixed(2)}`,
      },
      {
        label: 'Заливка',
        value: rgbaToString(shape.fillStyle),
      },
      {
        label: 'Обводка',
        value: rgbaToString(shape.strokeStyle),
      },
      {
        label: 'Толщина',
        value: `${shape.strokeWidth ?? 0}`,
      },
    ];
  };

  const drawControlPoints = (
    r: RasterRenderer
  ) => {
    const radius = 5 * r.dpr;

    const selected =
      selectedShapeRef.current;

    if (!selected || !selected.getControlPoints) {
      return;
    }

    for (const pt of selected.getControlPoints()) {
      const device =
        selected.transformPointToDevice(
          pt.x,
          pt.y
        );

      r.fillCircle(
        device.x,
        device.y,
        radius + 2,
        white
      );

      r.fillCircle(
        device.x,
        device.y,
        radius,
        orange
      );
    }
  };

  const drawHover = (
    r: RasterRenderer
  ) => {
    const hover =
      hoverShapeRef.current;

    if (!hover || hover === selectedShapeRef.current) {
      return;
    }

    const b =
      hover.getBounds();

    r.strokePolygon(
      [
        { x: b.minX, y: b.minY },
        { x: b.maxX, y: b.minY },
        { x: b.maxX, y: b.maxY },
        { x: b.minX, y: b.maxY },
      ],
      {
        r: 127,
        g: 29,
        b: 29,
        a: 180,
      },
      1 * r.dpr
    );
  };

  const drawSelection = (
    r: RasterRenderer
  ) => {
    const selectedItems =
      getActiveSelection();

    if (selectedItems.length === 0) {
      return;
    }

    for (const item of selectedItems) {
      const itemBounds =
        item.getBounds();

      r.strokePolygon(
        [
          {
            x: itemBounds.minX,
            y: itemBounds.minY,
          },

          {
            x: itemBounds.maxX,
            y: itemBounds.minY,
          },

          {
            x: itemBounds.maxX,
            y: itemBounds.maxY,
          },

          {
            x: itemBounds.minX,
            y: itemBounds.maxY,
          },
        ],

        selectBlue,

        2 * r.dpr
      );
    }

    const selected =
      selectedShapeRef.current;

    if (!selected) {
      return;
    }

    const b =
      selected.getBounds();

    const handleRadius =
      6 * r.dpr;

    for (const handle of getResizeHandles()) {
      r.fillCircle(
        handle.x,
        handle.y,
        handleRadius + 2,
        white
      );

      r.fillCircle(
        handle.x,
        handle.y,
        handleRadius,
        handleRed
      );
    }

    const rotateHandle =
      getRotateHandle();

    if (rotateHandle) {
      r.strokeLine(
        (b.minX + b.maxX) / 2,
        b.minY,
        rotateHandle.x,
        rotateHandle.y,
        selectBlue,
        1 * r.dpr
      );

      r.fillCircle(
        rotateHandle.x,
        rotateHandle.y,
        handleRadius + 3,
        white
      );

      r.fillCircle(
        rotateHandle.x,
        rotateHandle.y,
        handleRadius + 1,
        selectBlue
      );
    }
  };

  const createRectAt = (
    p: Point
  ) => {
    const rect = new Rect(
      140,
      100
    );

    rect.transform.x = p.x;
    rect.transform.y = p.y;

    rect.fillStyle = {
      r: 255,
      g: 150,
      b: 150,
      a: 255,
    };

    rect.strokeStyle = black;
    rect.strokeWidth = 2;

    pushHistory();

    shapesRef.current.push(rect);

    setSelection(rect);
  };

  const createOvalAt = (
    p: Point
  ) => {
    const oval = new Oval(
      70,
      50
    );

    oval.transform.x = p.x;
    oval.transform.y = p.y;

    oval.fillStyle = {
      r: 100,
      g: 200,
      b: 100,
      a: 255,
    };

    oval.strokeStyle = black;
    oval.strokeWidth = 2;

    pushHistory();

    shapesRef.current.push(oval);

    setSelection(oval);
  };

  const createLineAt = (
    p: Point
  ) => {
    const line = new Line(
      -100,
      0,
      100,
      0
    );

    line.transform.x = p.x;
    line.transform.y = p.y;

    line.strokeStyle = {
      r: 255,
      g: 120,
      b: 120,
      a: 255,
    };

    line.strokeWidth = 4;

    pushHistory();

    shapesRef.current.push(line);

    setSelection(line);
  };

  const createTriangleAt = (
    p: Point
  ) => {
    const tri = new Triangle(
      -70,
      60,
      70,
      60,
      0,
      -70
    );

    tri.transform.x = p.x;
    tri.transform.y = p.y;

    tri.fillStyle = {
      r: 120,
      g: 160,
      b: 255,
      a: 180,
    };

    tri.strokeStyle = black;
    tri.strokeWidth = 2;

    pushHistory();

    shapesRef.current.push(tri);

    setSelection(tri);
  };

  const createQuadraticAt = (
    p: Point
  ) => {
    const quad =
      new QuadraticBezier(
        -100,
        0,
        0,
        -120,
        100,
        0
      );

    quad.transform.x = p.x;
    quad.transform.y = p.y;

    quad.strokeStyle = {
      r: 255,
      g: 120,
      b: 200,
      a: 255,
    };

    quad.strokeWidth = 2;

    pushHistory();

    shapesRef.current.push(quad);

    setSelection(quad);
  };

  const createCubicAt = (
    p: Point
  ) => {
    const cubic =
      new CubicBezier(
        -120,
        0,
        -50,
        -120,
        50,
        120,
        120,
        0
      );

    cubic.transform.x = p.x;
    cubic.transform.y = p.y;

    cubic.strokeStyle = {
      r: 120,
      g: 200,
      b: 255,
      a: 255,
    };

    cubic.strokeWidth = 2;

    pushHistory();

    shapesRef.current.push(cubic);

    setSelection(cubic);
  };

  const createPathAt = (
    p: Point
  ) => {
    const path =
      new PathBezier(
        [
          { x: 0, y: -60 },
          { x: 50, y: -20 },
          { x: 60, y: 30 },
          { x: 20, y: 60 },
          { x: -40, y: 40 },
          { x: -60, y: -20 },
        ],
        'catmull',
        true
      );

    path.transform.x = p.x;
    path.transform.y = p.y;

    path.strokeStyle = {
      r: 255,
      g: 170,
      b: 80,
      a: 255,
    };

    path.strokeWidth = 2;

    pushHistory();

    shapesRef.current.push(path);

    setSelection(path);
  };

  const handleWheel = (
    event: React.WheelEvent<HTMLDivElement>
  ) => {
    if (dragRef.current) {
      event.preventDefault();
      return;
    }

    if (!event.ctrlKey) {
      return;
    }

    event.preventDefault();

    const viewport =
      viewportRef.current;

    if (!viewport) {
      return;
    }

    const rect =
      viewport.getBoundingClientRect();

    const mouseX =
      event.clientX -
      rect.left +
      viewport.scrollLeft;

    const mouseY =
      event.clientY -
      rect.top +
      viewport.scrollTop;

    const oldZoom = zoom;

    const delta = Math.max(
      -35,
      Math.min(35, event.deltaY)
    );

    const factor = Math.exp(-delta * 0.0009);

    const nextZoom = Math.max(
      0.5,
      Math.min(
        3,
        Math.round(oldZoom * factor * 1000) / 1000
      )
    );

    if (Math.abs(nextZoom - oldZoom) < 0.001) {
      return;
    }

    const ratio =
      nextZoom / oldZoom;

    setZoom(nextZoom);

    requestAnimationFrame(() => {
      viewport.scrollLeft =
        mouseX * ratio -
        (event.clientX - rect.left);

      viewport.scrollTop =
        mouseY * ratio -
        (event.clientY - rect.top);
    });
  };

  useEffect(() => {
    const canvas =
      canvasRef.current;

    if (!canvas) {
      return;
    }

    const renderer =
      new RasterRenderer(canvas);

    renderer.setLineAlgorithm(
      lineAlg
    );

    rendererRef.current =
      renderer;

    let cancelled = false;

    shapesRef.current =
      [];

    selectedShapeRef.current =
      null;

    selectedShapesRef.current =
      [];

    historyRef.current =
      [];

    redoHistoryRef.current =
      [];

    emitLayers();

    const loadScene = async () => {
      const loaded = await loadProjectShapes(projectId);

      if (cancelled) {
        return;
      }

      shapesRef.current =
        loaded.shapes;

      if (loaded.lineAlgorithm) {
        setLineAlg(loaded.lineAlgorithm);
        renderer.setLineAlgorithm(loaded.lineAlgorithm);
      }

      selectedShapeRef.current =
        null;

      selectedShapesRef.current =
        [];

      historyRef.current =
        [];

      redoHistoryRef.current =
        [];

      emitLayers();
    };

    void loadScene();

    const resizeObserver =
      new ResizeObserver(() =>
        renderer.resize()
      );

    resizeObserver.observe(canvas);

    let raf = 0;

    const frame = () => {
      const r =
        rendererRef.current;

      if (r) {
        r.beginFrame(true);

        for (const shape of shapesRef.current) {
          shape.drawRaster(r);
        }

        drawHover(r);

        drawSelection(r);

        drawControlPoints(r);

        r.commit();
      }

      raf =
        requestAnimationFrame(
          frame
        );
    };

    raf =
      requestAnimationFrame(
        frame
      );

    return () => {
      cancelled = true;

      cancelAnimationFrame(raf);

      resizeObserver.disconnect();

      renderer.dispose();
    };
  }, [projectId]);

  useEffect(() => {
    rendererRef.current?.setLineAlgorithm(
      lineAlg
    );
  }, [lineAlg]);

  useEffect(() => {
    if (selectedColorSignal === 0) {
      return;
    }

    if (
      colorHandledRef.current ===
      selectedColorSignal
    ) {
      return;
    }

    colorHandledRef.current =
      selectedColorSignal;

    const selected =
      selectedShapeRef.current;

    if (!selected) {
      return;
    }

    pushHistory();

    const colorWithOpacity = {
      ...selectedColor,
      a:
        selected.fillStyle?.a ??
        selected.strokeStyle?.a ??
        255,
    };

    if (selected.strokeStyle) {
      selected.strokeStyle =
        colorWithOpacity;
    }

    if (selected.fillStyle) {
      selected.fillStyle =
        colorWithOpacity;
    }
  }, [selectedColorSignal]);

  useEffect(() => {
    if (selectedStrokeWidthSignal === 0) {
      return;
    }

    if (
      strokeWidthHandledRef.current ===
      selectedStrokeWidthSignal
    ) {
      return;
    }

    strokeWidthHandledRef.current =
      selectedStrokeWidthSignal;

    const selected =
      selectedShapeRef.current;

    if (!selected) {
      return;
    }

    pushHistory();

    if (
      selected.strokeWidth !==
      undefined
    ) {
      selected.strokeWidth =
        selectedStrokeWidth;
    }
  }, [selectedStrokeWidthSignal]);

  useEffect(() => {
    if (selectedOpacitySignal === 0) {
      return;
    }

    if (
      opacityHandledRef.current ===
      selectedOpacitySignal
    ) {
      return;
    }

    opacityHandledRef.current =
      selectedOpacitySignal;

    const selected =
      selectedShapeRef.current;

    if (!selected) {
      return;
    }

    pushHistory();

    const alpha =
      Math.round(
        255 * selectedOpacity
      );

    if (selected.strokeStyle) {
      selected.strokeStyle = {
        ...selected.strokeStyle,
        a: alpha,
      };
    }

    if (selected.fillStyle) {
      selected.fillStyle = {
        ...selected.fillStyle,
        a: alpha,
      };
    }
  }, [selectedOpacitySignal]);

  useEffect(() => {
    if (deleteSignal === 0) {
      return;
    }

    if (
      deleteHandledRef.current ===
      deleteSignal
    ) {
      return;
    }

    deleteHandledRef.current =
      deleteSignal;

    const selected =
      getActiveSelection();

    if (selected.length === 0) {
      return;
    }

    pushHistory();

    shapesRef.current =
      shapesRef.current.filter(
        (shape) =>
          !selected.includes(shape)
      );

    selectedShapeRef.current =
      null;

    selectedShapesRef.current =
      [];

    dragRef.current =
      null;

    emitLayers();
  }, [deleteSignal]);

  useEffect(() => {
    if (duplicateSignal === 0) {
      return;
    }

    if (
      duplicateHandledRef.current ===
      duplicateSignal
    ) {
      return;
    }

    duplicateHandledRef.current =
      duplicateSignal;

    duplicateSelected();
  }, [duplicateSignal]);

  useEffect(() => {
    if (addPointSignal === 0) {
      return;
    }

    if (
      addPointHandledRef.current ===
      addPointSignal
    ) {
      return;
    }

    addPointHandledRef.current =
      addPointSignal;

    addPointToSelectedPath();
  }, [addPointSignal]);

  useEffect(() => {
    if (removePointSignal === 0) {
      return;
    }

    if (
      removePointHandledRef.current ===
      removePointSignal
    ) {
      return;
    }

    removePointHandledRef.current =
      removePointSignal;

    removePointFromSelectedPath();
  }, [removePointSignal]);

  useEffect(() => {
    if (undoSignal === 0) {
      return;
    }

    if (
      undoHandledRef.current ===
      undoSignal
    ) {
      return;
    }

    undoHandledRef.current =
      undoSignal;

    undo();
  }, [undoSignal]);

  useEffect(() => {
    if (redoSignal === 0) {
      return;
    }

    if (
      redoHandledRef.current ===
      redoSignal
    ) {
      return;
    }

    redoHandledRef.current =
      redoSignal;

    redo();
  }, [redoSignal]);

  useEffect(() => {
    if (layerSelectSignal === 0) {
      return;
    }

    if (
      layerSelectHandledRef.current ===
      layerSelectSignal
    ) {
      return;
    }

    layerSelectHandledRef.current =
      layerSelectSignal;

    if (!selectedLayerId) {
      setSelection(null);
      return;
    }

    const selected =
      shapesRef.current.find(
        (shape, index) =>
          getShapeId(shape, index) ===
          selectedLayerId
      ) ?? null;

    setSelection(selected);
  }, [layerSelectSignal, selectedLayerId]);

  useEffect(() => {
    if (layerMoveSignal === 0) {
      return;
    }

    if (
      layerMoveHandledRef.current ===
      layerMoveSignal
    ) {
      return;
    }

    layerMoveHandledRef.current =
      layerMoveSignal;

    const selected =
      selectedShapeRef.current;

    if (!selected || !layerMoveDirection) {
      return;
    }

    const index =
      shapesRef.current.indexOf(selected);

    if (index < 0) {
      return;
    }

    const nextIndex =
      layerMoveDirection === 'up'
        ? Math.min(
            shapesRef.current.length - 1,
            index + 1
          )
        : Math.max(
            0,
            index - 1
          );

    if (nextIndex === index) {
      return;
    }

    pushHistory();

    const copy =
      [...shapesRef.current];

    const [item] =
      copy.splice(index, 1);

    copy.splice(
      nextIndex,
      0,
      item
    );

    shapesRef.current =
      copy;

    setSelection(item);
  }, [layerMoveSignal, layerMoveDirection]);

  useEffect(() => {
    const handleKeyDown =
      (event: KeyboardEvent) => {
        if (
          (event.ctrlKey || event.metaKey) &&
          event.key.toLowerCase() === 's'
        ) {
          event.preventDefault();

          void saveCurrentProject();

          return;
        }

        if (
          (event.ctrlKey || event.metaKey) &&
          event.key.toLowerCase() === 'z'
        ) {
          event.preventDefault();
          undo();
          return;
        }

        if (
          (event.ctrlKey || event.metaKey) &&
          event.key.toLowerCase() === 'y'
        ) {
          event.preventDefault();
          redo();
          return;
        }

        if (
          (event.ctrlKey || event.metaKey) &&
          event.key.toLowerCase() === 'd'
        ) {
          event.preventDefault();
          duplicateSelected();
          return;
        }

        const target = event.target as HTMLElement | null;
        const isTyping =
          target?.tagName === 'INPUT' ||
          target?.tagName === 'TEXTAREA' ||
          target?.tagName === 'SELECT' ||
          target?.isContentEditable;

        if (!isTyping && event.key.toLowerCase() === 'z') {
          event.preventDefault();
          undo();
          return;
        }

        if (!isTyping && event.key.toLowerCase() === 'r') {
          event.preventDefault();
          redo();
          return;
        }

        if (
          event.key !== 'Delete' &&
          event.key !== 'Backspace'
        ) {
          return;
        }

        const selected =
          getActiveSelection();

        if (selected.length === 0) {
          return;
        }

        pushHistory();

        shapesRef.current =
          shapesRef.current.filter(
            (shape) =>
              !selected.includes(shape)
          );

        selectedShapeRef.current =
          null;

        selectedShapesRef.current =
          [];

        dragRef.current =
          null;

        emitLayers();
      };

    window.addEventListener(
      'keydown',
      handleKeyDown
    );

    return () => {
      window.removeEventListener(
        'keydown',
        handleKeyDown
      );
    };
  }, [projectId]);

  useEffect(() => {
    if (saveSignal === 0) {
      return;
    }

    void saveCurrentProject();
  }, [saveSignal, projectId]);

  const handleMouseDown = (
    event: React.MouseEvent<HTMLCanvasElement>
  ) => {
    const p =
      getCanvasPoint(event);

    if (event.shiftKey || event.button === 1) {
      dragRef.current = {
        type: 'pan',
        lastClientX: event.clientX,
        lastClientY: event.clientY,
      };

      return;
    }

    if (tool === 'rect') {
      createRectAt(p);

      onToolChange('select');

      return;
    }

    if (tool === 'oval') {
      createOvalAt(p);

      onToolChange('select');

      return;
    }

    if (tool === 'line') {
      createLineAt(p);

      onToolChange('select');

      return;
    }

    if (tool === 'triangle') {
      createTriangleAt(p);

      onToolChange('select');

      return;
    }

    if (tool === 'quadratic') {
      createQuadraticAt(p);

      onToolChange('select');

      return;
    }

    if (tool === 'cubic') {
      createCubicAt(p);

      onToolChange('select');

      return;
    }

    if (tool === 'path') {
      createPathAt(p);

      onToolChange('select');

      return;
    }

    const rotateHandle =
      findRotateHandle(p);

    if (rotateHandle) {
      pushHistory();

      dragRef.current = {
        type: 'rotate',
        shape: rotateHandle.shape,
        center: rotateHandle.center,
        startAngle: rotateHandle.startAngle,
        startRotation: rotateHandle.startRotation,
      };

      return;
    }

    const resizeHandle =
      findResizeHandle(p);

    if (resizeHandle) {
      pushHistory();
      setHoverInfo(null);

      const startBounds = resizeHandle.shape.getBounds();

      dragRef.current = {
        type: 'resize',
        shape: resizeHandle.shape,
        corner: resizeHandle.corner,
        center: {
          x: (startBounds.minX + startBounds.maxX) / 2,
          y: (startBounds.minY + startBounds.maxY) / 2,
        },
        startBounds,
        startScaleX: resizeHandle.shape.transform.scaleX,
        startScaleY: resizeHandle.shape.transform.scaleY,
      };

      return;
    }

    const control =
      findControlPoint(p);

    if (control) {
      pushHistory();

      setSelection(control.shape);

      dragRef.current = {
        type: 'control',
        shape: control.shape,
        index: control.index,
      };

      return;
    }

    const shape =
      findShape(p);

    if (shape) {
      const multi =
        event.ctrlKey || event.metaKey;

      setSelection(shape, multi);

      if (!multi) {
        pushHistory();

        dragRef.current = {
          type: 'shape',
          shape,
          lastPoint: p,
        };
      }

      return;
    }

    setSelection(null);

    hoverShapeRef.current =
      null;

    dragRef.current = null;
  };

  const handleMouseMove = (
    event: React.MouseEvent<HTMLCanvasElement>
  ) => {
    const drag =
      dragRef.current;

    const devicePoint =
      getCanvasPoint(event);

    if (!drag) {
      const hoverShape = findShape(devicePoint);

      hoverShapeRef.current =
        hoverShape;

      if (hoverShape) {
        setHoverInfo({
          x: event.clientX + 16,
          y: event.clientY + 16,
          rows: buildHoverRows(hoverShape, devicePoint),
        });
      } else {
        setHoverInfo(null);
      }

      return;
    }

    setHoverInfo(null);

    if (drag.type === 'pan') {
      const viewport =
        viewportRef.current;

      if (!viewport) {
        return;
      }

      viewport.scrollLeft -=
        event.clientX - drag.lastClientX;

      viewport.scrollTop -=
        event.clientY - drag.lastClientY;

      drag.lastClientX =
        event.clientX;

      drag.lastClientY =
        event.clientY;

      return;
    }

    if (drag.type === 'control') {
      const localPoint =
        drag.shape.transformPointToLocal(
          devicePoint.x,
          devicePoint.y
        );

      setShapeControlPoint(
        drag.shape,
        drag.index,
        localPoint
      );

      emitLayers();

      return;
    }

    if (drag.type === 'resize') {
      resizeShapeFromCorner(
        drag.shape,
        drag.center,
        devicePoint,
        drag.startBounds,
        drag.startScaleX,
        drag.startScaleY
      );

      emitLayers();

      return;
    }

    if (drag.type === 'rotate') {
      const angle =
        Math.atan2(
          devicePoint.y - drag.center.y,
          devicePoint.x - drag.center.x
        );

      drag.shape.transform.rotation =
        drag.startRotation +
        angle -
        drag.startAngle;

      emitLayers();

      return;
    }

    if (drag.type === 'shape') {
      const dx =
        devicePoint.x -
        drag.lastPoint.x;

      const dy =
        devicePoint.y -
        drag.lastPoint.y;

      const selected =
        getActiveSelection();

      const moving =
        selected.includes(drag.shape)
          ? selected
          : [drag.shape];

      for (const shape of moving) {
        shape.transform.x += dx;
        shape.transform.y += dy;
      }

      drag.lastPoint =
        devicePoint;

      emitLayers();
    }
  };

  const handleMouseUp = () => {
    dragRef.current = null;
  };

  return (
    <div className="w-full h-full min-h-0 flex flex-col bg-zinc-950">
      <div className="p-2 bg-black/60 border-b border-red-900/60 flex items-center gap-2 shrink-0">
        <button
          onClick={() =>
            setLineAlg('bresenham')
          }
          className={`px-3 py-1 rounded-xl transition-all ${
            lineAlg === 'bresenham'
              ? 'bg-red-700 text-white shadow-lg shadow-red-950/50'
              : 'bg-zinc-900 text-red-100 hover:bg-red-950 hover:text-red-300'
          }`}
        >
          Bresenham
        </button>

        <button
          onClick={() =>
            setLineAlg('wu')
          }
          className={`px-3 py-1 rounded-xl transition-all ${
            lineAlg === 'wu'
              ? 'bg-red-700 text-white shadow-lg shadow-red-950/50'
              : 'bg-zinc-900 text-red-100 hover:bg-red-950 hover:text-red-300'
          }`}
        >
          Wu
        </button>

        <div className="w-px h-6 bg-red-900/60 mx-2" />

        <button
          onClick={() =>
            setZoom((z) =>
              Math.max(
                0.5,
                z - 0.1
              )
            )
          }
          className="px-3 py-1 rounded-xl bg-zinc-900 text-red-100 hover:bg-red-950 hover:text-red-300 transition-all"
        >
          -
        </button>

        <span className="text-sm text-red-100 w-14 text-center">
          {Math.round(
            zoom * 100
          )}
          %
        </span>

        <button
          onClick={() =>
            setZoom((z) =>
              Math.min(
                3,
                z + 0.1
              )
            )
          }
          className="px-3 py-1 rounded-xl bg-zinc-900 text-red-100 hover:bg-red-950 hover:text-red-300 transition-all"
        >
          +
        </button>

        <span className="ml-4 text-sm text-red-200/80">
          Оранжевые точки можно двигать мышкой.
          Ctrl + колесо — масштаб.
        </span>
      </div>

      <div
        ref={viewportRef}
        className="flex-1 min-h-0 overflow-auto bg-gradient-to-br from-zinc-950 via-red-950/30 to-black"
        onWheel={handleWheel}
      >
        <div
          className="relative m-4"
          style={{
            width:
              WORLD_WIDTH * zoom,

            height:
              WORLD_HEIGHT *
              zoom,
          }}
        >
          <canvas
            ref={canvasRef}
            width={WORLD_WIDTH}
            height={WORLD_HEIGHT}
            className="absolute left-0 top-0 cursor-crosshair bg-zinc-950 rounded-xl border border-red-900/60"
            style={{
              width: WORLD_WIDTH,

              height:
                WORLD_HEIGHT,

              transform: `scale(${zoom})`,

              transformOrigin:
                'top left',

              boxShadow:
                '0 0 40px rgba(127, 29, 29, 0.35)',
            }}
            onMouseDown={
              handleMouseDown
            }
            onMouseMove={
              handleMouseMove
            }
            onMouseUp={
              handleMouseUp
            }
            onMouseLeave={() => {
              handleMouseUp();
            }}
          />
        </div>
      </div>

      {hoverInfo && (
        <div className="pointer-events-auto fixed bottom-6 right-6 z-50 max-h-[60vh] w-96 overflow-y-auto rounded-2xl border border-red-800/70 bg-black/90 p-4 text-left text-xs text-red-50 shadow-2xl shadow-red-950/70 backdrop-blur">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="text-sm font-semibold text-red-200">
              Информация об объекте
            </div>

            <button
              onClick={() => setHoverInfo(null)}
              className="rounded-lg border border-red-900/60 px-2 py-1 text-[11px] text-red-200 hover:bg-red-950/60"
            >
              Скрыть
            </button>
          </div>

          <div className="space-y-1.5">
            {hoverInfo.rows.map((row) => (
              <div
                key={row.label}
                className="grid grid-cols-[110px_1fr] gap-2 rounded-lg bg-red-950/20 px-2 py-1.5"
              >
                <span className="text-red-300/80">
                  {row.label}
                </span>

                <span className="break-words text-red-50">
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}