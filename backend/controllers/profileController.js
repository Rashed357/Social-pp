const pool = require('../config/db');

// GET USER PROFILE
exports.getProfile = async (req, res) => {
    try {
        const { userId } = req.params;
        const currentUser = req.user.id;

        const userResult = await pool.query(
            `SELECT 
                u.id, u.first_name, u.last_name, u.email, u.avatar_url, u.created_at,
                COUNT(DISTINCT f1.id) AS follower_count,
                COUNT(DISTINCT f2.id) AS following_count,
                BOOL_OR(f1.follower_id = $2) AS is_following
             FROM users u
             LEFT JOIN follows f1 ON f1.following_id = u.id
             LEFT JOIN follows f2 ON f2.follower_id = u.id
             WHERE u.id = $1
             GROUP BY u.id`,
            [userId, currentUser]
        );

        if (userResult.rows.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.json(userResult.rows[0]);
    } catch (err) {
        console.error('Get profile error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// GET USER POSTS
exports.getUserPosts = async (req, res) => {
    try {
        const { userId } = req.params;
        const currentUser = req.user.id;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;

        const result = await pool.query(
            `SELECT 
                p.*,
                u.first_name, u.last_name, u.avatar_url,
                COUNT(DISTINCT pl.id) AS like_count,
                COUNT(DISTINCT c.id) AS comment_count,
                BOOL_OR(pl.user_id = $2) AS liked_by_me
             FROM posts p
             JOIN users u ON p.user_id = u.id
             LEFT JOIN post_likes pl ON pl.post_id = p.id
             LEFT JOIN comments c ON c.post_id = p.id
             WHERE p.user_id = $1
               AND (p.visibility = 'public' OR p.user_id = $2)
             GROUP BY p.id, u.first_name, u.last_name, u.avatar_url
             ORDER BY p.created_at DESC
             LIMIT $3 OFFSET $4`,
            [userId, currentUser, limit, offset]
        );

        res.json(result.rows);
    } catch (err) {
        console.error('Get user posts error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// FOLLOW / UNFOLLOW
exports.toggleFollow = async (req, res) => {
    try {
        const { userId } = req.params;
        const currentUser = req.user.id;

        if (parseInt(userId) === currentUser) {
            return res.status(400).json({ message: 'You cannot follow yourself' });
        }

        const existing = await pool.query(
            'SELECT id FROM follows WHERE follower_id = $1 AND following_id = $2',
            [currentUser, userId]
        );

        if (existing.rows.length > 0) {
            await pool.query(
                'DELETE FROM follows WHERE follower_id = $1 AND following_id = $2',
                [currentUser, userId]
            );
            res.json({ following: false });
        } else {
            await pool.query(
                'INSERT INTO follows (follower_id, following_id) VALUES ($1, $2)',
                [currentUser, userId]
            );
            res.json({ following: true });
        }
    } catch (err) {
        console.error('Toggle follow error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// GET FOLLOWERS LIST
exports.getFollowers = async (req, res) => {
    try {
        const { userId } = req.params;

        const result = await pool.query(
            `SELECT u.id, u.first_name, u.last_name, u.avatar_url
             FROM follows f
             JOIN users u ON f.follower_id = u.id
             WHERE f.following_id = $1
             ORDER BY f.created_at DESC`,
            [userId]
        );

        res.json(result.rows);
    } catch (err) {
        console.error('Get followers error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// GET FOLLOWING LIST
exports.getFollowing = async (req, res) => {
    try {
        const { userId } = req.params;

        const result = await pool.query(
            `SELECT u.id, u.first_name, u.last_name, u.avatar_url
             FROM follows f
             JOIN users u ON f.following_id = u.id
             WHERE f.follower_id = $1
             ORDER BY f.created_at DESC`,
            [userId]
        );

        res.json(result.rows);
    } catch (err) {
        console.error('Get following error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};