const express = require('express');
const router = express.Router();
const commentController = require('../controllers/commentController');
const authMiddleware = require('../middleware/auth');

router.get('/post/:postId', authMiddleware, commentController.getComments);
router.post('/post/:postId', authMiddleware, commentController.createComment);
router.delete('/:id', authMiddleware, commentController.deleteComment);
router.post('/:id/like', authMiddleware, commentController.toggleLikeComment);
router.get('/:id/likes', authMiddleware, commentController.getCommentLikes);

router.post('/reply/:commentId', authMiddleware, commentController.createReply);
router.delete('/reply/:id', authMiddleware, commentController.deleteReply);
router.post('/reply/:id/like', authMiddleware, commentController.toggleLikeReply);
router.get('/reply/:id/likes', authMiddleware, commentController.getReplyLikes);

module.exports = router;