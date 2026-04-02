const FinancialRecord = require('../models/FinancialRecord');

const createRecord = async (req, res) => {
  // Only admin can create records
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied. Insufficient permissions.' });
  }

  const { amount, type, category, date, notes } = req.body;

  const record = await FinancialRecord.create({
    userId: req.user._id,
    amount,
    type,
    category,
    date: date || new Date(),
    notes,
  });

  res.status(201).json({ record: record.toJSON() });
};

const getRecords = async (req, res) => {
  // Viewers cannot access records list
  if (req.user.role === 'viewer') {
    return res.status(403).json({ error: 'Access denied. Insufficient permissions.' });
  }

  const { type, category, startDate, endDate, search, page = 1, limit = 10 } = req.query;

  const query = {};

  // Analysts see their own records only
  // Admin sees all records
  if (req.user.role === 'analyst') {
    query.userId = req.user._id;
  }

  if (type) {
    query.type = type;
  }

  if (category) {
    query.category = category;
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

  // Search by notes or category (case-insensitive)
  if (search) {
    query.$or = [
      { notes: { $regex: search, $options: 'i' } },
      { category: { $regex: search, $options: 'i' } },
    ];
  }

  // Pagination
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const skip = (pageNum - 1) * limitNum;

  // Get total count for pagination info
  const total = await FinancialRecord.countDocuments(query);

  const records = await FinancialRecord.find(query)
    .sort({ date: -1 })
    .skip(skip)
    .limit(limitNum);

  res.json({
    records: records.map(r => r.toJSON()),
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
      hasNext: pageNum * limitNum < total,
      hasPrev: pageNum > 1,
    },
  });
};

const getRecordById = async (req, res) => {
  // Viewers cannot access individual records
  if (req.user.role === 'viewer') {
    return res.status(403).json({ error: 'Access denied. Insufficient permissions.' });
  }

  const { id } = req.params;

  const record = await FinancialRecord.findById(id);
  if (!record) {
    return res.status(404).json({ error: 'Record not found' });
  }

  // Analysts can only view their own records
  if (req.user.role === 'analyst' && record.userId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ error: 'Access denied. Insufficient permissions.' });
  }

  res.json({ record: record.toJSON() });
};

const updateRecord = async (req, res) => {
  const { id } = req.params;
  const { amount, type, category, date, notes } = req.body;

  // Viewers cannot update records
  if (req.user.role === 'viewer') {
    return res.status(403).json({ error: 'Access denied. Insufficient permissions.' });
  }

  const record = await FinancialRecord.findById(id);
  if (!record) {
    return res.status(404).json({ error: 'Record not found' });
  }

  // Only admin can update records (analysts are read-only)
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied. Insufficient permissions.' });
  }

  if (amount !== undefined) record.amount = amount;
  if (type !== undefined) record.type = type;
  if (category !== undefined) record.category = category;
  if (date !== undefined) record.date = date;
  if (notes !== undefined) record.notes = notes;

  await record.save();

  res.json({ record: record.toJSON() });
};

const deleteRecord = async (req, res) => {
  const { id } = req.params;

  // Only admin can delete records
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied. Insufficient permissions.' });
  }

  const record = await FinancialRecord.findById(id);
  if (!record) {
    return res.status(404).json({ error: 'Record not found' });
  }

  await FinancialRecord.deleteOne({ _id: id });

  res.json({ message: 'Record deleted successfully' });
};

module.exports = {
  createRecord,
  getRecords,
  getRecordById,
  updateRecord,
  deleteRecord,
};
