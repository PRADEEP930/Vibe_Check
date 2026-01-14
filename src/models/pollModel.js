const db = require('../database');

class PollModel {
  // Create a new poll with options
  async createPoll(question, options) {
    try {
      // Start transaction
      await db.run('BEGIN TRANSACTION');

      // Insert poll
      const pollResult = await db.run(
        'INSERT INTO polls (question) VALUES (?)',
        [question]
      );
      const pollId = pollResult.id;

      // Insert options
      const optionPromises = options.map(async (optionText) => {
        const optionResult = await db.run(
          'INSERT INTO poll_options (poll_id, option_text) VALUES (?, ?)',
          [pollId, optionText]
        );
        return {
          id: optionResult.id,
          text: optionText,
          vote_count: 0
        };
      });

      const pollOptions = await Promise.all(optionPromises);

      // Commit transaction
      await db.run('COMMIT');

      return {
        id: pollId,
        question,
        options: pollOptions,
        created_at: new Date().toISOString()
      };
    } catch (error) {
      // Rollback on error
      await db.run('ROLLBACK');
      throw error;
    }
  }

  // Get poll by ID with options and vote counts
  async getPollById(id) {
    try {
      // Get poll
      const poll = await db.get(
        'SELECT id, question, created_at FROM polls WHERE id = ?',
        [id]
      );

      if (!poll) {
        return null;
      }

      // Get options with vote counts
      const options = await db.all(
        `SELECT id, option_text as text, vote_count 
         FROM poll_options 
         WHERE poll_id = ? 
         ORDER BY id`,
        [id]
      );

      // Calculate total votes
      const totalVotes = options.reduce((sum, option) => sum + option.vote_count, 0);

      return {
        ...poll,
        options,
        total_votes: totalVotes
      };
    } catch (error) {
      throw error;
    }
  }

  // Cast a vote
  async castVote(pollId, userId, optionId) {
    try {
      // Check if poll exists
      const poll = await db.get('SELECT id FROM polls WHERE id = ?', [pollId]);
      if (!poll) {
        throw new Error('Poll not found');
      }

      // Check if option exists and belongs to this poll
      const option = await db.get(
        'SELECT id FROM poll_options WHERE id = ? AND poll_id = ?',
        [optionId, pollId]
      );
      if (!option) {
        throw new Error('Option not found in this poll');
      }

      // Check if user has already voted in this poll
      const existingVote = await db.get(
        'SELECT id FROM votes WHERE poll_id = ? AND user_id = ?',
        [pollId, userId]
      );

      if (existingVote) {
        throw new Error('User has already voted in this poll');
      }

      // Start transaction
      await db.run('BEGIN TRANSACTION');

      try {
        // Insert vote
        await db.run(
          'INSERT INTO votes (poll_id, user_id, option_id) VALUES (?, ?, ?)',
          [pollId, userId, optionId]
        );

        // Update vote count
        await db.run(
          'UPDATE poll_options SET vote_count = vote_count + 1 WHERE id = ?',
          [optionId]
        );

        // Commit transaction
        await db.run('COMMIT');

        // Get updated option
        const updatedOption = await db.get(
          'SELECT id, option_text as text, vote_count FROM poll_options WHERE id = ?',
          [optionId]
        );

        // Get total votes for this poll
        const options = await db.all(
          'SELECT vote_count FROM poll_options WHERE poll_id = ?',
          [pollId]
        );
        const totalVotes = options.reduce((sum, opt) => sum + opt.vote_count, 0);

        return {
          poll_id: pollId,
          user_id: userId,
          option: updatedOption,
          total_votes: totalVotes
        };
      } catch (error) {
        // Rollback on error
        await db.run('ROLLBACK');
        
        // Check if it's a unique constraint violation
        if (error.message.includes('UNIQUE constraint failed')) {
          throw new Error('User has already voted in this poll');
        }
        throw error;
      }
    } catch (error) {
      throw error;
    }
  }
}

module.exports = new PollModel();