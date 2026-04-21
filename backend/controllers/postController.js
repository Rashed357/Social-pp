const pool = require('../config/db');
const cloudinary = require('../config/cloudinary');
const streamifier = require('streamifier');

// Helper: upload buffer to cloudinary
const uploadToCloudinary = (buffer) => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            { folder: 'social-app' },
            (error, result) => {
                if (result) resolve(result);
                else reject(error);
            }
        );
        streamifier.createReadStream(buffer).pipe(stream);
    });
};

// CREATE POST
exports.createPost = async (req, res) => {
    try {
        const { content, visibility } = req.body;
        const user_id = req.user.id;

        if (!content && !req.file) {
            return res.status(400).json({ message: 'Post must have text or image' });
        }

        let image_url = null;
        if (req.file) {
            const result = await uploadToCloudinary(req.file.buffer);
            image_url = result.secure_url;
        }

        const postVisibility = visibility === 'private' ? 'private' : 'public';

        const result = await pool.query(
            `INSERT INTO posts (user_id, content, image_url, visibility)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [user_id, content, image_url, postVisibility]
        );

        const post = result.rows[0];

        // Return post with user info
        const fullPost = await pool.query(
            `SELECT p.*, 
                u.first_name, u.last_name, u.avatar_url,
                0 AS like_count,
                0 AS comment_count,
                false AS liked_by_me
             FROM posts p
             JOIN users u ON p.user_id = u.id
             WHERE p.id = $1`,
            [post.id]
        );

        res.status(201).json(fullPost.rows[0]);
    } catch (err) {
        console.error('Create post error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// GET ALL POSTS (feed)
exports.getPosts = async (req, res) => {
    try {
        const user_id = req.user.id;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;

        const result = await pool.query(
            `SELECT 
                p.*,
                u.first_name, u.last_name, u.avatar_url,
                COUNT(DISTINCT pl.id) AS like_count,
                COUNT(DISTINCT c.id) AS comment_count,
                BOOL_OR(pl.user_id = $1) AS liked_by_me
             FROM posts p
             JOIN users u ON p.user_id = u.id
             LEFT JOIN post_likes pl ON pl.post_id = p.id
             LEFT JOIN comments c ON c.post_id = p.id
             WHERE p.visibility = 'public' OR p.user_id = $1
             GROUP BY p.id, u.first_name, u.last_name, u.avatar_url
             ORDER BY p.created_at DESC
             LIMIT $2 OFFSET $3`,
            [user_id, limit, offset]
        );

        res.json(result.rows);
    } catch (err) {
        console.error('Get posts error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// GET SINGLE POST
exports.getPost = async (req, res) => {
    try {
        const { id } = req.params;
        const user_id = req.user.id;

        const result = await pool.query(
            `SELECT 
                p.*,
                u.first_name, u.last_name, u.avatar_url,
                COUNT(DISTINCT pl.id) AS like_count,
                COUNT(DISTINCT c.id) AS comment_count,
                BOOL_OR(pl.user_id = $1) AS liked_by_me
             FROM posts p
             JOIN users u ON p.user_id = u.id
             LEFT JOIN post_likes pl ON pl.post_id = p.id
             LEFT JOIN comments c ON c.post_id = p.id
             WHERE p.id = $2 AND (p.visibility = 'public' OR p.user_id = $1)
             GROUP BY p.id, u.first_name, u.last_name, u.avatar_url`,
            [user_id, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Post not found' });
        }

        res.json(result.rows[0]);
    } catch (err) {
        console.error('Get post error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// DELETE POST
exports.deletePost = async (req, res) => {
    try {
        const { id } = req.params;
        const user_id = req.user.id;

        const post = await pool.query('SELECT * FROM posts WHERE id = $1', [id]);
        if (post.rows.length === 0) {
            return res.status(404).json({ message: 'Post not found' });
        }
        if (post.rows[0].user_id !== user_id) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        await pool.query('DELETE FROM posts WHERE id = $1', [id]);
        res.json({ message: 'Post deleted' });
    } catch (err) {
        console.error('Delete post error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// LIKE / UNLIKE POST
exports.toggleLikePost = async (req, res) => {
    try {
        const { id } = req.params;
        const user_id = req.user.id;

        const existing = await pool.query(
            'SELECT id FROM post_likes WHERE post_id = $1 AND user_id = $2',
            [id, user_id]
        );

        if (existing.rows.length > 0) {
            await pool.query('DELETE FROM post_likes WHERE post_id = $1 AND user_id = $2', [id, user_id]);
            res.json({ liked: false });
        } else {
            await pool.query('INSERT INTO post_likes (post_id, user_id) VALUES ($1, $2)', [id, user_id]);
            res.json({ liked: true });
        }
    } catch (err) {
        console.error('Toggle like error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// GET POST LIKES (who liked)
exports.getPostLikes = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `SELECT u.id, u.first_name, u.last_name, u.avatar_url
             FROM post_likes pl
             JOIN users u ON pl.user_id = u.id
             WHERE pl.post_id = $1
             ORDER BY pl.created_at DESC`,
            [id]
        );

        res.json(result.rows);
    } catch (err) {
        console.error('Get post likes error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};