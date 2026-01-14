const pollModel = require('../models/pollModel');
const { validatePoll, validateVote } = require('../utils/validators');

class PollController {
  // Create a new poll
  async createPoll(req, res, next) {
    try {
      // Validate request body
      const { error, value } = validatePoll(req.body);
      if (error) {
        return res.status(400).json({
          error: 'Validation failed',
          details: error.details.map(detail => detail.message)
        });
      }

      const { question, options } = value;

      // Create poll in database
      const poll = await pollModel.createPoll(question, options);

      res.status(201).json({
        success: true,
        data: poll,
        message: 'Poll created successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  // Get poll by ID
  async getPoll(req, res, next) {
    try {
      const pollId = parseInt(req.params.id);
      
      if (isNaN(pollId) || pollId <= 0) {
        return res.status(400).json({
          error: 'Invalid poll ID',
          message: 'Poll ID must be a positive integer'
        });
      }

      const poll = await pollModel.getPollById(pollId);

      if (!poll) {
        return res.status(404).json({
          error: 'Poll not found',
          message: `Poll with ID ${pollId} does not exist`
        });
      }

      res.status(200).json({
        success: true,
        data: poll
      });
    } catch (error) {
      next(error);
    }
  }

  // Cast a vote
  async castVote(req, res, next) {
    try {
      const pollId = parseInt(req.params.id);
      
      if (isNaN(pollId) || pollId <= 0) {
        return res.status(400).json({
          error: 'Invalid poll ID',
          message: 'Poll ID must be a positive integer'
        });
      }

      // Validate request body
      const { error, value } = validateVote(req.body);
      if (error) {
        return res.status(400).json({
          error: 'Validation failed',
          details: error.details.map(detail => detail.message)
        });
      }

      const { user_id, option_id } = value;

      // Cast vote
      const voteResult = await pollModel.castVote(pollId, user_id, option_id);

      res.status(200).json({
        success: true,
        data: voteResult,
        message: 'Vote cast successfully'
      });
    } catch (error) {
      if (error.message === 'Poll not found') {
        return res.status(404).json({
          error: 'Poll not found',
          message: error.message
        });
      }
      if (error.message === 'Option not found in this poll') {
        return res.status(404).json({
          error: 'Option not found',
          message: error.message
        });
      }
      if (error.message === 'User has already voted in this poll') {
        return res.status(409).json({
          error: 'Duplicate vote',
          message: error.message
        });
      }
      next(error);
    }
  }
}

module.exports = new PollController();