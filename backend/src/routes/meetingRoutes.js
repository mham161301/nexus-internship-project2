const express = require('express');
const {
  createMeeting,
  getMyMeetings,
  respondToMeeting,
  cancelMeeting
} = require('../controllers/meetingController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.post('/', createMeeting);
router.get('/', getMyMeetings);
router.patch('/:id/respond', respondToMeeting);
router.delete('/:id', cancelMeeting);

module.exports = router;
