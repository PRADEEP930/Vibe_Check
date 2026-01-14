# Vibe_Check
A simple REST API for a real-time polling system where users can create polls and cast votes.

## Features
- Create polls with multiple options
- Retrieve poll details with current vote counts
- Cast votes with user validation (one vote per user per poll)
- Real-time vote tracking

## Tech Stack
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: SQLite3
- **Validation**: Joi

## Database Schema
```sql
polls (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  question TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)

poll_options (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  poll_id INTEGER NOT NULL,
  option_text TEXT NOT NULL,
  vote_count INTEGER DEFAULT 0,
  FOREIGN KEY (poll_id) REFERENCES polls(id) ON DELETE CASCADE
)

votes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  poll_id INTEGER NOT NULL,
  user_id TEXT NOT NULL,
  option_id INTEGER NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (poll_id) REFERENCES polls(id) ON DELETE CASCADE,
  FOREIGN KEY (option_id) REFERENCES poll_options(id) ON DELETE CASCADE,
  UNIQUE(poll_id, user_id)  -- Ensures one vote per user per poll
)
```
## Project Structure
```
Vibe_Check/
├── src/
│   ├── app.js          # Express app setup
│   ├── server.js       # Server entry point
│   ├── database.js     # Database configuration
│   ├── routes/
│   │   └── polls.js
│   ├── controllers/
│   │   └── pollController.js
│   ├── models/
│   │   └── pollModel.js      # Poll routes
│   ├── middleware/
│   │   ├── errorHandler.js   # Error handling
│   └── utils/
│       └── validators.js
├── db/
│   └── init.sql              # Database schema
├── tests/
│   └── poll.test.js          # jest tests for polls API
├── package.json
├── .env
├── .gitignore
└── README.md

```

## Installation
1. **Clone the Repository**:
```
git clone https://github.com/PRADEEP930/Vibe_Check.git
cd Vibe_Check
```
2. **Install Dependencies**:
```
npm install express sqlite3 joi dotenv cors
```
3. **Setup the Database**:
```
npm run setup-db
```
4. **Start the Server**:
```
npm start
```
5. **For development with auto-reload**:

```
npm run dev
```

**The server will start on http://localhost:3000**

## API Endpoints

1. Create a Poll
POST /polls

Request body:
```json
{
  "question": "What is your favorite tech?",
  "options": ["Go", "Node.js", "Python"]
}
```
Response:
```json
{
  "id": 1,
  "question": "What is your favorite tech?",
  "options": [
    {"id": 1, "text": "Go", "vote_count": 0},
    {"id": 2, "text": "Node.js", "vote_count": 0},
    {"id": 3, "text": "Python", "vote_count": 0}
  ],
  "created_at": "2024-01-11T10:30:00.000Z"
}
```
2. Get Poll Details
GET /polls/:id

Response:
```json
{
  "id": 1,
  "question": "What is your favorite tech?",
  "options": [
    {"id": 1, "text": "Go", "vote_count": 5},
    {"id": 2, "text": "Node.js", "vote_count": 3},
    {"id": 3, "text": "Python", "vote_count": 7}
  ],
  "total_votes": 15,
  "created_at": "2024-01-11T10:30:00.000Z"
}
```

3. Cast a Vote
POST /polls/:id/vote

Request body:
```json
{
  "user_id": "user_123",
  "option_id": 2
}
```
Response:
```json
{
  "message": "Vote cast successfully"
}
```
## Testing the API
You can use curl or any API client like Postman:

### Create a poll:
```
curl -X POST http://localhost:3000/polls \
  -H "Content-Type: application/json" \
  -d '{"question": "Best programming language?", "options": ["JavaScript", "Python", "Go"]}'
```
### Get poll details:
```
curl http://localhost:3000/polls/1
```

### Cast a vote:
```
curl -X POST http://localhost:3000/polls/1/vote \
  -H "Content-Type: application/json" \
  -d '{"user_id": "alice123", "option_id": 2}'
```

### Error Responses
- 400 Bad Request: Invalid input data

- 404 Not Found: Poll or option not found

- 409 Conflict: User has already voted in this poll

### How "One Vote Per User" Logic is Handled
Database-Level Constraint
The votes table has a unique constraint on the combination of poll_id and user_id:

sql
UNIQUE(poll_id, user_id)
This ensures at the database level that the same user cannot vote multiple times in the same poll.

## Application Logic
Before Insertion Check: When a vote is cast, the application first checks if a vote already exists for that user in the specified poll.

Atomic Update: If no existing vote is found, the application performs two operations in a transaction:

Insert the new vote record

Increment the vote count for the selected option

Error Handling: If the unique constraint is violated (due to race conditions), the database will throw an error, which is caught and returns a 409 Conflict response.