const express = require('express');
const router = express.Router();
const pollController = require('../controllers/pollController');

// Create a new poll
router.post('/', pollController.createPoll);

// Get specific poll details
router.get('/:id', pollController.getPoll);

// Cast a vote in a poll
router.post('/:id/vote', pollController.castVote);

module.exports = router;