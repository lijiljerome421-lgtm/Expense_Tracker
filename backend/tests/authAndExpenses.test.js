import request from 'supertest'
import mongoose from 'mongoose'
import { MongoMemoryServer } from 'mongodb-memory-server'
import app from '../app.js'

let mongoServer
let agentA
let agentB

beforeAll(async () => {
  process.env.JWT_SECRET = 'test_jwt_secret_key_for_jest'
  process.env.JWT_EXPIRES_IN = '1d'
  process.env.NODE_ENV = 'test'

  mongoServer = await MongoMemoryServer.create()
  await mongoose.connect(mongoServer.getUri())

  agentA = request.agent(app)
  agentB = request.agent(app)
})

afterAll(async () => {
  await mongoose.disconnect()
  if (mongoServer) {
    await mongoServer.stop()
  }
})

describe('CORS policy', () => {
  const preflight = (origin) =>
    request(app)
      .options('/api/health')
      .set('Origin', origin)
      .set('Access-Control-Request-Method', 'PATCH')
      .set('Access-Control-Request-Headers', 'Content-Type,Authorization')

  test.each([
    'https://expense-tracker-jarvis-a633.vercel.app',
    'https://expense-tracker-git-feature-user.vercel.app',
  ])('allows preflight requests from %s', async (origin) => {
    const res = await preflight(origin)

    expect(res.status).toBe(204)
    expect(res.headers['access-control-allow-origin']).toBe(origin)
    expect(res.headers['access-control-allow-credentials']).toBe('true')
    expect(res.headers['access-control-allow-methods']).toBe(
      'GET,POST,PUT,PATCH,DELETE,OPTIONS'
    )
    expect(res.headers['access-control-allow-headers']).toBe(
      'Content-Type,Authorization'
    )
  })

  test('rejects preflight requests from non-Vercel origins', async () => {
    const res = await preflight('https://untrusted.example')
    expect(res.status).toBe(403)
  })
})

describe('Auth Routes (/api/users)', () => {
  test('POST /api/users/register creates a user and sets session cookie', async () => {
    const res = await agentA.post('/api/users/register').send({
      name: 'Lijil',
      email: 'lijil@example.com',
      password: 'Password123!',
    })

    expect(res.status).toBe(201)
    expect(res.body.success).toBe(true)
    expect(res.body.user.email).toBe('lijil@example.com')
  })

  test('POST /api/users/login authenticates existing user', async () => {
    const res = await agentA.post('/api/users/login').send({
      email: 'lijil@example.com',
      password: 'Password123!',
    })

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
  })

  test('GET /api/users/me returns current authenticated user', async () => {
    const res = await agentA.get('/api/users/me')
    expect(res.status).toBe(200)
    expect(res.body.user.email).toBe('lijil@example.com')
  })

  test('GET /api/users/me rejects unauthenticated request with 401', async () => {
    const unauthRes = await request(app).get('/api/users/me')
    expect(unauthRes.status).toBe(401)
  })
})

describe('Expense CRUD & Per-User Isolation (/api/expenses)', () => {
  let createdExpenseId

  test('POST /api/expenses creates an expense with tag', async () => {
    const res = await agentA.post('/api/expenses').send({
      amount: 199,
      category: 'Bills',
      tag: 'recharge',
      note: 'Jio mobile recharge',
    })

    expect(res.status).toBe(201)
    expect(res.body.success).toBe(true)
    expect(res.body.data.amount).toBe(199)
    expect(res.body.data.tag).toBe('recharge')
    createdExpenseId = res.body.data._id
  })

  test('GET /api/expenses lists expenses owned by User A', async () => {
    const res = await agentA.get('/api/expenses')
    expect(res.status).toBe(200)
    expect(Array.isArray(res.body.data)).toBe(true)
    expect(res.body.data.some((e) => e._id === createdExpenseId)).toBe(true)
  })

  test('User B cannot read, update, or delete User A expense', async () => {
    await agentB.post('/api/users/register').send({
      name: 'Other User',
      email: 'other@example.com',
      password: 'Password123!',
    })

    const listB = await agentB.get('/api/expenses')
    expect(listB.status).toBe(200)
    expect(listB.body.data.some((e) => e._id === createdExpenseId)).toBe(false)

    const putB = await agentB.put(`/api/expenses/${createdExpenseId}`).send({ amount: 500 })
    expect(putB.status).toBe(404)

    const delB = await agentB.delete(`/api/expenses/${createdExpenseId}`)
    expect(delB.status).toBe(404)
  })

  test('PUT /api/expenses/:id updates the expense', async () => {
    const res = await agentA.put(`/api/expenses/${createdExpenseId}`).send({
      amount: 249,
      tag: 'mobile',
      note: 'Updated recharge',
    })

    expect(res.status).toBe(200)
    expect(res.body.data.amount).toBe(249)
    expect(res.body.data.tag).toBe('mobile')
  })

  test('DELETE /api/expenses/:id deletes the expense', async () => {
    const delRes = await agentA.delete(`/api/expenses/${createdExpenseId}`)
    expect(delRes.status).toBe(200)

    const checkRes = await agentA.get('/api/expenses')
    expect(checkRes.body.data.some((e) => e._id === createdExpenseId)).toBe(false)
  })
})