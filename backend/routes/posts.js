const express = require('express');
const router = express.Router();
const postController = require('../controllers/postController');
const authMiddleware = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/', authMiddleware, postController.getPosts);
router.post('/', authMiddleware, upload.single('image'), postController.createPost);
router.get('/:id', authMiddleware, postController.getPost);
router.delete('/:id', authMiddleware, postController.deletePost);
router.post('/:id/like', authMiddleware, postController.toggleLikePost);
router.get('/:id/likes', authMiddleware, postController.getPostLikes);

module.exports = router;