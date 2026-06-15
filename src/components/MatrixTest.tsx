import { mat3 } from '../lib/math/mat3'

export default function MatrixTest() {

  const m = mat3.fromTransform(100, 50, Math.PI / 4, 2, 1)
  const p = mat3.transformPoint(m, 1, 0)

  return (
    <div className="p-6 text-white max-w-2xl mx-auto">

      <h1 className="text-3xl mb-6 font-bold text-center">
        Тест матриц
      </h1>

      <div className="bg-slate-800 p-4 rounded-lg shadow mb-6">
        <p className="mb-2 text-blue-400">Матрица преобразования:</p>

        <div className="grid grid-cols-3 gap-2 text-center">
          {m.map((val, i) => (
            <div key={i} className="bg-slate-700 p-2 rounded">
              {val.toFixed(2)}
            </div>
          ))}
        </div>
      </div>

      <div className="bg-slate-800 p-4 rounded-lg shadow">
        <p className="mb-2 text-green-400">
          transformPoint(1, 0):
        </p>

        <div className="text-lg">
          x: <span className="text-blue-300">{p.x.toFixed(3)}</span><br/>
          y: <span className="text-blue-300">{p.y.toFixed(3)}</span>
        </div>
      </div>

    </div>
  )
}