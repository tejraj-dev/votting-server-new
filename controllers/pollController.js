const Poll = require('../models/Poll');

function listPolls(req, res) {
  const page = parseInt(req.query.page) || 1;
  const limit = Math.min(parseInt(req.query.limit) || 10, 50);
  const active_only = req.query.active === 'true';

  const result = Poll.findAll({ page, limit, active_only });
  res.json(result);
}

function getPoll(req, res) {
  const poll = Poll.findById(req.params.id);
  if (!poll) {
    return res.status(404).json({ error: 'Poll not found' });
  }
  res.json(poll);
}

function createPoll(req, res) {
  const { title, description, options, allow_multiple, expires_at } = req.body;

  if (!options || options.length < 2) {
    return res.status(422).json({ error: 'A poll must have at least 2 options' });
  }

  try {
    const poll = Poll.create({
      title,
      description,
      creator_id: req.user.id,
      allow_multiple: allow_multiple || false,
      expires_at: expires_at || null,
      options,
    });
    res.status(201).json(poll);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create poll' });
  }
}

function updatePoll(req, res) {
  const poll = Poll.findById(req.params.id);
  if (!poll) return res.status(404).json({ error: 'Poll not found' });
  if (poll.creator_id !== req.user.id) {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const { title, description, is_active, expires_at } = req.body;
  const updated = Poll.update(req.params.id, { title, description, is_active, expires_at });
  res.json(updated);
}

function deletePoll(req, res) {
  const poll = Poll.findById(req.params.id);
  if (!poll) return res.status(404).json({ error: 'Poll not found' });
  if (poll.creator_id !== req.user.id) {
    return res.status(403).json({ error: 'Not authorized' });
  }

  Poll.delete(req.params.id);
  res.status(204).send();
}

function myPolls(req, res) {
  const page = parseInt(req.query.page) || 1;
  const limit = Math.min(parseInt(req.query.limit) || 10, 50);
  const result = Poll.findByCreator(req.user.id, { page, limit });
  res.json(result);
}

module.exports = { listPolls, getPoll, createPoll, updatePoll, deletePoll, myPolls };
