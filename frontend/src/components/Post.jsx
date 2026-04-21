import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/axios'
import { useAuthStore } from '../store/authStore'
import Comments from './Comments'

function Post({ post, onDelete }) {
  const { user } = useAuthStore()
  const navigate = useNavigate()
  const [liked, setLiked] = useState(post.liked_by_me)
  const [likeCount, setLikeCount] = useState(parseInt(post.like_count))
  const [showComments, setShowComments] = useState(false)
  const [showLikes, setShowLikes] = useState(false)
  const [likers, setLikers] = useState([])
  const [commentCount, setCommentCount] = useState(parseInt(post.comment_count))

  const handleLike = async () => {
    try {
      const res = await api.post(`/posts/${post.id}/like`)
      setLiked(res.data.liked)
      setLikeCount(prev => res.data.liked ? prev + 1 : prev - 1)
    } catch {
      toast.error('Failed to like post')
    }
  }

  const handleShowLikes = async () => {
    if (showLikes) { setShowLikes(false); return }
    try {
      const res = await api.get(`/posts/${post.id}/likes`)
      setLikers(res.data)
      setShowLikes(true)
    } catch {
      toast.error('Failed to load likes')
    }
  }

  const handleDelete = async () => {
    if (!window.confirm('Delete this post?')) return
    try {
      await api.delete(`/posts/${post.id}`)
      toast.success('Post deleted')
      onDelete(post.id)
    } catch {
      toast.error('Failed to delete post')
    }
  }

  const formatDate = (dateStr) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', {
      month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    })
  }

  return (
    <div style={styles.card}>
      {/* Header */}
      <div style={styles.header}>
        <div
          style={styles.avatar}
          onClick={() => navigate(`/profile/${post.user_id}`)}
        >
          {post.first_name[0]}{post.last_name[0]}
        </div>
        <div style={styles.headerInfo}>
          <span
            style={styles.name}
            onClick={() => navigate(`/profile/${post.user_id}`)}
          >
            {post.first_name} {post.last_name}
          </span>
          <span style={styles.meta}>
            {formatDate(post.created_at)} · {post.visibility === 'private' ? '🔒 Private' : '🌐 Public'}
          </span>
        </div>
        {user?.id === post.user_id && (
          <button onClick={handleDelete} style={styles.deleteBtn}>✕</button>
        )}
      </div>

      {/* Content */}
      {post.content && <p style={styles.content}>{post.content}</p>}
      {post.image_url && (
        <img src={post.image_url} alt="post" style={styles.image} />
      )}

      {/* Stats */}
      <div style={styles.stats}>
        {likeCount > 0 && (
          <span style={styles.statText} onClick={handleShowLikes}>
            👍 {likeCount} {likeCount === 1 ? 'like' : 'likes'}
          </span>
        )}
        {commentCount > 0 && (
          <span style={styles.statText} onClick={() => setShowComments(!showComments)}>
            {commentCount} {commentCount === 1 ? 'comment' : 'comments'}
          </span>
        )}
      </div>

      {/* Likes list */}
      {showLikes && (
        <div style={styles.likersList}>
          {likers.length === 0 ? (
            <p>No likes yet</p>
          ) : likers.map(l => (
            <span
              key={l.id}
              style={styles.likerName}
              onClick={() => navigate(`/profile/${l.id}`)}
            >
              {l.first_name} {l.last_name}
            </span>
          ))}
        </div>
      )}

      <div style={styles.divider} />

      {/* Actions */}
      <div style={styles.actions}>
        <button
          style={{ ...styles.actionBtn, color: liked ? '#1877f2' : '#606770' }}
          onClick={handleLike}
        >
          👍 {liked ? 'Liked' : 'Like'}
        </button>
        <button
          style={styles.actionBtn}
          onClick={() => setShowComments(!showComments)}
        >
          💬 Comment
        </button>
      </div>

      {/* Comments */}
      {showComments && (
        <Comments
          postId={post.id}
          onCommentCountChange={(delta) => setCommentCount(prev => prev + delta)}
        />
      )}
    </div>
  )
}

const styles = {
  card: {
    backgroundColor: '#fff',
    borderRadius: '8px',
    boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
    marginBottom: '16px',
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    padding: '12px 16px',
    gap: '10px',
  },
  avatar: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    backgroundColor: '#1877f2',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '700',
    fontSize: '14px',
    flexShrink: 0,
    cursor: 'pointer',
  },
  headerInfo: {
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
  },
  name: {
    fontWeight: '600',
    fontSize: '15px',
    cursor: 'pointer',
    color: '#1c1e21',
  },
  meta: {
    fontSize: '12px',
    color: '#606770',
  },
  deleteBtn: {
    background: 'none',
    border: 'none',
    color: '#606770',
    fontSize: '16px',
    cursor: 'pointer',
    padding: '4px 8px',
  },
  content: {
    padding: '0 16px 12px',
    fontSize: '15px',
    lineHeight: '1.5',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
  image: {
    width: '100%',
    maxHeight: '500px',
    objectFit: 'cover',
  },
  stats: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '8px 16px',
  },
  statText: {
    fontSize: '14px',
    color: '#606770',
    cursor: 'pointer',
  },
  likersList: {
    padding: '8px 16px',
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    backgroundColor: '#f0f2f5',
  },
  likerName: {
    fontSize: '13px',
    backgroundColor: '#fff',
    padding: '4px 8px',
    borderRadius: '12px',
    border: '1px solid #dddfe2',
    cursor: 'pointer',
    color: '#1877f2',
    fontWeight: '600',
  },
  divider: {
    borderTop: '1px solid #dddfe2',
    margin: '0 16px',
  },
  actions: {
    display: 'flex',
    padding: '4px 16px',
  },
  actionBtn: {
    flex: 1,
    background: 'none',
    border: 'none',
    padding: '8px',
    fontSize: '14px',
    fontWeight: '600',
    color: '#606770',
    borderRadius: '4px',
    cursor: 'pointer',
  },
}

export default Post