const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const app = require('../../src/app');
const User = require('../../src/models/User');
const bcrypt = require('bcryptjs');

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);
});

afterEach(async () => {
  await User.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('User Registration', () => {
  test('POST /api/auth/register creates a new user with viewer role by default', async () => {
    const userData = {
      name: 'Test User',
      email: 'test@example.com',
      password: 'password123',
    };

    const response = await request(app)
      .post('/api/auth/register')
      .send(userData);

    expect(response.status).toBe(201);
    expect(response.body.user.name).toBe('Test User');
    expect(response.body.user.email).toBe('test@example.com');
    expect(response.body.user.role).toBe('viewer');
    expect(response.body.token).toBeDefined();
  });

  test('POST /api/auth/register ignores role parameter (always viewer)', async () => {
    const userData = {
      name: 'Analyst User',
      email: 'analyst@example.com',
      password: 'password123',
      role: 'analyst',
    };

    const response = await request(app)
      .post('/api/auth/register')
      .send(userData);

    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe('viewer');
  });

  test('POST /api/auth/register rejects duplicate email', async () => {
    const userData = {
      name: 'Test User',
      email: 'test@example.com',
      password: 'password123',
    };

    await request(app).post('/api/auth/register').send(userData);

    const response = await request(app)
      .post('/api/auth/register')
      .send(userData);

    expect(response.status).toBe(400);
    expect(response.body.error).toContain('Email');
  });

  test('POST /api/auth/register rejects invalid email format', async () => {
    const userData = {
      name: 'Test User',
      email: 'invalid-email',
      password: 'password123',
    };

    const response = await request(app)
      .post('/api/auth/register')
      .send(userData);

    expect(response.status).toBe(400);
  });

  test('POST /api/auth/register rejects weak password', async () => {
    const userData = {
      name: 'Test User',
      email: 'test@example.com',
      password: '123',
    };

    const response = await request(app)
      .post('/api/auth/register')
      .send(userData);

    expect(response.status).toBe(400);
  });

  test('POST /api/auth/register rejects missing required fields', async () => {
    const userData = {
      name: 'Test User',
    };

    const response = await request(app)
      .post('/api/auth/register')
      .send(userData);

    expect(response.status).toBe(400);
  });
});

describe('User Login', () => {
  beforeEach(async () => {
    const hashedPassword = await bcrypt.hash('password123', 10);
    await User.create({
      name: 'Test User',
      email: 'test@example.com',
      password: hashedPassword,
      role: 'viewer',
      status: 'active',
    });
  });

  test('POST /api/auth/login returns token for valid credentials', async () => {
    const credentials = {
      email: 'test@example.com',
      password: 'password123',
    };

    const response = await request(app)
      .post('/api/auth/login')
      .send(credentials);

    expect(response.status).toBe(200);
    expect(response.body.token).toBeDefined();
    expect(response.body.user.email).toBe('test@example.com');
  });

  test('POST /api/auth/login rejects invalid email', async () => {
    const credentials = {
      email: 'wrong@example.com',
      password: 'password123',
    };

    const response = await request(app)
      .post('/api/auth/login')
      .send(credentials);

    expect(response.status).toBe(401);
  });

  test('POST /api/auth/login rejects invalid password', async () => {
    const credentials = {
      email: 'test@example.com',
      password: 'wrongpassword',
    };

    const response = await request(app)
      .post('/api/auth/login')
      .send(credentials);

    expect(response.status).toBe(401);
  });

  test('POST /api/auth/login rejects inactive user', async () => {
    await User.updateOne(
      { email: 'test@example.com' },
      { $set: { status: 'inactive' } }
    );

    const credentials = {
      email: 'test@example.com',
      password: 'password123',
    };

    const response = await request(app)
      .post('/api/auth/login')
      .send(credentials);

    expect(response.status).toBe(403);
  });
});

describe('Get User Profile', () => {
  let authToken;
  let userId;

  beforeEach(async () => {
    const hashedPassword = await bcrypt.hash('password123', 10);
    const user = await User.create({
      name: 'Test User',
      email: 'test@example.com',
      password: hashedPassword,
      role: 'viewer',
      status: 'active',
    });
    userId = user._id.toString();

    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'password123' });

    authToken = loginResponse.body.token;
  });

  test('GET /api/users/profile returns current user data', async () => {
    const response = await request(app)
      .get('/api/users/profile')
      .set('Authorization', `Bearer ${authToken}`);

    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe('test@example.com');
    expect(response.body.user.name).toBe('Test User');
  });

  test('GET /api/users/profile rejects unauthenticated request', async () => {
    const response = await request(app).get('/api/users/profile');

    expect(response.status).toBe(401);
  });

  test('GET /api/users/profile rejects invalid token', async () => {
    const response = await request(app)
      .get('/api/users/profile')
      .set('Authorization', 'Bearer invalid-token');

    expect(response.status).toBe(401);
  });
});

describe('Update User', () => {
  let authToken;
  let userId;

  beforeEach(async () => {
    const hashedPassword = await bcrypt.hash('password123', 10);
    const user = await User.create({
      name: 'Test User',
      email: 'test@example.com',
      password: hashedPassword,
      role: 'viewer',
      status: 'active',
    });
    userId = user._id.toString();

    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'password123' });

    authToken = loginResponse.body.token;
  });

  test('PUT /api/users/:id updates user name', async () => {
    const updateData = { name: 'Updated Name' };

    const response = await request(app)
      .put(`/api/users/${userId}`)
      .set('Authorization', `Bearer ${authToken}`)
      .send(updateData);

    expect(response.status).toBe(200);
    expect(response.body.user.name).toBe('Updated Name');
  });

  test('PUT /api/users/:id allows user to update their own profile', async () => {
    const updateData = { name: 'My New Name' };

    const response = await request(app)
      .put('/api/users/me')
      .set('Authorization', `Bearer ${authToken}`)
      .send(updateData);

    expect(response.status).toBe(200);
    expect(response.body.user.name).toBe('My New Name');
  });

  test('PUT /api/users/:id rejects updating email', async () => {
    const updateData = { email: 'newemail@example.com' };

    const response = await request(app)
      .put(`/api/users/${userId}`)
      .set('Authorization', `Bearer ${authToken}`)
      .send(updateData);

    expect(response.status).toBe(400);
  });

  test('PUT /api/users/:id rejects non-existent user', async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();
    const updateData = { name: 'Updated Name' };

    const response = await request(app)
      .put(`/api/users/${fakeId}`)
      .set('Authorization', `Bearer ${authToken}`)
      .send(updateData);

    expect(response.status).toBe(404);
  });
});

describe('Admin Role Management', () => {
  let adminToken;
  let viewerUser;

  beforeEach(async () => {
    const hashedPassword = await bcrypt.hash('password123', 10);

    const adminUser = await User.create({
      name: 'Admin',
      email: `admin.${Date.now()}@example.com`,
      password: hashedPassword,
      role: 'admin',
      status: 'active',
    });

    viewerUser = await User.create({
      name: 'Viewer User',
      email: `viewer.${Date.now()}@example.com`,
      password: hashedPassword,
      role: 'viewer',
      status: 'active',
    });

    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({ email: adminUser.email, password: 'password123' });

    adminToken = loginResponse.body.token;
  });

  test('Admin can change user role', async () => {
    const updateData = { role: 'analyst' };

    const response = await request(app)
      .put(`/api/users/${viewerUser._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send(updateData);

    expect(response.status).toBe(200);
    expect(response.body.user.role).toBe('analyst');
  });

  test('Admin can change user status', async () => {
    const updateData = { status: 'inactive' };

    const response = await request(app)
      .put(`/api/users/${viewerUser._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send(updateData);

    expect(response.status).toBe(200);
    expect(response.body.user.status).toBe('inactive');
  });

  test('Non-admin cannot change role', async () => {
    const viewerLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: viewerUser.email, password: 'password123' });

    const response = await request(app)
      .put(`/api/users/${viewerUser._id}`)
      .set('Authorization', `Bearer ${viewerLogin.body.token}`)
      .send({ role: 'admin' });

    expect(response.status).toBe(200);
    const updatedUser = await User.findById(viewerUser._id);
    expect(updatedUser.role).toBe('viewer');
  });
});
