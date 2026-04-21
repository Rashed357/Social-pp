const pool = require('../config/db');

// GET COMMENTS FOR A POST
exports.getComments = async (req, res) => {
    try {
        const { postId } = req.params;
        const user_id = req.user.id;

        const result = await pool.query(
            `SELECT 
                c.*,
                u.first_name, u.last_name, u.avatar_url,
                COUNT(DISTINCT cl.id) AS like_count,
                BOOL_OR(cl.user_id = $1) AS liked_by_me
             FROM comments c
             JOIN users u ON c.user_id = u.id
             LEFT JOIN comment_likes cl ON cl.comment_id = c.id
             WHERE c.post_id = $2
             GROUP BY c.id, u.first_name, u.last_name, u.avatar_url
             ORDER BY c.created_at ASC`,
            [user_id, postId]
        );

        // For each comment, get replies
        const comments = await Promise.all(
            result.rows.map(async (comment) => {
                const replies = await pool.query(
                    `SELECT 
                        r.*,
                        u.first_name, u.last_name, u.avatar_url,
                        COUNT(DISTINCT rl.id) AS like_count,
                        BOOL_OR(rl.user_id = $1) AS liked_by_me
                     FROM replies r
                     JOIN users u ON r.user_id = u.id
                     LEFT JOIN reply_likes rl ON rl.reply_id = r.id
                     WHERE r.comment_id = $2
                     GROUP BY r.id, u.first_name, u.last_name, u.avatar_url
                     ORDER BY r.created_at ASC`,
                    [user_id, comment.id]
                );
                return { ...comment, replies: replies.rows };
            })
        );

        res.json(comments);
    } catch (err) {
        console.error('Get comments error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// CREATE COMMENT
exports.createComment = async (req, res) => {
    try {
        const { postId } = req.params;
        const { content } = req.body;
        const user_id = req.user.id;

        if (!content) {
            return res.status(400).json({ message: 'Comment cannot be empty' });
        }

        // Check post exists and is accessible
        const post = await pool.query(
            'SELECT * FROM posts WHERE id = $1 AND (visibility = $2 OR user_id = $3)',
            [postId, 'public', user_id]
        );
        if (post.rows.length === 0) {
            return res.status(404).json({ message: 'Post not found' });
        }

        const result = await pool.query(
            `INSERT INTO comments (post_id, user_id, content)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [postId, user_id, content]
        );

        const comment = result.rows[0];

        // Return with user info
        const fullComment = await pool.query(
            `SELECT c.*, u.first_name, u.last_name, u.avatar_url,
                0 AS like_count, false AS liked_by_me
             FROM comments c
             JOIN users u ON c.user_id = u.id
             WHERE c.id = $1`,
            [comment.id]
        );

        res.status(201).json({ ...fullComment.rows[0], replies: [] });
    } catch (err) {
        console.error('Create comment error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// DELETE COMMENT
exports.deleteComment = async (req, res) => {
    try {
        const { id } = req.params;
        const user_id = req.user.id;

        const comment = await pool.query('SELECT * FROM comments WHERE id = $1', [id]);
        if (comment.rows.length === 0) {
            return res.status(404).json({ message: 'Comment not found' });
        }
        if (comment.rows[0].user_id !== user_id) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        await pool.query('DELETE FROM comments WHERE id = $1', [id]);
        res.json({ message: 'Comment deleted' });
    } catch (err) {
        console.error('Delete comment error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// TOGGLE LIKE COMMENT
exports.toggleLikeComment = async (req, res) => {
    try {
        const { id } = req.params;
        const user_id = req.user.id;

        const existing = await pool.query(
            'SELECT id FROM comment_likes WHERE comment_id = $1 AND user_id = $2',
            [id, user_id]
        );

        if (existing.rows.length > 0) {
            await pool.query('DELETE FROM comment_likes WHERE comment_id = $1 AND user_id = $2', [id, user_id]);
            res.json({ liked: false });
        } else {
            await pool.query('INSERT INTO comment_likes (comment_id, user_id) VALUES ($1, $2)', [id, user_id]);
            res.json({ liked: true });
        }
    } catch (err) {
        console.error('Toggle like comment error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// GET COMMENT LIKES
exports.getCommentLikes = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `SELECT u.id, u.first_name, u.last_name, u.avatar_url
             FROM comment_likes cl
             JOIN users u ON cl.user_id = u.id
             WHERE cl.comment_id = $1
             ORDER BY cl.created_at DESC`,
            [id]
        );

        res.json(result.rows);
    } catch (err) {
        console.error('Get comment likes error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// CREATE REPLY
exports.createReply = async (req, res) => {
    try {
        const { commentId } = req.params;
        const { content } = req.body;
        const user_id = req.user.id;

        if (!content) {
            return res.status(400).json({ message: 'Reply cannot be empty' });
        }

        const comment = await pool.query('SELECT * FROM comments WHERE id = $1', [commentId]);
        if (comment.rows.length === 0) {
            return res.status(404).json({ message: 'Comment not found' });
        }

        const result = await pool.query(
            `INSERT INTO replies (comment_id, user_id, content)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [commentId, user_id, content]
        );

        const reply = result.rows[0];

        const fullReply = await pool.query(
            `SELECT r.*, u.first_name, u.last_name, u.avatar_url,
                0 AS like_count, false AS liked_by_me
             FROM replies r
             JOIN users u ON r.user_id = u.id
             WHERE r.id = $1`,
            [reply.id]
        );

        res.status(201).json(fullReply.rows[0]);
    } catch (err) {
        console.error('Create reply error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// DELETE REPLY
exports.deleteReply = async (req, res) => {
    try {
        const { id } = req.params;
        const user_id = req.user.id;

        const reply = await pool.query('SELECT * FROM replies WHERE id = $1', [id]);
        if (reply.rows.length === 0) {
            return res.status(404).json({ message: 'Reply not found' });
        }
        if (reply.rows[0].user_id !== user_id) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        await pool.query('DELETE FROM replies WHERE id = $1', [id]);
        res.json({ message: 'Reply deleted' });
    } catch (err) {
        console.error('Delete reply error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// TOGGLE LIKE REPLY
exports.toggleLikeReply = async (req, res) => {
    try {
        const { id } = req.params;
        const user_id = req.user.id;

        const existing = await pool.query(
            'SELECT id FROM reply_likes WHERE reply_id = $1 AND user_id = $2',
            [id, user_id]
        );

        if (existing.rows.length > 0) {
            await pool.query('DELETE FROM reply_likes WHERE reply_id = $1 AND user_id = $2', [id, user_id]);
            res.json({ liked: false });
        } else {
            await pool.query('INSERT INTO reply_likes (reply_id, user_id) VALUES ($1, $2)', [id, user_id]);
            res.json({ liked: true });
        }
    } catch (err) {
        console.error('Toggle like reply error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// GET REPLY LIKES
exports.getReplyLikes = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `SELECT u.id, u.first_name, u.last_name, u.avatar_url
             FROM reply_likes rl
             JOIN users u ON rl.user_id = u.id
             WHERE rl.reply_id = $1
             ORDER BY rl.created_at DESC`,
            [id]
        );

        res.json(result.rows);
    } catch (err) {
        console.error('Get reply likes error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};