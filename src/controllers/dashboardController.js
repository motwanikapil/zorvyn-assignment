const FinancialRecord = require('../models/FinancialRecord');

const getSummary = async (req, res) => {
  const { type, startDate, endDate } = req.query;

  const query = {};

  // Viewers see their own data only
  // Analysts and Admin see all data
  if (req.user.role === 'viewer') {
    query.userId = req.user._id;
  }

  if (type) {
    query.type = type;
  }

  if (startDate || endDate) {
    query.date = {};
    if (startDate) {
      query.date.$gte = new Date(startDate);
    }
    if (endDate) {
      query.date.$lte = new Date(endDate);
    }
  }

  const records = await FinancialRecord.find(query);

  const totalIncome = records
    .filter(r => r.type === 'income')
    .reduce((sum, r) => sum + r.amount, 0);

  const totalExpenses = records
    .filter(r => r.type === 'expense')
    .reduce((sum, r) => sum + r.amount, 0);

  const netBalance = totalIncome - totalExpenses;

  res.json({
    summary: {
      totalIncome,
      totalExpenses,
      netBalance,
      recordCount: records.length,
    },
  });
};

const getCategories = async (req, res) => {
  const { type } = req.query;

  const query = {};

  // Viewers see their own data only
  // Analysts and Admin see all data
  if (req.user.role === 'viewer') {
    query.userId = req.user._id;
  }

  if (type) {
    query.type = type;
  }

  const categoryData = await FinancialRecord.aggregate([
    { $match: query },
    {
      $group: {
        _id: { category: '$category', type: '$type' },
        total: { $sum: '$amount' },
        count: { $sum: 1 },
      },
    },
    {
      $project: {
        _id: 0,
        category: '$_id.category',
        type: '$_id.type',
        total: 1,
        count: 1,
      },
    },
    { $sort: { total: -1 } },
  ]);

  res.json({ categories: categoryData });
};

const getTrends = async (req, res) => {
  const { year } = req.query;

  const query = {};

  // Viewers see their own data only
  // Analysts and Admin see all data
  if (req.user.role === 'viewer') {
    query.userId = req.user._id;
  }

  if (year) {
    const startOfYear = new Date(year, 0, 1);
    const endOfYear = new Date(year, 11, 31);
    query.date = { $gte: startOfYear, $lte: endOfYear };
  }

  const trendsData = await FinancialRecord.aggregate([
    { $match: query },
    {
      $group: {
        _id: {
          year: { $year: '$date' },
          month: { $month: '$date' },
          type: '$type',
        },
        total: { $sum: '$amount' },
      },
    },
    {
      $group: {
        _id: { year: '$_id.year', month: '$_id.month' },
        income: {
          $sum: { $cond: [{ $eq: ['$_id.type', 'income'] }, '$total', 0] },
        },
        expenses: {
          $sum: { $cond: [{ $eq: ['$_id.type', 'expense'] }, '$total', 0] },
        },
      },
    },
    {
      $project: {
        _id: 0,
        year: '$_id.year',
        month: '$_id.month',
        income: 1,
        expenses: 1,
      },
    },
    { $sort: { year: 1, month: 1 } },
  ]);

  res.json({ trends: trendsData });
};

const getRecentActivity = async (req, res) => {
  const { limit = 10 } = req.query;

  const query = {};

  // Viewers see their own data only
  // Analysts and Admin see all data
  if (req.user.role === 'viewer') {
    query.userId = req.user._id;
  }

  const activities = await FinancialRecord.find(query)
    .sort({ date: -1, createdAt: -1 })
    .limit(parseInt(limit))
    .populate('userId', 'name email');

  res.json({ activities: activities.map(a => a.toJSON()) });
};

module.exports = {
  getSummary,
  getCategories,
  getTrends,
  getRecentActivity,
};
