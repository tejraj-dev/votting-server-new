const { getDb } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

const Vote = {
  cast({ poll_id, option_ids, user_id }) {
    const db = getDb();

    const castVotes = db.transaction(() => {
      for (const option_id of option_ids) {
        db.prepare(
          'INSERT INTO votes (id, poll_id, option_id, user_id) VALUES (?, ?, ?, ?)'
        ).run(uuidv4(), poll_id, option_id, user_id);
      }
    });

    castVotes();
  },

  hasVoted(poll_id, user_id) {
    const db = getDb();
    const result = db.prepare(
      'SELECT COUNT(*) as count FROM votes WHERE poll_id = ? AND user_id = ?'
    ).get(poll_id, user_id);
    return result.count > 0;
  },

  getUserVotes(poll_id, user_id) {
    const db = getDb();
    return db.prepare(
      `SELECT v.id, v.option_id, o.text as option_text, v.created_at
       FROM votes v
       JOIN options o ON v.option_id = o.id
       WHERE v.poll_id = ? AND v.user_id = ?`
    ).all(poll_id, user_id);
  },

  getResults(poll_id) {
    const db = getDb();
    const options = db.prepare(
      `SELECT o.id, o.text,
         COUNT(v.id) as vote_count
       FROM options o
       LEFT JOIN votes v ON o.id = v.option_id
       WHERE o.poll_id = ?
       GROUP BY o.id
       ORDER BY vote_count DESC`
    ).all(poll_id);

    const total = options.reduce((sum, opt) => sum + opt.vote_count, 0);

    return options.map(opt => ({
      ...opt,
      percentage: total > 0 ? Math.round((opt.vote_count / total) * 100 * 10) / 10 : 0,
    }));
  },

  validateOptions(poll_id, option_ids) {
    const db = getDb();
    for (const option_id of option_ids) {
      const opt = db.prepare(
        'SELECT id FROM options WHERE id = ? AND poll_id = ?'
      ).get(option_id, poll_id);
      if (!opt) return false;
    }
    return true;
  },
};

module.exports = Vote;
