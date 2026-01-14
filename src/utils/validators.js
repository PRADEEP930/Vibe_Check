const Joi = require('joi');

const pollSchema = Joi.object({
  question: Joi.string()
    .min(3)
    .max(500)
    .required()
    .messages({
      'string.base': 'Question must be a string',
      'string.empty': 'Question cannot be empty',
      'string.min': 'Question must be at least 3 characters long',
      'string.max': 'Question cannot exceed 500 characters',
      'any.required': 'Question is required'
    }),
  options: Joi.array()
    .items(Joi.string().min(1).max(200))
    .min(2)
    .max(10)
    .required()
    .messages({
      'array.base': 'Options must be an array',
      'array.min': 'At least 2 options are required',
      'array.max': 'Maximum 10 options allowed',
      'string.base': 'Each option must be a string',
      'string.min': 'Option cannot be empty',
      'string.max': 'Option cannot exceed 200 characters',
      'any.required': 'Options are required'
    })
});

const voteSchema = Joi.object({
  user_id: Joi.string()
    .min(1)
    .max(100)
    .required()
    .messages({
      'string.base': 'User ID must be a string',
      'string.empty': 'User ID cannot be empty',
      'string.max': 'User ID cannot exceed 100 characters',
      'any.required': 'User ID is required'
    }),
  option_id: Joi.number()
    .integer()
    .positive()
    .required()
    .messages({
      'number.base': 'Option ID must be a number',
      'number.integer': 'Option ID must be an integer',
      'number.positive': 'Option ID must be positive',
      'any.required': 'Option ID is required'
    })
});

const validatePoll = (data) => {
  return pollSchema.validate(data, { abortEarly: false });
};

const validateVote = (data) => {
  return voteSchema.validate(data, { abortEarly: false });
};

module.exports = {
  validatePoll,
  validateVote
};