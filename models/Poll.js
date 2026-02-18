const { getDb } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

const Poll = {
  create({ title, description, creator_id, allow_multiple = false, expires_at = null, options }) {
    const db = getDb();
    const pollId = uuidv4();

    const insertPoll = db.transaction(() => {
      db.prepare(
        `INSERT INTO polls (id, title, description, creator_id, allow_multiple, expires_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(pollId, title, description || null, creator_id, allow_multiple ? 1 : 0, expires_at);

      for (const optionText of options) {
        db.prepare(
          'INSERT INTO options (id, poll_id, text) VALUES (?, ?, ?)'
        ).run(uuidv4(), pollId, optionText);
      }
    });

    insertPoll();
    return this.findById(pollId);
  },

  findById(id) {
    const db = getDb();
    const poll = db.prepare(
      `SELECT p.*, u.username as creator_username
       FROM polls p
       JOIN users u ON p.creator_id = u.id
       WHERE p.id = ?`
    ).get(id);

    if (!poll) return null;

    poll.options = db.prepare(
      `SELECT o.id, o.text,
         COUNT(v.id) as vote_count
       FROM options o
       LEFT JOIN votes v ON o.id = v.option_id
       WHERE o.poll_id = ?
       GROUP BY o.id`
    ).all(id);

    poll.total_votes = poll.options.reduce((sum, opt) => sum + opt.vote_count, 0);
    poll.allow_multiple = poll.allow_multiple === 1;
    poll.is_active = poll.is_active === 1;

    return poll;
  },

  findAll({ page = 1, limit = 10, active_only = false } = {}) {
    const db = getDb();
    const offset = (page - 1) * limit;
    let query = `
      SELECT p.id, p.title, p.description, p.is_active, p.allow_multiple,
             p.expires_at, p.created_at, u.username as creator_username,
             COUNT(DISTINCT v.id) as total_votes
      FROM polls p
      JOIN users u ON p.creator_id = u.id
      LEFT JOIN votes v ON p.id = v.poll_id
    `;
    const params = [];

    if (active_only) {
      query += ' WHERE p.is_active = 1';
    }

    query += ' GROUP BY p.id ORDER BY p.created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const polls = db.prepare(query).all(...params);

    const countQuery = active_only
      ? 'SELECT COUNT(*) as total FROM polls WHERE is_active = 1'
      : 'SELECT COUNT(*) as total FROM polls';
    const { total } = db.prepare(countQuery).get();

    return { polls, total, page, limit, pages: Math.ceil(total / limit) };
  },

  findByCreator(creator_id, { page = 1, limit = 10 } = {}) {
    const db = getDb();
    const offset = (page - 1) * limit;
    const polls = db.prepare(
      `SELECT p.id, p.title, p.description, p.is_active, p.allow_multiple,
              p.expires_at, p.created_at, COUNT(DISTINCT v.id) as total_votes
       FROM polls p
       LEFT JOIN votes v ON p.id = v.poll_id
       WHERE p.creator_id = ?
       GROUP BY p.id
       ORDER BY p.created_at DESC
       LIMIT ? OFFSET ?`
    ).all(creator_id, limit, offset);

    const { total } = db.prepare(
      'SELECT COUNT(*) as total FROM polls WHERE creator_id = ?'
    ).get(creator_id);

    return { polls, total, page, limit, pages: Math.ceil(total / limit) };
  },

  update(id, { title, description, is_active, expires_at }) {
    const db = getDb();
    const fields = [];
    const values = [];

    if (title !== undefined) { fields.push('title = ?'); values.push(title); }
    if (description !== undefined) { fields.push('description = ?'); values.push(description); }
    if (is_active !== undefined) { fields.push('is_active = ?'); values.push(is_active ? 1 : 0); }
    if (expires_at !== undefined) { fields.push('expires_at = ?'); values.push(expires_at); }

    if (fields.length === 0) return this.findById(id);

    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    db.prepare(`UPDATE polls SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    return this.findById(id);
  },

  delete(id) {
    const db = getDb();
    const result = db.prepare('DELETE FROM polls WHERE id = ?').run(id);
    return result.changes > 0;
  },

  isExpired(poll) {
    if (!poll.expires_at) return false;
    return new Date(poll.expires_at) < new Date();
  },
};

module.exports = Poll;
