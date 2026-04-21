const express = require('express');
const router = express.Router();
const profileController = require('../controllers/profileController');
const authMiddleware = require('../middleware/auth');

router.get('/:userId', authMiddleware, profileController.getProfile);
router.get('/:userId/posts', authMiddleware, profileController.getUserPosts);
router.post('/:userId/follow', authMiddleware, profileController.toggleFollow);
router.get('/:userId/followers', authMiddleware, profileController.getFollowers);
router.get('/:userId/following', authMiddleware, profileController.getFollowing);

module.exports = router;