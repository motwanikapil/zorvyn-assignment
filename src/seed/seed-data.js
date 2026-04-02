require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const config = require('../config/index');
const User = require('../models/User');
const FinancialRecord = require('../models/FinancialRecord');

const sampleRecords = {
  viewer: [
    {
      amount: 5000,
      type: 'income',
      category: 'salary',
      date: new Date('2024-01-15'),
      notes: 'Monthly salary',
    },
    {
      amount: 150,
      type: 'expense',
      category: 'groceries',
      date: new Date('2024-01-18'),
      notes: 'Weekly groceries',
    },
    {
      amount: 80,
      type: 'expense',
      category: 'utilities',
      date: new Date('2024-01-20'),
      notes: 'Electric bill',
    },
    {
      amount: 200,
      type: 'expense',
      category: 'entertainment',
      date: new Date('2024-01-22'),
      notes: 'Concert tickets',
    },
    {
      amount: 3000,
      type: 'income',
      category: 'freelance',
      date: new Date('2024-02-10'),
      notes: 'Website development project',
    },
    {
      amount: 120,
      type: 'expense',
      category: 'transport',
      date: new Date('2024-02-15'),
      notes: 'Gas for car',
    },
    {
      amount: 90,
      type: 'expense',
      category: 'groceries',
      date: new Date('2024-02-20'),
      notes: 'Grocery shopping',
    },
    {
      amount: 250,
      type: 'expense',
      category: 'shopping',
      date: new Date('2024-02-25'),
      notes: 'New clothes',
    },
    {
      amount: 4500,
      type: 'income',
      category: 'salary',
      date: new Date('2024-03-15'),
      notes: 'Monthly salary with bonus',
    },
    {
      amount: 180,
      type: 'expense',
      category: 'utilities',
      date: new Date('2024-03-20'),
      notes: 'Water and electricity',
    },
  ],
  analyst: [
    {
      amount: 4000,
      type: 'income',
      category: 'freelance',
      date: new Date('2024-01-10'),
      notes: 'Web development project',
    },
    {
      amount: 3500,
      type: 'income',
      category: 'consulting',
      date: new Date('2024-01-25'),
      notes: 'Business consulting',
    },
    {
      amount: 500,
      type: 'expense',
      category: 'software',
      date: new Date('2024-01-12'),
      notes: 'Development tools subscription',
    },
    {
      amount: 300,
      type: 'expense',
      category: 'transport',
      date: new Date('2024-01-28'),
      notes: 'Client meetings travel',
    },
    {
      amount: 5500,
      type: 'income',
      category: 'freelance',
      date: new Date('2024-02-15'),
      notes: 'Mobile app development',
    },
    {
      amount: 200,
      type: 'expense',
      category: 'software',
      date: new Date('2024-02-18'),
      notes: 'Cloud hosting services',
    },
    {
      amount: 4000,
      type: 'income',
      category: 'consulting',
      date: new Date('2024-03-05'),
      notes: 'Strategy consulting',
    },
    {
      amount: 150,
      type: 'expense',
      category: 'entertainment',
      date: new Date('2024-03-10'),
      notes: 'Conference tickets',
    },
    {
      amount: 6000,
      type: 'income',
      category: 'freelance',
      date: new Date('2024-03-20'),
      notes: 'E-commerce platform project',
    },
    {
      amount: 350,
      type: 'expense',
      category: 'equipment',
      date: new Date('2024-03-25'),
      notes: 'New keyboard and mouse',
    },
  ],
  admin: [
    {
      amount: 8000,
      type: 'income',
      category: 'salary',
      date: new Date('2024-01-15'),
      notes: 'Monthly salary',
    },
    {
      amount: 2000,
      type: 'income',
      category: 'bonus',
      date: new Date('2024-01-31'),
      notes: 'Performance bonus',
    },
    {
      amount: 1200,
      type: 'expense',
      category: 'rent',
      date: new Date('2024-01-01'),
      notes: 'Monthly rent',
    },
    {
      amount: 400,
      type: 'expense',
      category: 'groceries',
      date: new Date('2024-01-15'),
      notes: 'Grocery shopping',
    },
    {
      amount: 600,
      type: 'expense',
      category: 'insurance',
      date: new Date('2024-01-10'),
      notes: 'Health insurance',
    },
    {
      amount: 1500,
      type: 'income',
      category: 'investment',
      date: new Date('2024-02-01'),
      notes: 'Dividend payment',
    },
    {
      amount: 8000,
      type: 'income',
      category: 'salary',
      date: new Date('2024-02-15'),
      notes: 'Monthly salary',
    },
    {
      amount: 1200,
      type: 'expense',
      category: 'rent',
      date: new Date('2024-02-01'),
      notes: 'Monthly rent',
    },
    {
      amount: 350,
      type: 'expense',
      category: 'utilities',
      date: new Date('2024-02-20'),
      notes: 'Electricity and water',
    },
    {
      amount: 500,
      type: 'expense',
      category: 'entertainment',
      date: new Date('2024-02-25'),
      notes: 'Weekend getaway',
    },
    {
      amount: 3000,
      type: 'income',
      category: 'bonus',
      date: new Date('2024-03-15'),
      notes: 'Quarterly bonus',
    },
    {
      amount: 8000,
      type: 'income',
      category: 'salary',
      date: new Date('2024-03-15'),
      notes: 'Monthly salary',
    },
    {
      amount: 1200,
      type: 'expense',
      category: 'rent',
      date: new Date('2024-03-01'),
      notes: 'Monthly rent',
    },
    {
      amount: 800,
      type: 'expense',
      category: 'groceries',
      date: new Date('2024-03-10'),
      notes: 'Bulk grocery shopping',
    },
    {
      amount: 2000,
      type: 'income',
      category: 'investment',
      date: new Date('2024-03-20'),
      notes: 'Stock dividends',
    },
  ],
};

const seedData = async () => {
  try {
    await mongoose.connect(config.mongodbUri);
    console.log('Connected to MongoDB');

    await User.deleteMany({});
    await FinancialRecord.deleteMany({});
    console.log('Cleared existing data');

    const hashedPassword = await bcrypt.hash('password123', 10);

    const users = await User.create([
      {
        name: 'Viewer User',
        email: 'viewer@zorvyn.com',
        password: hashedPassword,
        role: 'viewer',
        status: 'active',
      },
      {
        name: 'Analyst User',
        email: 'analyst@zorvyn.com',
        password: hashedPassword,
        role: 'analyst',
        status: 'active',
      },
      {
        name: 'Admin User',
        email: 'admin@zorvyn.com',
        password: hashedPassword,
        role: 'admin',
        status: 'active',
      },
    ]);

    console.log('\nCreated users:');
    console.log('  Viewer:  viewer@zorvyn.com / password123');
    console.log('  Analyst: analyst@zorvyn.com / password123');
    console.log('  Admin:   admin@zorvyn.com / password123');

    const viewerRecords = await FinancialRecord.insertMany(
      sampleRecords.viewer.map(r => ({ ...r, userId: users[0]._id }))
    );

    const analystRecords = await FinancialRecord.insertMany(
      sampleRecords.analyst.map(r => ({ ...r, userId: users[1]._id }))
    );

    const adminRecords = await FinancialRecord.insertMany(
      sampleRecords.admin.map(r => ({ ...r, userId: users[2]._id }))
    );

    console.log('\nCreated financial records:');
    console.log(`  Viewer:  ${viewerRecords.length} records`);
    console.log(`  Analyst: ${analystRecords.length} records`);
    console.log(`  Admin:   ${adminRecords.length} records`);
    console.log(`  TOTAL:   ${viewerRecords.length + analystRecords.length + adminRecords.length} records`);

    const viewerIncome = sampleRecords.viewer.filter(r => r.type === 'income').reduce((sum, r) => sum + r.amount, 0);
    const viewerExpenses = sampleRecords.viewer.filter(r => r.type === 'expense').reduce((sum, r) => sum + r.amount, 0);
    const analystIncome = sampleRecords.analyst.filter(r => r.type === 'income').reduce((sum, r) => sum + r.amount, 0);
    const analystExpenses = sampleRecords.analyst.filter(r => r.type === 'expense').reduce((sum, r) => sum + r.amount, 0);
    const adminIncome = sampleRecords.admin.filter(r => r.type === 'income').reduce((sum, r) => sum + r.amount, 0);
    const adminExpenses = sampleRecords.admin.filter(r => r.type === 'expense').reduce((sum, r) => sum + r.amount, 0);

    console.log('\nSummary by User:');
    console.log(`  Viewer:  Income: $${viewerIncome.toLocaleString()} | Expenses: $${viewerExpenses.toLocaleString()} | Net: $${(viewerIncome - viewerExpenses).toLocaleString()}`);
    console.log(`  Analyst: Income: $${analystIncome.toLocaleString()} | Expenses: $${analystExpenses.toLocaleString()} | Net: $${(analystIncome - analystExpenses).toLocaleString()}`);
    console.log(`  Admin:   Income: $${adminIncome.toLocaleString()} | Expenses: $${adminExpenses.toLocaleString()} | Net: $${(adminIncome - adminExpenses).toLocaleString()}`);

    const totalIncome = viewerIncome + analystIncome + adminIncome;
    const totalExpenses = viewerExpenses + analystExpenses + adminExpenses;
    console.log(`\n  TOTAL:   Income: $${totalIncome.toLocaleString()} | Expenses: $${totalExpenses.toLocaleString()} | Net: $${(totalIncome - totalExpenses).toLocaleString()}`);

    await mongoose.disconnect();
    console.log('\nSeed completed successfully!');
  } catch (error) {
    console.error('Seed error:', error.message);
    process.exit(1);
  }
};

seedData();
