const Joi = require('joi');

const recordSchema = Joi.object({
  amount: Joi.number().min(0).required(),
  type: Joi.string().valid('income', 'expense').required(),
  category: Joi.string().required().trim(),
  date: Joi.date().iso(),
  notes: Joi.string().max(500).allow('', null),
});

const updateRecordSchema = Joi.object({
  amount: Joi.number().min(0),
  type: Joi.string().valid('income', 'expense'),
  category: Joi.string().trim(),
  date: Joi.date().iso(),
  notes: Joi.string().max(500).allow('', null),
});

const validateRecord = (req, res, next) => {
  const { error } = recordSchema.validate(req.body, { abortEarly: false });

  if (error) {
    const errors = error.details.map((detail) => detail.message);
    return res.status(400).json({ error: errors.join(', ') });
  }

  next();
};

const validateUpdateRecord = (req, res, next) => {
  const { error } = updateRecordSchema.validate(req.body, { abortEarly: false });

  if (error) {
    const errors = error.details.map((detail) => detail.message);
    return res.status(400).json({ error: errors.join(', ') });
  }

  next();
};

module.exports = {
  validateRecord,
  validateUpdateRecord,
};
