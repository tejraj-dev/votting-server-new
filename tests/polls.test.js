process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret';
process.env.DB_PATH = ':memory:';

const request = require('supertest');
const app = require('../server');

async function createUser(username = 'polluser', email = 'poll@example.com') {
  const res = await request(app).post('/api/auth/register').send({
    username,
    email,
    password: 'password123',
  });
  return res.body;
}

describe('Polls API', () => {
  let token;
  let pollId;

  beforeAll(async () => {
    const user = await createUser();
    token = user.token;
  });

  test('POST /api/polls - creates poll', async () => {
    const res = await request(app)
      .post('/api/polls')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Best programming language?',
        description: 'Vote for your favorite',
        options: ['JavaScript', 'Python', 'Rust', 'Go'],
      });
    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Best programming language?');
    expect(res.body.options).toHaveLength(4);
    pollId = res.body.id;
  });

  test('GET /api/polls - lists polls', async () => {
    const res = await request(app).get('/api/polls');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('polls');
    expect(Array.isArray(res.body.polls)).toBe(true);
  });

  test('GET /api/polls/:id - gets single poll', async () => {
    const res = await request(app).get(`/api/polls/${pollId}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(pollId);
  });

  test('GET /api/polls/:id - 404 for missing poll', async () => {
    const res = await request(app).get('/api/polls/nonexistent-id');
    expect(res.status).toBe(404);
  });

  test('PATCH /api/polls/:id - updates poll', async () => {
    const res = await request(app)
      .patch(`/api/polls/${pollId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Updated title', is_active: false });
    expect(res.status).toBe(200);
    expect(res.body.title).toBe('Updated title');
  });

  test('DELETE /api/polls/:id - deletes poll', async () => {
    const createRes = await request(app)
      .post('/api/polls')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Delete me', options: ['Yes', 'No'] });

    const deleteRes = await request(app)
      .delete(`/api/polls/${createRes.body.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(deleteRes.status).toBe(204);
  });
});
