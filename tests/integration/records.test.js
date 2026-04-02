const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const app = require('../../src/app');
const User = require('../../src/models/User');
const FinancialRecord = require('../../src/models/FinancialRecord');
const bcrypt = require('bcryptjs');

let mongoServer;
let viewerToken;
let analystToken;
let adminToken;
let viewerId;
let analystId;
let adminId;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);

  const hashedPassword = await bcrypt.hash('password123', 10);

  const viewerUser = await User.create({
    name: 'Viewer User',
    email: 'viewer@test.com',
    password: hashedPassword,
    role: 'viewer',
    status: 'active',
  });
  viewerId = viewerUser._id.toString();

  const analystUser = await User.create({
    name: 'Analyst User',
    email: 'analyst@test.com',
    password: hashedPassword,
    role: 'analyst',
    status: 'active',
  });
  analystId = analystUser._id.toString();

  const adminUser = await User.create({
    name: 'Admin User',
    email: 'admin@test.com',
    password: hashedPassword,
    role: 'admin',
    status: 'active',
  });
  adminId = adminUser._id.toString();

  const viewerRes = await request(app).post('/api/auth/login').send({
    email: 'viewer@test.com',
    password: 'password123',
  });
  viewerToken = viewerRes.body.token;

  const analystRes = await request(app).post('/api/auth/login').send({
    email: 'analyst@test.com',
    password: 'password123',
  });
  analystToken = analystRes.body.token;

  const adminRes = await request(app).post('/api/auth/login').send({
    email: 'admin@test.com',
    password: 'password123',
  });
  adminToken = adminRes.body.token;
});

afterEach(async () => {
  await FinancialRecord.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Financial Records - Create', () => {
  test('POST /api/records creates a record with valid data (admin only)', async () => {
    const recordData = {
      amount: 1000,
      type: 'income',
      category: 'salary',
      date: '2024-01-15',
      notes: 'Monthly salary',
    };

    const response = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(recordData);

    expect(response.status).toBe(201);
    expect(response.body.record.amount).toBe(1000);
    expect(response.body.record.type).toBe('income');
    expect(response.body.record.category).toBe('salary');
    expect(response.body.record.userId).toBe(adminId);
  });

  test('POST /api/records rejects viewer (403)', async () => {
    const recordData = {
      amount: 500,
      type: 'expense',
      category: 'food',
      date: '2024-01-16',
      notes: 'Groceries',
    };

    const response = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send(recordData);

    expect(response.status).toBe(403);
  });

  test('POST /api/records rejects analyst (403)', async () => {
    const recordData = {
      amount: 500,
      type: 'expense',
      category: 'food',
      date: '2024-01-16',
      notes: 'Groceries',
    };

    const response = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${analystToken}`)
      .send(recordData);

    expect(response.status).toBe(403);
  });

  test('POST /api/records rejects missing amount', async () => {
    const recordData = {
      type: 'income',
      category: 'salary',
    };

    const response = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(recordData);

    expect(response.status).toBe(400);
  });

  test('POST /api/records rejects invalid type', async () => {
    const recordData = {
      amount: 1000,
      type: 'invalid',
      category: 'salary',
    };

    const response = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(recordData);

    expect(response.status).toBe(400);
  });

  test('POST /api/records rejects negative amount', async () => {
    const recordData = {
      amount: -100,
      type: 'income',
      category: 'salary',
    };

    const response = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(recordData);

    expect(response.status).toBe(400);
  });

  test('POST /api/records rejects unauthenticated request', async () => {
    const recordData = {
      amount: 1000,
      type: 'income',
      category: 'salary',
    };

    const response = await request(app)
      .post('/api/records')
      .send(recordData);

    expect(response.status).toBe(401);
  });
});

describe('Financial Records - Read', () => {
  let record1;
  let record2;
  let record3;

  beforeEach(async () => {
    record1 = await FinancialRecord.create({
      userId: viewerId,
      amount: 1000,
      type: 'income',
      category: 'salary',
      date: new Date('2024-01-15'),
      notes: 'Record 1',
    });

    record2 = await FinancialRecord.create({
      userId: analystId,
      amount: 500,
      type: 'expense',
      category: 'food',
      date: new Date('2024-01-16'),
      notes: 'Record 2',
    });

    record3 = await FinancialRecord.create({
      userId: adminId,
      amount: 2000,
      type: 'income',
      category: 'bonus',
      date: new Date('2024-01-17'),
      notes: 'Record 3',
    });
  });

  test('GET /api/records returns all records for admin', async () => {
    const response = await request(app)
      .get('/api/records')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.records.length).toBe(3);
  });

  test('GET /api/records returns own records for analyst', async () => {
    const response = await request(app)
      .get('/api/records')
      .set('Authorization', `Bearer ${analystToken}`);

    expect(response.status).toBe(200);
    expect(response.body.records.length).toBe(1);
    response.body.records.forEach(r => {
      expect(r.userId).toBe(analystId);
    });
  });

  test('GET /api/records rejects viewer (403)', async () => {
    const response = await request(app)
      .get('/api/records')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(response.status).toBe(403);
  });

  test('GET /api/records/:id returns single record (admin)', async () => {
    const response = await request(app)
      .get(`/api/records/${record1._id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.record.amount).toBe(1000);
  });

  test('GET /api/records/:id rejects viewer (403)', async () => {
    const response = await request(app)
      .get(`/api/records/${record1._id}`)
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(response.status).toBe(403);
  });

  test('GET /api/records filters by type', async () => {
    const response = await request(app)
      .get('/api/records?type=income')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.records.length).toBe(2);
  });

  test('GET /api/records filters by category', async () => {
    const response = await request(app)
      .get('/api/records?category=food')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.records.length).toBe(1);
  });

  test('GET /api/records filters by date range', async () => {
    const response = await request(app)
      .get('/api/records?startDate=2024-01-15&endDate=2024-01-16')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.records.length).toBe(2);
  });

  test('GET /api/records searches by notes', async () => {
    const response = await request(app)
      .get('/api/records?search=Salary')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.records.length).toBe(1);
    expect(response.body.records[0].notes).toBe('Record 1');
  });

  test('GET /api/records searches by category (case-insensitive)', async () => {
    const response = await request(app)
      .get('/api/records?search=FOOD')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.records.length).toBe(1);
    expect(response.body.records[0].category).toBe('food');
  });

  test('GET /api/records with pagination', async () => {
    const response = await request(app)
      .get('/api/records?page=1&limit=2')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.records.length).toBe(2);
    expect(response.body.pagination.page).toBe(1);
    expect(response.body.pagination.limit).toBe(2);
    expect(response.body.pagination.total).toBe(3);
    expect(response.body.pagination.totalPages).toBe(2);
    expect(response.body.pagination.hasNext).toBe(true);
    expect(response.body.pagination.hasPrev).toBe(false);
  });

  test('GET /api/records pagination page 2', async () => {
    const response = await request(app)
      .get('/api/records?page=2&limit=2')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.records.length).toBe(1);
    expect(response.body.pagination.page).toBe(2);
    expect(response.body.pagination.limit).toBe(2);
    expect(response.body.pagination.total).toBe(3);
    expect(response.body.pagination.totalPages).toBe(2);
    expect(response.body.pagination.hasNext).toBe(false);
    expect(response.body.pagination.hasPrev).toBe(true);
  });

  test('GET /api/records/:id viewer cannot access other user records', async () => {
    const response = await request(app)
      .get(`/api/records/${record2._id}`)
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(response.status).toBe(403);
  });
});

describe('Financial Records - Update', () => {
  let record;

  beforeEach(async () => {
    record = await FinancialRecord.create({
      userId: viewerId,
      amount: 1000,
      type: 'income',
      category: 'salary',
      date: new Date('2024-01-15'),
      notes: 'Original note',
    });
  });

  test('PUT /api/records/:id viewer cannot update records', async () => {
    const updateData = {
      amount: 1500,
      notes: 'Updated note',
    };

    const response = await request(app)
      .put(`/api/records/${record._id}`)
      .set('Authorization', `Bearer ${viewerToken}`)
      .send(updateData);

    expect(response.status).toBe(403);
  });

  test('PUT /api/records/:id analyst cannot update records', async () => {
    const updateData = {
      amount: 2000,
    };

    const response = await request(app)
      .put(`/api/records/${record._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send(updateData);

    expect(response.status).toBe(200);
    expect(response.body.record.amount).toBe(2000);
  });

  test('PUT /api/records/:id analyst cannot update records', async () => {
    const updateData = {
      amount: 2000,
    };

    const response = await request(app)
      .put(`/api/records/${record._id}`)
      .set('Authorization', `Bearer ${analystToken}`)
      .send(updateData);

    expect(response.status).toBe(403);
  });

  test('PUT /api/records/:id viewer cannot update other user records', async () => {
    const otherRecord = await FinancialRecord.create({
      userId: analystId,
      amount: 500,
      type: 'expense',
      category: 'food',
      date: new Date('2024-01-16'),
    });

    const response = await request(app)
      .put(`/api/records/${otherRecord._id}`)
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ amount: 1000 });

    expect(response.status).toBe(403);
  });

  test('PUT /api/records/:id rejects non-existent record', async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();

    const response = await request(app)
      .put(`/api/records/${fakeId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: 1000 });

    expect(response.status).toBe(404);
  });
});

describe('Financial Records - Delete', () => {
  let record;

  beforeEach(async () => {
    record = await FinancialRecord.create({
      userId: viewerId,
      amount: 1000,
      type: 'income',
      category: 'salary',
      date: new Date('2024-01-15'),
    });
  });

  test('DELETE /api/records/:id viewer cannot delete records', async () => {
    const response = await request(app)
      .delete(`/api/records/${record._id}`)
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(response.status).toBe(403);
  });

  test('DELETE /api/records/:id deletes record for admin', async () => {
    const response = await request(app)
      .delete(`/api/records/${record._id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
  });

  test('DELETE /api/records/:id analyst cannot delete records', async () => {
    const response = await request(app)
      .delete(`/api/records/${record._id}`)
      .set('Authorization', `Bearer ${analystToken}`);

    expect(response.status).toBe(403);
  });

  test('DELETE /api/records/:id viewer cannot delete other user records', async () => {
    const otherRecord = await FinancialRecord.create({
      userId: analystId,
      amount: 500,
      type: 'expense',
      category: 'food',
      date: new Date('2024-01-16'),
    });

    const response = await request(app)
      .delete(`/api/records/${otherRecord._id}`)
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(response.status).toBe(403);
  });
});
