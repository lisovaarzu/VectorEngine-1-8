import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FileUp, Plus } from 'lucide-react';

import {
  importProjectFromFile,
  loadProjectIndex,
  saveProject,
  type SavedProjectIndexItem,
} from '../lib/projectStorage';

function createProjectId() {
  return `project_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
}

function formatDate(value: string) {
  if (!value) return '—';

  try {
    return new Date(value).toLocaleString();
  } catch {
    return value;
  }
}

export default function Gallery() {
  const navigate = useNavigate();

  const [projects, setProjects] = useState<SavedProjectIndexItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isImporting, setIsImporting] = useState(false);
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const reloadProjects = async () => {
    setIsLoading(true);

    try {
      const index = await loadProjectIndex();

      const sorted = [...index].sort((a, b) => {
        return (
          new Date(b.updatedAt).getTime() -
          new Date(a.updatedAt).getTime()
        );
      });

      setProjects(sorted);
    } catch (error) {
      console.error('Ошибка загрузки проектов:', error);
      setErrorMessage('Не удалось загрузить список проектов.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    reloadProjects();
  }, []);

  const showMessage = (value: string) => {
    setMessage(value);
    setErrorMessage('');

    window.setTimeout(() => {
      setMessage('');
    }, 3000);
  };

  const showError = (value: string) => {
    setErrorMessage(value);
    setMessage('');

    window.setTimeout(() => {
      setErrorMessage('');
    }, 5000);
  };

  const addProject = async () => {
    try {
      const id = createProjectId();
      const now = new Date().toISOString();

      const project = await saveProject({
        id,
        name: `Проект ${projects.length + 1}`,
        createdAt: now,
        updatedAt: now,
        lineAlgorithm: 'bresenham',
        shapes: [],
      });

      await reloadProjects();

      navigate(`/editor/${project.id}`);
    } catch (error) {
      console.error('Ошибка создания проекта:', error);
      showError('Не удалось создать новый проект.');
    }
  };

  const handleImportProject = async () => {
    if (isImporting) return;

    setIsImporting(true);
    setMessage('');
    setErrorMessage('');

    try {
      const result = await importProjectFromFile();

      if (!result) {
        setIsImporting(false);
        return;
      }

      await reloadProjects();

      showMessage(`Проект «${result.project.name}» успешно импортирован.`);

      navigate(`/editor/${result.project.id}`);
    } catch (error) {
      console.error('Ошибка импорта проекта:', error);

      const text =
        error instanceof Error
          ? error.message
          : 'Не удалось импортировать проект.';

      showError(text);
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] p-6 bg-gradient-to-br from-zinc-950 via-red-950/30 to-black">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 mb-8">
          <div>
            <h2 className="text-3xl font-semibold text-red-50">
              Галерея проектов
            </h2>

            <p className="text-red-200/70 mt-1">
              Проекты сохраняются в JSON-файлах и могут быть импортированы
              обратно в редактор.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleImportProject}
              disabled={isImporting}
              className="flex items-center gap-2 bg-zinc-900 border border-red-900/70 px-5 py-3 rounded-xl hover:bg-red-950/70 hover:border-red-700 transition disabled:opacity-50 disabled:cursor-not-allowed text-red-100"
            >
              <FileUp className="w-5 h-5" />

              {isImporting
                ? 'Импорт...'
                : 'Импортировать JSON'}
            </button>

            <button
              type="button"
              onClick={addProject}
              className="flex items-center gap-2 bg-red-800 px-5 py-3 rounded-xl hover:bg-red-700 transition shadow-lg shadow-red-950/50 text-red-50"
            >
              <Plus className="w-5 h-5" />

              Создать проект
            </button>
          </div>
        </div>

        {message && (
          <div className="mb-5 rounded-xl border border-green-800/60 bg-green-950/40 px-4 py-3 text-green-100">
            {message}
          </div>
        )}

        {errorMessage && (
          <div className="mb-5 rounded-xl border border-red-700/70 bg-red-950/60 px-4 py-3 text-red-100">
            {errorMessage}
          </div>
        )}

        {isLoading ? (
          <div className="rounded-2xl border border-red-900/50 bg-black/30 p-8 text-red-100">
            Загрузка проектов...
          </div>
        ) : projects.length === 0 ? (
          <div className="rounded-2xl border border-red-900/50 bg-black/30 p-8 text-red-100">
            <h3 className="text-xl font-semibold mb-2">
              Проектов пока нет
            </h3>

            <p className="text-red-200/70">
              Создай новый проект или импортируй ранее сохранённый
              JSON-файл.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {projects.map((project) => (
              <Link
                key={project.id}
                to={`/editor/${project.id}`}
                className="block"
              >
                <motion.div
                  whileHover={{ y: -5 }}
                  className="h-full bg-zinc-900/90 border border-red-900/60 p-5 rounded-2xl cursor-pointer hover:bg-red-950/70 hover:border-red-700 transition shadow-lg shadow-black/50"
                >
                  <h3 className="text-red-100 font-semibold text-lg break-words">
                    {project.name}
                  </h3>

                  <div className="mt-4 space-y-1">
                    <p className="text-sm text-red-300/70">
                      Создан: {formatDate(project.createdAt)}
                    </p>

                    <p className="text-sm text-red-300/70">
                      Изменён: {formatDate(project.updatedAt)}
                    </p>
                  </div>

                  <p className="text-xs text-red-400/50 mt-5 break-all">
                    ID: {project.id}
                  </p>
                </motion.div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}