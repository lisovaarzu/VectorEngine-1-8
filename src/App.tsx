import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Gallery from './screens/Gallery';
import Editor from './screens/Editor';

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <Routes location={location}>
          <Route path="/" element={<Gallery />} />
          <Route path="/editor/:id" element={<Editor />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

function App() {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-950 via-red-950 to-black text-white">
      <nav className="p-4 border-b border-red-900/60 flex justify-between items-center bg-black/40 backdrop-blur">
        <h1 className="font-bold text-red-100 tracking-wide">
          VectorEngine
        </h1>

        <div className="flex gap-6 items-center">
          <Link
            to="/"
            className={
              location.pathname === '/'
                ? 'text-red-400 font-semibold'
                : 'text-red-100 hover:text-red-400 transition'
            }
          >
            Галерея
          </Link>

          <span className="text-red-400/70 text-sm">
            {location.pathname.startsWith('/editor') ? 'Редактор' : ''}
          </span>
        </div>
      </nav>

      <AnimatedRoutes />
    </div>
  );
}

export default App;