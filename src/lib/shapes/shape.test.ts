import { test, expect } from 'vitest'
import { Triangle } from './Triangle'
import { QuadraticBezier } from './QuadraticBezier'
import { CubicBezier } from './CubicBezier'
import { PathBezier } from './PathBezier'

test('Triangle hitTest inside', () => {
  const triangle = new Triangle(-50, 50, 50, 50, 0, -50)

  expect(triangle.hitTest(0, 0)).toBe(true)
})

test('Triangle hitTest on border', () => {
  const triangle = new Triangle(-50, 50, 50, 50, 0, -50)

  expect(triangle.hitTest(0, -50)).toBe(true)
})

test('Triangle hitTest outside', () => {
  const triangle = new Triangle(-50, 50, 50, 50, 0, -50)

  expect(triangle.hitTest(100, 100)).toBe(false)
})

test('Triangle getLocalBounds full values', () => {
  const triangle = new Triangle(-30, 20, 40, 20, 0, -30)
  const bounds = triangle.getLocalBounds()

  expect(bounds.minX).toBe(-30)
  expect(bounds.maxX).toBe(40)
  expect(bounds.minY).toBe(-30)
  expect(bounds.maxY).toBe(20)
})

test('Triangle getBounds after translation', () => {
  const triangle = new Triangle(-30, 20, 40, 20, 0, -30)

  triangle.transform.x = 100
  triangle.transform.y = 50

  const bounds = triangle.getBounds()

  expect(bounds.minX).toBeCloseTo(70)
  expect(bounds.maxX).toBeCloseTo(140)
  expect(bounds.minY).toBeCloseTo(20)
  expect(bounds.maxY).toBeCloseTo(70)
})

test('QuadraticBezier evalLocal at t=0', () => {
  const curve = new QuadraticBezier(0, 0, 50, 100, 100, 0)
  const point = curve.evalLocal(0)

  expect(point.x).toBeCloseTo(0)
  expect(point.y).toBeCloseTo(0)
})

test('QuadraticBezier evalLocal at t=1', () => {
  const curve = new QuadraticBezier(0, 0, 50, 100, 100, 0)
  const point = curve.evalLocal(1)

  expect(point.x).toBeCloseTo(100)
  expect(point.y).toBeCloseTo(0)
})

test('QuadraticBezier evalLocal at t=0.5', () => {
  const curve = new QuadraticBezier(0, 0, 50, 100, 100, 0)
  const point = curve.evalLocal(0.5)

  expect(point.x).toBeCloseTo(50)
  expect(point.y).toBeCloseTo(50)
})

test('QuadraticBezier control point changes curve', () => {
  const curve = new QuadraticBezier(0, 0, 50, 100, 100, 0)

  const before = curve.evalLocal(0.5)

  curve.setControlPoint(1, {
    x: 50,
    y: 200,
  })

  const after = curve.evalLocal(0.5)

  expect(Number.isFinite(after.x)).toBe(true)
  expect(Number.isFinite(after.y)).toBe(true)
  expect(after.y).toBeGreaterThan(before.y)
})

test('QuadraticBezier bounds are correct', () => {
  const curve = new QuadraticBezier(0, 0, 50, 100, 100, 0)
  const bounds = curve.getLocalBounds()

  expect(bounds.minX).toBeCloseTo(0)
  expect(bounds.maxX).toBeCloseTo(100)
  expect(bounds.minY).toBeCloseTo(0)
  expect(bounds.maxY).toBeGreaterThan(40)
})

test('CubicBezier evalLocal at t=0', () => {
  const curve = new CubicBezier(
    0,
    0,
    30,
    100,
    70,
    -100,
    100,
    0
  )

  const point = curve.evalLocal(0)

  expect(point.x).toBeCloseTo(0)
  expect(point.y).toBeCloseTo(0)
})

test('CubicBezier evalLocal at t=1', () => {
  const curve = new CubicBezier(
    0,
    0,
    30,
    100,
    70,
    -100,
    100,
    0
  )

  const point = curve.evalLocal(1)

  expect(point.x).toBeCloseTo(100)
  expect(point.y).toBeCloseTo(0)
})

test('CubicBezier control point changes curve', () => {
  const curve = new CubicBezier(
    0,
    0,
    30,
    100,
    70,
    -100,
    100,
    0
  )

  const before = curve.evalLocal(0.25)

  curve.setControlPoint(1, {
    x: 30,
    y: 200,
  })

  const after = curve.evalLocal(0.25)

  expect(Number.isFinite(after.x)).toBe(true)
  expect(Number.isFinite(after.y)).toBe(true)
  expect(after.y).toBeGreaterThan(before.y)
})

test('CubicBezier bounds are correct', () => {
  const curve = new CubicBezier(
    0,
    0,
    30,
    100,
    70,
    -100,
    100,
    0
  )

  const bounds = curve.getLocalBounds()

  expect(bounds.minX).toBeCloseTo(0)
  expect(bounds.maxX).toBeCloseTo(100)
  expect(bounds.minY).toBeLessThan(0)
  expect(bounds.maxY).toBeGreaterThan(0)
})

test('PathBezier polyline mode stores control points', () => {
  const path = new PathBezier(
    [
      { x: 0, y: 0 },
      { x: 50, y: 0 },
      { x: 50, y: 50 },
    ],
    'polyline'
  )

  expect(path.getControlPoints()).toHaveLength(3)
})

test('PathBezier add and remove point', () => {
  const path = new PathBezier(
    [{ x: 0, y: 0 }],
    'polyline'
  )

  path.addPointLocal(10, 10)

  expect(path.getControlPoints()).toHaveLength(2)

  path.removePoint(0)

  expect(path.getControlPoints()).toHaveLength(1)
})

test('PathBezier setControlPoint changes point', () => {
  const path = new PathBezier(
    [
      { x: 0, y: 0 },
      { x: 50, y: 0 },
    ],
    'polyline'
  )

  path.setControlPoint(1, 100, 100)

  const points = path.getControlPoints()

  expect(points[1].x).toBe(100)
  expect(points[1].y).toBe(100)
})

test('PathBezier catmull mode creates beziers', () => {
  const path = new PathBezier(
    [
      { x: 0, y: 0 },
      { x: 10, y: 20 },
      { x: 30, y: 10 },
      { x: 40, y: 30 },
    ],
    'catmull',
    false
  )

  const curves = path.catmullToBeziers()

  expect(curves.length).toBeGreaterThan(0)
})

test('PathBezier bounds are correct', () => {
  const path = new PathBezier(
    [
      { x: 0, y: 0 },
      { x: 50, y: 0 },
      { x: 50, y: 50 },
    ],
    'polyline'
  )

  const bounds = path.getLocalBounds()

  expect(bounds.minX).toBeCloseTo(0)
  expect(bounds.minY).toBeCloseTo(0)
  expect(bounds.maxX).toBeCloseTo(50)
  expect(bounds.maxY).toBeCloseTo(50)
})

test('Triangle toJSON saves type and parameters', () => {
  const triangle = new Triangle(-50, 50, 50, 50, 0, -50)
  const json = triangle.toJSON()

  expect(json.type).toBe('triangle')
  expect(json.x1).toBe(-50)
  expect(json.y1).toBe(50)
  expect(json.x3).toBe(0)
  expect(json.y3).toBe(-50)
})

test('QuadraticBezier toJSON saves type and parameters', () => {
  const curve = new QuadraticBezier(
    0,
    0,
    50,
    100,
    100,
    0,
    30
  )

  const json = curve.toJSON()

  expect(json.type).toBe('quadraticBezier')
  expect(json.x0).toBe(0)
  expect(json.y0).toBe(0)
  expect(json.x1).toBe(50)
  expect(json.y1).toBe(100)
  expect(json.steps).toBe(30)
})

test('CubicBezier toJSON saves type and parameters', () => {
  const curve = new CubicBezier(
    0,
    0,
    30,
    100,
    70,
    -100,
    100,
    0,
    25
  )

  const json = curve.toJSON()

  expect(json.type).toBe('cubicBezier')
  expect(json.x0).toBe(0)
  expect(json.y0).toBe(0)
  expect(json.x3).toBe(100)
  expect(json.y3).toBe(0)
  expect(json.steps).toBe(25)
})

test('PathBezier toJSON saves type, mode, closed and points', () => {
  const path = new PathBezier(
    [
      { x: 0, y: 0 },
      { x: 50, y: 0 },
      { x: 50, y: 50 },
    ],
    'catmull',
    true,
    20
  )

  const json = path.toJSON()

  expect(json.type).toBe('pathBezier')
  expect(json.mode).toBe('catmull')
  expect(json.closed).toBe(true)
  expect(json.steps).toBe(20)
  expect(json.points).toHaveLength(3)
})