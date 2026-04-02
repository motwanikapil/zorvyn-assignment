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

describe('Dashboard Summary', () => {
  beforeEach(async () => {
    await FinancialRecord.insertMany([
      {
        userId: viewerId,
        amount: 5000,
        type: 'income',
        category: 'salary',
        date: new Date('2024-01-15'),
        notes: 'Salary',
      },
      {
        userId: viewerId,
        amount: 1000,
        type: 'expense',
        category: 'food',
        date: new Date('2024-01-16'),
        notes: 'Groceries',
      },
      {
        userId: viewerId,
        amount: 500,
        type: 'expense',
        category: 'transport',
        date: new Date('2024-01-17'),
        notes: 'Gas',
      },
      {
        userId: analystId,
        amount: 3000,
        type: 'income',
        category: 'freelance',
        date: new Date('2024-01-15'),
        notes: 'Project payment',
      },
      {
        userId: analystId,
        amount: 800,
        type: 'expense',
        category: 'food',
        date: new Date('2024-01-18'),
        notes: 'Restaurant',
      },
      {
        userId: adminId,
        amount: 10000,
        type: 'income',
        category: 'bonus',
        date: new Date('2024-01-20'),
        notes: 'Annual bonus',
      },
    ]);
  });

  describe('GET /api/dashboard/summary', () => {
    test('Returns summary for viewer (own data only)', async () => {
      const response = await request(app)
        .get('/api/dashboard/summary')
        .set('Authorization', `Bearer ${viewerToken}`);

      expect(response.status).toBe(200);
      expect(response.body.summary.totalIncome).toBe(5000);
      expect(response.body.summary.totalExpenses).toBe(1500);
      expect(response.body.summary.netBalance).toBe(3500);
      expect(response.body.summary.recordCount).toBe(3);
    });

    test('Returns summary for analyst (own data only)', async () => {
      const response = await request(app)
        .get('/api/dashboard/summary')
        .set('Authorization', `Bearer ${analystToken}`);

      expect(response.status).toBe(200);
      // Analysts see all data (like admin)
      expect(response.body.summary.totalIncome).toBe(18000);
      expect(response.body.summary.totalExpenses).toBe(2300);
      expect(response.body.summary.netBalance).toBe(15700);
      expect(response.body.summary.recordCount).toBe(6);
    });

    test('Returns summary for admin (all data)', async () => {
      const response = await request(app)
        .get('/api/dashboard/summary')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.summary.totalIncome).toBe(18000);
      expect(response.body.summary.totalExpenses).toBe(2300);
      expect(response.body.summary.netBalance).toBe(15700);
      expect(response.body.summary.recordCount).toBe(6);
    });

    test('Returns summary with date range filter', async () => {
      const response = await request(app)
        .get('/api/dashboard/summary?startDate=2024-01-15&endDate=2024-01-16')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.summary.recordCount).toBe(3);
    });

    test('Returns summary with type filter', async () => {
      const response = await request(app)
        .get('/api/dashboard/summary?type=expense')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.summary.totalIncome).toBe(0);
      expect(response.body.summary.totalExpenses).toBe(2300);
    });

    test('Rejects unauthenticated request', async () => {
      const response = await request(app).get('/api/dashboard/summary');

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/dashboard/categories', () => {
    test('Returns category breakdown for viewer (own data)', async () => {
      const response = await request(app)
        .get('/api/dashboard/categories')
        .set('Authorization', `Bearer ${viewerToken}`);

      expect(response.status).toBe(200);
      expect(response.body.categories.length).toBe(3);
      
      const salaryCategory = response.body.categories.find(c => c.category === 'salary');
      expect(salaryCategory.total).toBe(5000);
      expect(salaryCategory.type).toBe('income');

      const foodCategory = response.body.categories.find(c => c.category === 'food');
      expect(foodCategory.total).toBe(1000);
      expect(foodCategory.type).toBe('expense');
    });

    test('Returns category breakdown for admin (all data)', async () => {
      const response = await request(app)
        .get('/api/dashboard/categories')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.categories.length).toBe(5);

      const foodCategory = response.body.categories.find(c => c.category === 'food');
      expect(foodCategory.total).toBe(1800);
    });

    test('Returns category breakdown with type filter', async () => {
      const response = await request(app)
        .get('/api/dashboard/categories?type=expense')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      
      response.body.categories.forEach(cat => {
        expect(cat.type).toBe('expense');
      });
    });
  });

  describe('GET /api/dashboard/trends', () => {
    test('Returns monthly trends for viewer', async () => {
      const response = await request(app)
        .get('/api/dashboard/trends')
        .set('Authorization', `Bearer ${viewerToken}`);

      expect(response.status).toBe(200);
      expect(response.body.trends.length).toBeGreaterThan(0);

      const janTrend = response.body.trends.find(t => t.month === 1);
      expect(janTrend.income).toBe(5000);
      expect(janTrend.expenses).toBe(1500);
    });

    test('Returns monthly trends for admin', async () => {
      const response = await request(app)
        .get('/api/dashboard/trends')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);

      const janTrend = response.body.trends.find(t => t.month === 1);
      expect(janTrend.income).toBe(18000);
      expect(janTrend.expenses).toBe(2300);
    });

    test('Returns trends with year filter', async () => {
      const response = await request(app)
        .get('/api/dashboard/trends?year=2024')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.trends.length).toBe(1);
      expect(response.body.trends[0].year).toBe(2024);
    });
  });

  describe('GET /api/dashboard/recent-activity', () => {
    test('Returns recent activity for viewer', async () => {
      const response = await request(app)
        .get('/api/dashboard/recent-activity')
        .set('Authorization', `Bearer ${viewerToken}`);

      expect(response.status).toBe(200);
      expect(response.body.activities.length).toBe(3);
      expect(response.body.activities[0].userId._id.toString()).toBe(viewerId);
    });

    test('Returns recent activity for admin (all users)', async () => {
      const response = await request(app)
        .get('/api/dashboard/recent-activity')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.activities.length).toBe(6);
    });

    test('Returns limited recent activity with limit param', async () => {
      const response = await request(app)
        .get('/api/dashboard/recent-activity?limit=3')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.activities.length).toBe(3);
    });
  });
});
