const Poll = require('../models/Poll');
const Vote = require('../models/Vote');

function castVote(req, res) {
  const poll = Poll.findById(req.params.id);
  if (!poll) return res.status(404).json({ error: 'Poll not found' });

  if (!poll.is_active || Poll.isExpired(poll)) {
    return res.status(400).json({ error: 'Poll is closed or expired' });
  }

  if (Vote.hasVoted(poll.id, req.user.id)) {
    return res.status(409).json({ error: 'You have already voted on this poll' });
  }

  let { option_ids } = req.body;
  if (!Array.isArray(option_ids)) option_ids = [option_ids];

  if (!poll.allow_multiple && option_ids.length > 1) {
    return res.status(400).json({ error: 'This poll does not allow multiple selections' });
  }

  if (!Vote.validateOptions(poll.id, option_ids)) {
    return res.status(400).json({ error: 'One or more invalid options for this poll' });
  }

  try {
    Vote.cast({ poll_id: poll.id, option_ids, user_id: req.user.id });
    const votes = Vote.getUserVotes(poll.id, req.user.id);
    res.status(201).json({ message: 'Vote cast successfully', votes });
  } catch (err) {
    res.status(500).json({ error: 'Failed to cast vote' });
  }
}

function getResults(req, res) {
  const poll = Poll.findById(req.params.id);
  if (!poll) return res.status(404).json({ error: 'Poll not found' });

  const results = Vote.getResults(poll.id);
  const userVotes = req.user ? Vote.getUserVotes(poll.id, req.user.id) : [];

  res.json({
    poll: {
      id: poll.id,
      title: poll.title,
      is_active: poll.is_active,
      total_votes: poll.total_votes,
    },
    results,
    user_votes: userVotes,
  });
}

function getUserVotes(req, res) {
  const poll = Poll.findById(req.params.id);
  if (!poll) return res.status(404).json({ error: 'Poll not found' });

  const votes = Vote.getUserVotes(poll.id, req.user.id);
  res.json({ votes, has_voted: votes.length > 0 });
}

module.exports = { castVote, getResults, getUserVotes };
