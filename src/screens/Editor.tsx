import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  MousePointer,
  Square,
  Circle,
  Minus,
  Triangle,
  Trash2,
  MoveUp,
  MoveDown,
  Spline,
  Copy,
  Plus,
  Undo2,
  Redo2,
  Check,
  FileDown,
} from 'lucide-react';

import CanvasScene from '../components/CanvasScene';
import type {
  LayerItem,
  LayerMoveDirection,
} from '../components/CanvasScene';
import type { RGBA } from '../lib/raster/RasterRenderer';

import {
  exportProjectToFile,
  loadProject,
  saveProject,
} from '../lib/projectStorage';

export type Tool =
  | 'select'
  | 'rect'
  | 'oval'
  | 'line'
  | 'triangle'
  | 'quadratic'
  | 'cubic'
  | 'path';

function hexToRGBA(hex: string): RGBA {
  const clean = hex.replace('#', '');

  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
    a: 255,
  };
}

function formatDate(value: string) {
  if (!value) return '—';

  try {
    return new Date(value).toLocaleString();
  } catch {
    return value;
  }
}

function createFallbackProjectName(projectId: string) {
  if (!projectId || projectId === '0') {
    return 'Новый проект';
  }

  return `Проект ${projectId}`;
}

export default function Editor() {
  const { id } = useParams();
  const navigate = useNavigate();

  const projectId = id ?? '0';

  const [projectName, setProjectName] = useState(
    createFallbackProjectName(projectId)
  );

  const [createdAt, setCreatedAt] = useState('');
  const [updatedAt, setUpdatedAt] = useState('');
  const [isProjectLoading, setIsProjectLoading] = useState(true);
  const [saveMessage, setSaveMessage] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  const [tool, setTool] = useState<Tool>('select');
  const [saveSignal, setSaveSignal] = useState(0);
  const [deleteSignal, setDeleteSignal] = useState(0);
  const [duplicateSignal, setDuplicateSignal] = useState(0);
  const [addPointSignal, setAddPointSignal] = useState(0);
  const [removePointSignal, setRemovePointSignal] = useState(0);
  const [undoSignal, setUndoSignal] = useState(0);
  const [redoSignal, setRedoSignal] = useState(0);
  const [colorSignal, setColorSignal] = useState(0);
  const [strokeWidthSignal, setStrokeWidthSignal] = useState(0);
  const [opacitySignal, setOpacitySignal] = useState(0);

  const [layers, setLayers] = useState<LayerItem[]>([]);

  const [selectedLayerId, setSelectedLayerId] = useState<
    string | null
  >(null);

  const [layerSelectSignal, setLayerSelectSignal] = useState(0);
  const [layerMoveSignal, setLayerMoveSignal] = useState(0);

  const [layerMoveDirection, setLayerMoveDirection] =
    useState<LayerMoveDirection>(null);

  const [selectedColorHex, setSelectedColorHex] =
    useState('#dc2626');

  const [selectedStrokeWidth, setSelectedStrokeWidth] =
    useState(4);

  const [selectedOpacity, setSelectedOpacity] =
    useState(1);

  useEffect(() => {
    let cancelled = false;

    const loadCurrentProject = async () => {
      setIsProjectLoading(true);

      const existingProject = await loadProject(projectId);

      if (cancelled) return;

      if (existingProject) {
        setProjectName(
          existingProject.name ||
            createFallbackProjectName(projectId)
        );

        setCreatedAt(existingProject.createdAt || '');
        setUpdatedAt(existingProject.updatedAt || '');
      } else {
        const now = new Date().toISOString();

        const createdProject = await saveProject({
          id: projectId,
          name: createFallbackProjectName(projectId),
          createdAt: now,
          updatedAt: now,
          lineAlgorithm: 'bresenham',
          shapes: [],
        });

        if (cancelled) return;

        setProjectName(createdProject.name);
        setCreatedAt(createdProject.createdAt);
        setUpdatedAt(createdProject.updatedAt);
      }

      setIsProjectLoading(false);
    };

    loadCurrentProject();

    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const selectedColor = useMemo(
    () => hexToRGBA(selectedColorHex),
    [selectedColorHex]
  );

  const showTemporaryMessage = (
    message: string,
    duration = 3000
  ) => {
    setSaveMessage(message);

    window.setTimeout(() => {
      setSaveMessage('');
    }, duration);
  };

  const handleSave = () => {
    setSaveSignal((value) => value + 1);

    const now = new Date().toISOString();
    setUpdatedAt(now);

    showTemporaryMessage('Проект сохранён');
  };

  const handleExport = async () => {
    if (isExporting || isProjectLoading) return;

    setIsExporting(true);
    setSaveMessage('Подготовка проекта к экспорту...');

    try {
      /*
       * Сначала отправляем CanvasScene сигнал сохранения,
       * чтобы в экспорт попали последние изменения.
       */
      setSaveSignal((value) => value + 1);

      await new Promise<void>((resolve) => {
        window.setTimeout(() => resolve(), 500);
      });

      const selectedPath =
        await exportProjectToFile(projectId);

      if (!selectedPath) {
        showTemporaryMessage('Экспорт отменён');
        return;
      }

      const currentProject = await loadProject(projectId);

      if (currentProject) {
        setUpdatedAt(currentProject.updatedAt);
      }

      showTemporaryMessage(
        'JSON-файл проекта успешно экспортирован'
      );
    } catch (error) {
      console.error('Ошибка экспорта проекта:', error);

      const message =
        error instanceof Error
          ? error.message
          : 'Не удалось экспортировать проект';

      showTemporaryMessage(message, 5000);
    } finally {
      setIsExporting(false);
    }
  };

  const handleDelete = () => {
    setDeleteSignal((value) => value + 1);
  };

  const handleDuplicate = () => {
    setDuplicateSignal((value) => value + 1);
  };

  const handleAddPoint = () => {
    setAddPointSignal((value) => value + 1);
  };

  const handleRemovePoint = () => {
    setRemovePointSignal((value) => value + 1);
  };

  const handleUndo = () => {
    setUndoSignal((value) => value + 1);
  };

  const handleRedo = () => {
    setRedoSignal((value) => value + 1);
  };

  const handleColorChange = (value: string) => {
    setSelectedColorHex(value);
  };

  const handleApplyColor = () => {
    setColorSignal((value) => value + 1);
  };

  const handleStrokeWidthChange = (value: number) => {
    setSelectedStrokeWidth(value);
    setStrokeWidthSignal((signal) => signal + 1);
  };

  const handleOpacityChange = (value: number) => {
    setSelectedOpacity(value);
    setOpacitySignal((signal) => signal + 1);
  };

  const handleSelectLayer = (layerId: string) => {
    setSelectedLayerId(layerId);
    setLayerSelectSignal((value) => value + 1);
  };

  const handleMoveLayer = (
    direction: LayerMoveDirection
  ) => {
    setLayerMoveDirection(direction);
    setLayerMoveSignal((value) => value + 1);
  };

  const handleProjectNameBlur = async () => {
    const currentProject = await loadProject(projectId);

    if (!currentProject) return;

    const saved = await saveProject({
      ...currentProject,
      name:
        projectName.trim() ||
        createFallbackProjectName(projectId),
    });

    setProjectName(saved.name);
    setCreatedAt(saved.createdAt);
    setUpdatedAt(saved.updatedAt);
  };

  const toolButton = (
    value: Tool,
    icon: React.ReactNode,
    label: string
  ) => (
    <button
      type="button"
      onClick={() => setTool(value)}
      className={`group flex flex-col items-center gap-1 py-3 px-2 rounded-xl transition-all border ${
        tool === value
          ? 'bg-red-800/70 border-red-500 text-red-100 shadow-lg shadow-red-950/40'
          : 'bg-black/20 border-red-950/40 text-red-200 hover:bg-red-950/40 hover:border-red-700'
      }`}
    >
      {icon}

      <span className="text-[11px] leading-none text-center">
        {label}
      </span>
    </button>
  );

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-black via-zinc-950 to-red-950 text-white overflow-hidden">
      <header className="min-h-16 border-b border-red-900/50 bg-black/40 backdrop-blur flex items-center justify-between gap-4 px-6 py-2 shrink-0">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-red-950 transition-all text-red-100 shrink-0"
        >
          ← Назад
        </button>

        <div className="flex flex-col items-center min-w-0 flex-1">
          <input
            value={projectName}
            onChange={(event) =>
              setProjectName(event.target.value)
            }
            onBlur={handleProjectNameBlur}
            className="w-full max-w-[420px] text-center text-2xl font-semibold tracking-wide text-red-50 bg-transparent border-b border-transparent focus:border-red-600 outline-none px-2"
            title="Название проекта"
          />

          <p className="text-[11px] text-red-300/70 mt-1">
            {isProjectLoading
              ? 'Загрузка проекта...'
              : `ID: ${projectId}`}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleExport}
            disabled={isExporting || isProjectLoading}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-900 border border-red-900/70 hover:bg-red-950 hover:border-red-700 transition-all text-red-100 disabled:opacity-50 disabled:cursor-not-allowed"
            title="Экспортировать проект в JSON-файл"
          >
            <FileDown className="w-4 h-4" />

            {isExporting
              ? 'Экспорт...'
              : 'Экспорт JSON'}
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isProjectLoading}
            className="px-5 py-2 rounded-xl bg-red-800 hover:bg-red-700 transition-all shadow-lg shadow-red-950/40 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Сохранить
          </button>
        </div>
      </header>

      {saveMessage && (
        <div className="min-h-9 flex items-center justify-center bg-red-950/80 border-b border-red-900/60 px-4 py-2 text-sm text-red-100 shrink-0">
          {saveMessage}
        </div>
      )}

      <div className="flex flex-1 min-h-0">
        <aside className="w-28 border-r border-red-900/40 bg-black/30 backdrop-blur p-3 overflow-y-auto shrink-0">
          <div className="mb-6">
            <h3 className="text-xs uppercase tracking-widest text-red-400 mb-3">
              Алгоритмы
            </h3>

            <div className="flex flex-col gap-2">
              {toolButton(
                'select',
                <MousePointer className="w-5 h-5" />,
                'Выбор'
              )}
            </div>
          </div>

          <div className="mb-6">
            <h3 className="text-xs uppercase tracking-widest text-red-400 mb-3">
              Фигуры
            </h3>

            <div className="flex flex-col gap-2">
              {toolButton(
                'rect',
                <Square className="w-5 h-5" />,
                'Квадрат'
              )}

              {toolButton(
                'line',
                <Minus className="w-5 h-5" />,
                'Линия'
              )}

              {toolButton(
                'oval',
                <Circle className="w-5 h-5" />,
                'Овал'
              )}

              {toolButton(
                'triangle',
                <Triangle className="w-5 h-5" />,
                'Треуг.'
              )}
            </div>
          </div>

          <div className="mb-6">
            <h3 className="text-xs uppercase tracking-widest text-red-400 mb-3">
              Кривые
            </h3>

            <div className="flex flex-col gap-2">
              {toolButton(
                'quadratic',
                <Spline className="w-5 h-5" />,
                'Квадро'
              )}

              {toolButton(
                'cubic',
                <Spline className="w-5 h-5 rotate-12" />,
                'Кубич.'
              )}

              {toolButton(
                'path',
                <Spline className="w-5 h-5 -rotate-12" />,
                'Замкн.'
              )}
            </div>
          </div>

          <div>
            <h3 className="text-xs uppercase tracking-widest text-red-400 mb-3">
              Действия
            </h3>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleDelete}
                className="w-full flex flex-col items-center gap-1 py-3 px-2 rounded-xl bg-black/20 border border-red-950/40 text-red-200 hover:bg-red-950/40 hover:border-red-700 transition-all"
              >
                <Trash2 className="w-5 h-5" />

                <span className="text-[11px]">
                  Удалить
                </span>
              </button>

              <button
                type="button"
                onClick={handleDuplicate}
                className="w-full flex flex-col items-center gap-1 py-3 px-2 rounded-xl bg-black/20 border border-red-950/40 text-red-200 hover:bg-red-950/40 hover:border-red-700 transition-all"
              >
                <Copy className="w-5 h-5" />

                <span className="text-[11px]">
                  Копия
                </span>
              </button>

              <button
                type="button"
                onClick={handleUndo}
                className="w-full flex flex-col items-center gap-1 py-3 px-2 rounded-xl bg-black/20 border border-red-950/40 text-red-200 hover:bg-red-950/40 hover:border-red-700 transition-all"
              >
                <Undo2 className="w-5 h-5" />

                <span className="text-[11px]">
                  Отмена
                </span>
              </button>

              <button
                type="button"
                onClick={handleRedo}
                className="w-full flex flex-col items-center gap-1 py-3 px-2 rounded-xl bg-black/20 border border-red-950/40 text-red-200 hover:bg-red-950/40 hover:border-red-700 transition-all"
              >
                <Redo2 className="w-5 h-5" />

                <span className="text-[11px]">
                  Повтор
                </span>
              </button>

              <button
                type="button"
                onClick={handleAddPoint}
                className="w-full flex flex-col items-center gap-1 py-3 px-2 rounded-xl bg-black/20 border border-red-950/40 text-red-200 hover:bg-red-950/40 hover:border-red-700 transition-all"
              >
                <Plus className="w-5 h-5" />

                <span className="text-[11px]">
                  Точка+
                </span>
              </button>

              <button
                type="button"
                onClick={handleRemovePoint}
                className="w-full flex flex-col items-center gap-1 py-3 px-2 rounded-xl bg-black/20 border border-red-950/40 text-red-200 hover:bg-red-950/40 hover:border-red-700 transition-all"
              >
                <Trash2 className="w-5 h-5" />

                <span className="text-[11px]">
                  Точка-
                </span>
              </button>
            </div>
          </div>
        </aside>

        <main className="flex-1 min-w-0">
          <CanvasScene
            projectId={projectId}
            saveSignal={saveSignal}
            tool={tool}
            onToolChange={setTool}
            selectedColor={selectedColor}
            selectedColorSignal={colorSignal}
            selectedStrokeWidth={selectedStrokeWidth}
            selectedStrokeWidthSignal={strokeWidthSignal}
            selectedOpacity={selectedOpacity}
            selectedOpacitySignal={opacitySignal}
            deleteSignal={deleteSignal}
            duplicateSignal={duplicateSignal}
            addPointSignal={addPointSignal}
            removePointSignal={removePointSignal}
            undoSignal={undoSignal}
            redoSignal={redoSignal}
            onLayersChange={(nextLayers) => {
              setLayers(nextLayers);

              const selected = nextLayers.find(
                (layer) => layer.selected
              );

              setSelectedLayerId(selected?.id ?? null);
            }}
            selectedLayerId={selectedLayerId}
            layerSelectSignal={layerSelectSignal}
            layerMoveSignal={layerMoveSignal}
            layerMoveDirection={layerMoveDirection}
          />
        </main>

        <aside className="w-72 border-l border-red-900/40 bg-black/30 backdrop-blur p-4 overflow-y-auto shrink-0">
          <h3 className="text-2xl font-semibold text-red-100 mb-6">
            Свойства
          </h3>

          <div className="space-y-6">
            <div className="rounded-2xl border border-red-900/50 bg-zinc-950/70 p-3">
              <p className="text-sm text-red-300 mb-2">
                Данные проекта
              </p>

              <p className="text-xs text-red-200/80">
                Создан: {formatDate(createdAt)}
              </p>

              <p className="text-xs text-red-200/80">
                Изменён: {formatDate(updatedAt)}
              </p>

              <p className="text-xs text-red-400/60 mt-2 break-all">
                Формат сохранения: JSON
              </p>
            </div>

            <div>
              <p className="text-sm text-red-300 mb-2">
                Цвет выбранного объекта
              </p>

              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={selectedColorHex}
                  onChange={(event) =>
                    handleColorChange(event.target.value)
                  }
                  className="w-14 h-12 rounded-xl bg-transparent border border-red-900/50 cursor-pointer"
                />

                <div
                  className="h-12 flex-1 rounded-xl border border-red-900/50 shadow-inner"
                  style={{
                    backgroundColor: selectedColorHex,
                  }}
                />

                <button
                  type="button"
                  onClick={handleApplyColor}
                  className="h-12 px-3 rounded-xl bg-red-800 hover:bg-red-700 transition-all text-red-50 border border-red-700/70"
                  title="Применить выбранный цвет"
                >
                  <Check className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div>
              <p className="text-sm text-red-300 mb-2">
                Толщина: {selectedStrokeWidth}px
              </p>

              <input
                type="range"
                min={1}
                max={20}
                value={selectedStrokeWidth}
                onChange={(event) =>
                  handleStrokeWidthChange(
                    Number(event.target.value)
                  )
                }
                className="w-full accent-red-700"
              />
            </div>

            <div>
              <p className="text-sm text-red-300 mb-2">
                Непрозрачность:{' '}
                {Math.round(selectedOpacity * 100)}%
              </p>

              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(selectedOpacity * 100)}
                onChange={(event) =>
                  handleOpacityChange(
                    Number(event.target.value) / 100
                  )
                }
                className="w-full accent-red-700"
              />
            </div>

            <div className="pt-4 border-t border-red-900/40">
              <h4 className="text-lg font-semibold text-red-100 mb-3">
                Слои
              </h4>

              <div className="space-y-2">
                {layers.length === 0 && (
                  <p className="text-xs text-red-300/70 leading-relaxed">
                    Список слоёв появится после загрузки
                    сцены.
                  </p>
                )}

                {layers.map((layer) => (
                  <div
                    key={layer.id}
                    onClick={() =>
                      handleSelectLayer(layer.id)
                    }
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 cursor-pointer transition-all ${
                      layer.selected
                        ? 'bg-red-900/70 border-red-500 text-red-50'
                        : 'bg-zinc-900/80 border-red-900/40 text-red-100 hover:bg-red-950/50'
                    }`}
                  >
                    <span className="text-sm truncate">
                      {layer.name}
                    </span>

                    {layer.selected && (
                      <div className="flex gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            handleMoveLayer('up');
                          }}
                          className="p-1 rounded bg-red-950/60 hover:bg-red-800 transition-all"
                          title="Выше"
                        >
                          <MoveUp className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            handleMoveLayer('down');
                          }}
                          className="p-1 rounded bg-red-950/60 hover:bg-red-800 transition-all"
                          title="Ниже"
                        >
                          <MoveDown className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}