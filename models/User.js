const { getDb } = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

const User = {
  create({ username, email, password }) {
    const db = getDb();
    const id = uuidv4();
    const hashedPassword = bcrypt.hashSync(password, 10);
    const stmt = db.prepare(
      'INSERT INTO users (id, username, email, password) VALUES (?, ?, ?, ?)'
    );
    stmt.run(id, username, email, hashedPassword);
    return this.findById(id);
  },

  findById(id) {
    const db = getDb();
    return db.prepare('SELECT id, username, email, created_at FROM users WHERE id = ?').get(id);
  },

  findByEmail(email) {
    const db = getDb();
    return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  },

  findByUsername(username) {
    const db = getDb();
    return db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  },

  verifyPassword(plainPassword, hashedPassword) {
    return bcrypt.compareSync(plainPassword, hashedPassword);
  },
};

module.exports = User;
