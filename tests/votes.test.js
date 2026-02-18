process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret';
process.env.DB_PATH = ':memory:';

const request = require('supertest');
const app = require('../server');

async function createUser(username, email) {
  const res = await request(app).post('/api/auth/register').send({
    username,
    email,
    password: 'password123',
  });
  return res.body;
}

async function createPoll(token, opts = {}) {
  const res = await request(app)
    .post('/api/polls')
    .set('Authorization', `Bearer ${token}`)
    .send({
      title: 'Test poll',
      options: ['Option A', 'Option B', 'Option C'],
      ...opts,
    });
  return res.body;
}

describe('Votes API', () => {
  let user1, user2, poll, multiPoll;

  beforeAll(async () => {
    user1 = await createUser('voter1', 'voter1@example.com');
    user2 = await createUser('voter2', 'voter2@example.com');
    poll = await createPoll(user1.token);
    multiPoll = await createPoll(user1.token, { allow_multiple: true });
  });

  test('POST /api/polls/:id/votes - casts vote', async () => {
    const optionId = poll.options[0].id;
    const res = await request(app)
      .post(`/api/polls/${poll.id}/votes`)
      .set('Authorization', `Bearer ${user1.token}`)
      .send({ option_ids: [optionId] });
    expect(res.status).toBe(201);
    expect(res.body.votes).toHaveLength(1);
  });

  test('POST /api/polls/:id/votes - prevents double voting', async () => {
    const optionId = poll.options[1].id;
    const res = await request(app)
      .post(`/api/polls/${poll.id}/votes`)
      .set('Authorization', `Bearer ${user1.token}`)
      .send({ option_ids: [optionId] });
    expect(res.status).toBe(409);
  });

  test('POST /api/polls/:id/votes - multiple selection on multi-poll', async () => {
    const optionIds = [multiPoll.options[0].id, multiPoll.options[1].id];
    const res = await request(app)
      .post(`/api/polls/${multiPoll.id}/votes`)
      .set('Authorization', `Bearer ${user1.token}`)
      .send({ option_ids: optionIds });
    expect(res.status).toBe(201);
    expect(res.body.votes).toHaveLength(2);
  });

  test('GET /api/polls/:id/votes/results - returns results', async () => {
    await request(app)
      .post(`/api/polls/${poll.id}/votes`)
      .set('Authorization', `Bearer ${user2.token}`)
      .send({ option_ids: [poll.options[0].id] });

    const res = await request(app)
      .get(`/api/polls/${poll.id}/votes/results`)
      .set('Authorization', `Bearer ${user2.token}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('results');
    expect(res.body.results[0]).toHaveProperty('percentage');
  });

  test('GET /api/polls/:id/votes/my - returns user votes', async () => {
    const res = await request(app)
      .get(`/api/polls/${poll.id}/votes/my`)
      .set('Authorization', `Bearer ${user1.token}`);
    expect(res.status).toBe(200);
    expect(res.body.has_voted).toBe(true);
  });
});
