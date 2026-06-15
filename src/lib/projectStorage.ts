import {
  BaseDirectory,
  exists,
  mkdir,
  readTextFile,
  writeTextFile,
} from '@tauri-apps/plugin-fs';

import {
  open as openDialog,
  save as saveDialog,
} from '@tauri-apps/plugin-dialog';

export type SavedProjectIndexItem = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
};

export type SavedProjectData = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  lineAlgorithm: string;
  shapes: any[];
};

export type ImportProjectResult = {
  project: SavedProjectData;
  sourcePath: string;
};

const ROOT_FOLDER = 'VectorEngine';
const PROJECTS_FOLDER = `${ROOT_FOLDER}/projects`;
const INDEX_FILE = `${ROOT_FOLDER}/index.json`;

function localIndexKey() {
  return 'vectorengine.file.index';
}

function localProjectKey(projectId: string) {
  return `vectorengine.file.project.${projectId}`;
}

function getProjectFile(projectId: string) {
  return `${PROJECTS_FOLDER}/${projectId}.json`;
}

function createProjectId() {
  return `project_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
}

function sanitizeFileName(value: string) {
  const cleaned = value
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '_')
    .replace(/\.+$/g, '')
    .replace(/\s+/g, ' ');

  return cleaned || 'VectorEngine_project';
}

function isSavedProjectData(value: unknown): value is SavedProjectData {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const project = value as Partial<SavedProjectData>;

  return (
    typeof project.id === 'string' &&
    typeof project.name === 'string' &&
    typeof project.createdAt === 'string' &&
    typeof project.updatedAt === 'string' &&
    typeof project.lineAlgorithm === 'string' &&
    Array.isArray(project.shapes)
  );
}

async function ensureProjectFolders() {
  const rootExists = await exists(ROOT_FOLDER, {
    baseDir: BaseDirectory.Document,
  });

  if (!rootExists) {
    await mkdir(ROOT_FOLDER, {
      baseDir: BaseDirectory.Document,
      recursive: true,
    });
  }

  const projectsExists = await exists(PROJECTS_FOLDER, {
    baseDir: BaseDirectory.Document,
  });

  if (!projectsExists) {
    await mkdir(PROJECTS_FOLDER, {
      baseDir: BaseDirectory.Document,
      recursive: true,
    });
  }
}

function loadLocalProjectIndex(): SavedProjectIndexItem[] {
  try {
    const raw = localStorage.getItem(localIndexKey());

    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);

    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalProjectIndex(index: SavedProjectIndexItem[]) {
  localStorage.setItem(localIndexKey(), JSON.stringify(index));
}

function saveLocalProject(project: SavedProjectData) {
  localStorage.setItem(
    localProjectKey(project.id),
    JSON.stringify(project)
  );

  const index = loadLocalProjectIndex();

  const existingIndex = index.findIndex(
    (item) => item.id === project.id
  );

  const indexItem: SavedProjectIndexItem = {
    id: project.id,
    name: project.name,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };

  if (existingIndex >= 0) {
    index[existingIndex] = indexItem;
  } else {
    index.push(indexItem);
  }

  index.sort(
    (a, b) =>
      new Date(b.updatedAt).getTime() -
      new Date(a.updatedAt).getTime()
  );

  saveLocalProjectIndex(index);
}

function loadLocalProject(
  projectId: string
): SavedProjectData | null {
  try {
    const raw = localStorage.getItem(
      localProjectKey(projectId)
    );

    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function readFileProjectIndex(): Promise<
  SavedProjectIndexItem[]
> {
  await ensureProjectFolders();

  const indexExists = await exists(INDEX_FILE, {
    baseDir: BaseDirectory.Document,
  });

  if (!indexExists) {
    await writeTextFile(
      INDEX_FILE,
      JSON.stringify([], null, 2),
      {
        baseDir: BaseDirectory.Document,
      }
    );

    return [];
  }

  const raw = await readTextFile(INDEX_FILE, {
    baseDir: BaseDirectory.Document,
  });

  const parsed = JSON.parse(raw);

  return Array.isArray(parsed) ? parsed : [];
}

async function writeProjectIndex(
  index: SavedProjectIndexItem[]
) {
  const sorted = [...index].sort(
    (a, b) =>
      new Date(b.updatedAt).getTime() -
      new Date(a.updatedAt).getTime()
  );

  await writeTextFile(
    INDEX_FILE,
    JSON.stringify(sorted, null, 2),
    {
      baseDir: BaseDirectory.Document,
    }
  );

  saveLocalProjectIndex(sorted);
}

export async function loadProjectIndex(): Promise<
  SavedProjectIndexItem[]
> {
  try {
    const fileIndex = await readFileProjectIndex();

    if (fileIndex.length > 0) {
      return fileIndex;
    }

    const localIndex = loadLocalProjectIndex();

    if (localIndex.length > 0) {
      await writeProjectIndex(localIndex);
      return localIndex;
    }

    return [];
  } catch (error) {
    console.error(
      'Не удалось загрузить файловый индекс проектов:',
      error
    );

    return loadLocalProjectIndex();
  }
}

export async function saveProject(
  project: SavedProjectData
): Promise<SavedProjectData> {
  const now = new Date().toISOString();

  const data: SavedProjectData = {
    ...project,
    id: project.id || createProjectId(),
    name: project.name.trim() || 'Без названия',
    createdAt: project.createdAt || now,
    updatedAt: now,
    lineAlgorithm:
      project.lineAlgorithm === 'wu'
        ? 'wu'
        : 'bresenham',
    shapes: Array.isArray(project.shapes)
      ? project.shapes
      : [],
  };

  saveLocalProject(data);

  try {
    await ensureProjectFolders();

    const projectFile = getProjectFile(data.id);

    await writeTextFile(
      projectFile,
      JSON.stringify(data, null, 2),
      {
        baseDir: BaseDirectory.Document,
      }
    );

    const index = await readFileProjectIndex();

    const existingIndex = index.findIndex(
      (item) => item.id === data.id
    );

    const indexItem: SavedProjectIndexItem = {
      id: data.id,
      name: data.name,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    };

    if (existingIndex >= 0) {
      index[existingIndex] = indexItem;
    } else {
      index.push(indexItem);
    }

    await writeProjectIndex(index);

    console.log(
      `Проект сохранён: Documents/${projectFile}`
    );
  } catch (error) {
    console.error(
      'Не удалось сохранить проект в JSON-файл. Использован localStorage:',
      error
    );
  }

  return data;
}

export async function loadProject(
  projectId: string
): Promise<SavedProjectData | null> {
  try {
    await ensureProjectFolders();

    const projectFile = getProjectFile(projectId);

    const projectExists = await exists(projectFile, {
      baseDir: BaseDirectory.Document,
    });

    if (!projectExists) {
      return loadLocalProject(projectId);
    }

    const raw = await readTextFile(projectFile, {
      baseDir: BaseDirectory.Document,
    });

    const parsed: unknown = JSON.parse(raw);

    if (!isSavedProjectData(parsed)) {
      throw new Error(
        'Файл проекта имеет неправильную структуру'
      );
    }

    return parsed;
  } catch (error) {
    console.error(
      'Не удалось загрузить проект из JSON-файла:',
      error
    );

    return loadLocalProject(projectId);
  }
}

export async function exportProjectToFile(
  projectId: string
): Promise<string | null> {
  const project = await loadProject(projectId);

  if (!project) {
    throw new Error(
      'Проект не найден и не может быть экспортирован'
    );
  }

  const selectedPath = await saveDialog({
    title: 'Экспорт проекта VectorEngine',
    defaultPath: `${sanitizeFileName(project.name)}.json`,
    filters: [
      {
        name: 'Проект VectorEngine',
        extensions: ['json'],
      },
    ],
  });

  if (!selectedPath) {
    return null;
  }

  await writeTextFile(
    selectedPath,
    JSON.stringify(project, null, 2)
  );

  return selectedPath;
}

export async function importProjectFromFile(): Promise<
  ImportProjectResult | null
> {
  const selectedPath = await openDialog({
    title: 'Импорт проекта VectorEngine',
    multiple: false,
    directory: false,
    filters: [
      {
        name: 'Проект VectorEngine',
        extensions: ['json'],
      },
    ],
  });

  if (!selectedPath) {
    return null;
  }

  if (Array.isArray(selectedPath)) {
    throw new Error(
      'Для импорта необходимо выбрать один JSON-файл'
    );
  }

  const raw = await readTextFile(selectedPath);

  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(
      'Выбранный файл не является корректным JSON-файлом'
    );
  }

  if (!isSavedProjectData(parsed)) {
    throw new Error(
      'В выбранном файле отсутствуют обязательные данные проекта'
    );
  }

  const now = new Date().toISOString();

  const importedProject: SavedProjectData = {
    ...parsed,
    id: createProjectId(),
    name: `${parsed.name} — импорт`,
    createdAt: now,
    updatedAt: now,
    lineAlgorithm:
      parsed.lineAlgorithm === 'wu'
        ? 'wu'
        : 'bresenham',
    shapes: parsed.shapes,
  };

  const savedProject = await saveProject(importedProject);

  return {
    project: savedProject,
    sourcePath: selectedPath,
  };
}