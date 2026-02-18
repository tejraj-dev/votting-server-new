# Voting Server

A REST API for creating and managing polls and votes, built with Node.js, Express, and SQLite.

## Features

- User registration and authentication (JWT)
- Create polls with multiple options
- Single or multiple-choice voting
- Poll expiry support
- Vote results with percentages
- Pagination for poll listings

## API Endpoints

### Auth
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register` | Register new user | No |
| POST | `/api/auth/login` | Login | No |
| GET | `/api/auth/me` | Get current user | Yes |

### Polls
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/polls` | List all polls | No |
| GET | `/api/polls/my` | My polls | Yes |
| GET | `/api/polls/:id` | Get poll details | No |
| POST | `/api/polls` | Create poll | Yes |
| PATCH | `/api/polls/:id` | Update poll | Yes (owner) |
| DELETE | `/api/polls/:id` | Delete poll | Yes (owner) |

### Votes
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/polls/:id/votes` | Cast vote | Yes |
| GET | `/api/polls/:id/votes/results` | Get results | Yes |
| GET | `/api/polls/:id/votes/my` | My votes on poll | Yes |

## Setup

```bash
# Install dependencies
npm install

# Copy env file
cp .env.example .env

# Edit .env with your settings
# At minimum set JWT_SECRET

# Start server
npm start

# Development mode (auto-reload)
npm run dev

# Run tests
npm test
```

## Request Examples

### Register
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"alice","email":"alice@example.com","password":"secret123"}'
```

### Create Poll
```bash
curl -X POST http://localhost:3000/api/polls \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Favorite language?",
    "options": ["JavaScript", "Python", "Rust"],
    "allow_multiple": false,
    "expires_at": "2026-12-31T23:59:59Z"
  }'
```

### Cast Vote
```bash
curl -X POST http://localhost:3000/api/polls/<poll-id>/votes \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"option_ids": ["<option-id>"]}'
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | Server port |
| `JWT_SECRET` | required | JWT signing secret |
| `JWT_EXPIRES_IN` | `7d` | Token expiry |
| `DB_PATH` | `./database.sqlite` | SQLite database path |
| `NODE_ENV` | `development` | Environment |
