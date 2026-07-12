const express = require('express');
const { getUserProfile, updateMyProfile, listUsers } = require('../controllers/userController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, listUsers);
router.put('/me', protect, updateMyProfile);
router.get('/:id', protect, getUserProfile);

module.exports = router;
