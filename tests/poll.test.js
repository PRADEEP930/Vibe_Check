const request = require('supertest');
const app = require('../src/app');
const db = require('../src/database');

describe('Vibe Check Polling API', () => {
  let testPollId;
  let testOptionIds = [];

  beforeAll(async () => {
    // Clean up database before tests
    await db.run('DELETE FROM votes');
    await db.run('DELETE FROM poll_options');
    await db.run('DELETE FROM polls');
  });

  afterAll(async () => {
    await db.close();
  });

  describe('POST /polls', () => {
    it('should create a new poll successfully', async () => {
      const pollData = {
        question: 'What is your favorite programming language?',
        options: ['JavaScript', 'Python', 'Go', 'Rust']
      };

      const response = await request(app)
        .post('/polls')
        .send(pollData)
        .expect('Content-Type', /json/)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.question).toBe(pollData.question);
      expect(response.body.data.options).toHaveLength(4);
      expect(response.body.data.options[0].vote_count).toBe(0);

      testPollId = response.body.data.id;
      testOptionIds = response.body.data.options.map(opt => opt.id);
    });

    it('should return 400 for invalid poll data', async () => {
      const invalidData = {
        question: 'AB', // Too short
        options: ['Only one option'] // Needs at least 2
      };

      const response = await request(app)
        .post('/polls')
        .send(invalidData)
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
      expect(response.body.details).toBeDefined();
    });

    it('should return 400 for missing required fields', async () => {
      const response = await request(app)
        .post('/polls')
        .send({})
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
    });
  });

  describe('GET /polls/:id', () => {
    it('should retrieve a poll successfully', async () => {
      // Make sure testPollId is set
      expect(testPollId).toBeDefined();
      
      const response = await request(app)
        .get(`/polls/${testPollId}`)
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(testPollId);
      expect(response.body.data.total_votes).toBe(0);
      expect(response.body.data.options).toHaveLength(4);
    });

    it('should return 404 for non-existent poll', async () => {
      const response = await request(app)
        .get('/polls/99999')
        .expect(404);

      expect(response.body.error).toBe('Poll not found');
    });

    it('should return 400 for invalid poll ID', async () => {
      const response = await request(app)
        .get('/polls/invalid')
        .expect(400);

      expect(response.body.error).toBe('Invalid poll ID');
    });
  });

  describe('POST /polls/:id/vote', () => {
    it('should allow a user to cast a vote', async () => {
      // Make sure we have a poll and option IDs
      expect(testPollId).toBeDefined();
      expect(testOptionIds.length).toBeGreaterThan(0);
      
      const voteData = {
        user_id: 'test_user_1',
        option_id: testOptionIds[0] // First option in our test poll
      };

      const response = await request(app)
        .post(`/polls/${testPollId}/vote`)
        .send(voteData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user_id).toBe(voteData.user_id);
      expect(response.body.data.total_votes).toBe(1);
    });

    it('should prevent duplicate votes from same user', async () => {
      const voteData = {
        user_id: 'test_user_1', // Same user as before
        option_id: testOptionIds[1] // Different option
      };

      const response = await request(app)
        .post(`/polls/${testPollId}/vote`)
        .send(voteData)
        .expect(409);

      expect(response.body.error).toBe('Duplicate vote');
      expect(response.body.message).toBe('User has already voted in this poll');
    });

    it('should allow different users to vote', async () => {
      const voteData = {
        user_id: 'test_user_2',
        option_id: testOptionIds[1]
      };

      const response = await request(app)
        .post(`/polls/${testPollId}/vote`)
        .send(voteData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user_id).toBe(voteData.user_id);
      expect(response.body.data.total_votes).toBe(2);
    });

    it('should return 404 for non-existent poll', async () => {
      const response = await request(app)
        .post('/polls/99999/vote')
        .send({ user_id: 'test', option_id: testOptionIds[0] })
        .expect(404);

      expect(response.body.error).toBe('Poll not found');
    });

    it('should return 404 for invalid option', async () => {
      const response = await request(app)
        .post(`/polls/${testPollId}/vote`)
        .send({ user_id: 'test_user_3', option_id: 999 })
        .expect(404);

      expect(response.body.error).toBe('Option not found');
    });

    it('should return 400 for invalid vote data', async () => {
      const response = await request(app)
        .post(`/polls/${testPollId}/vote`)
        .send({})
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
    });
  });
});