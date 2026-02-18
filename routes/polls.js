const router = require('express').Router();
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const {
  listPolls,
  getPoll,
  createPoll,
  updatePoll,
  deletePoll,
  myPolls,
} = require('../controllers/pollController');

router.get('/', listPolls);
router.get('/my', authenticate, myPolls);
router.get('/:id', getPoll);

router.post(
  '/',
  authenticate,
  [
    body('title').trim().isLength({ min: 3, max: 200 }).withMessage('Title must be 3-200 characters'),
    body('options').isArray({ min: 2 }).withMessage('At least 2 options required'),
    body('options.*').trim().notEmpty().withMessage('Option text cannot be empty'),
  ],
  validate,
  createPoll
);

router.patch(
  '/:id',
  authenticate,
  [
    body('title').optional().trim().isLength({ min: 3, max: 200 }),
    body('is_active').optional().isBoolean(),
  ],
  validate,
  updatePoll
);

router.delete('/:id', authenticate, deletePoll);

module.exports = router;
