const router = require('express').Router({ mergeParams: true });
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const { castVote, getResults, getUserVotes } = require('../controllers/voteController');

router.get('/results', authenticate, getResults);
router.get('/my', authenticate, getUserVotes);

router.post(
  '/',
  authenticate,
  [
    body('option_ids').custom((val) => {
      const ids = Array.isArray(val) ? val : [val];
      if (!ids.length) throw new Error('At least one option required');
      return true;
    }),
  ],
  validate,
  castVote
);

module.exports = router;
