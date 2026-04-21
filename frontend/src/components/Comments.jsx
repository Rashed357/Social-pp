import { useState, useEffect, useRef } from 'react'
import toast from 'react-hot-toast'
import api from '../api/axios'
import { useAuthStore } from '../store/authStore'

function Comments({ postId, onCommentCountChange }) {
  const { user } = useAuthStore()
  const [comments, setComments] = useState([])
  const [loading, setLoading] = useState(true)
  const [newComment, setNewComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [replyingTo, setReplyingTo] = useState(null)
  const [replyText, setReplyText] = useState('')
  const replyInputRef = useRef()

  useEffect(() => {
    fetchComments()
  }, [postId])

  useEffect(() => {
    if (replyingTo && replyInputRef.current) {
      replyInputRef.current.focus()
    }
  }, [replyingTo])

  const fetchComments = async () => {
    try {
      const res = await api.get(`/comments/post/${postId}`)
      setComments(res.data)
    } catch {
      toast.error('Failed to load comments')
    } finally {
      setLoading(false)
    }
  }

  const handleAddComment = async (e) => {
    e.preventDefault()
    if (!newComment.trim()) return
    setSubmitting(true)
    try {
      const res = await api.post(`/comments/post/${postId}`, { content: newComment })
      setComments(prev => [...prev, res.data])
      setNewComment('')
    } catch {
      toast.error('Failed to add comment')
    } finally {
      setSubmitting(false)
      onCommentCountChange(1)
    }
  }

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Delete this comment?')) return
    try {
      await api.delete(`/comments/${commentId}`)
      setComments(prev => prev.filter(c => c.id !== commentId))
      onCommentCountChange(-1)
    } catch {
      toast.error('Failed to delete comment')
    }
  }

  const handleLikeComment = async (commentId) => {
    try {
      const res = await api.post(`/comments/${commentId}/like`)
      setComments(prev => prev.map(c => {
        if (c.id !== commentId) return c
        return {
          ...c,
          liked_by_me: res.data.liked,
          like_count: res.data.liked
            ? parseInt(c.like_count) + 1
            : parseInt(c.like_count) - 1,
        }
      }))
    } catch {
      toast.error('Failed to like comment')
    }
  }

  const handleStartReply = (commentId, name) => {
    if (replyingTo?.commentId === commentId && replyingTo?.name === name) {
      setReplyingTo(null)
      setReplyText('')
    } else {
      setReplyingTo({ commentId, name })
      setReplyText(`@${name} `)
    }
  }

  const handleAddReply = async (e, commentId) => {
    e.preventDefault()
    if (!replyText.trim()) return
    try {
      const res = await api.post(`/comments/reply/${commentId}`, { content: replyText })
      setComments(prev => prev.map(c => {
        if (c.id !== commentId) return c
        return { ...c, replies: [...(c.replies || []), res.data] }
      }))
      setReplyText('')
      setReplyingTo(null)
    } catch {
      toast.error('Failed to add reply')
    }
  }

  const handleDeleteReply = async (replyId, commentId) => {
    if (!window.confirm('Delete this reply?')) return
    try {
      await api.delete(`/comments/reply/${replyId}`)
      setComments(prev => prev.map(c => {
        if (c.id !== commentId) return c
        return { ...c, replies: c.replies.filter(r => r.id !== replyId) }
      }))
    } catch {
      toast.error('Failed to delete reply')
    }
  }

  const handleLikeReply = async (replyId, commentId) => {
    try {
      const res = await api.post(`/comments/reply/${replyId}/like`)
      setComments(prev => prev.map(c => {
        if (c.id !== commentId) return c
        return {
          ...c,
          replies: c.replies.map(r => {
            if (r.id !== replyId) return r
            return {
              ...r,
              liked_by_me: res.data.liked,
              like_count: res.data.liked
                ? parseInt(r.like_count) + 1
                : parseInt(r.like_count) - 1,
            }
          }),
        }
      }))
    } catch {
      toast.error('Failed to like reply')
    }
  }

  const handleShowLikes = async (type, id) => {
    try {
      const url = type === 'comment'
        ? `/comments/${id}/likes`
        : `/comments/reply/${id}/likes`
      const res = await api.get(url)
      const names = res.data.map(u => `${u.first_name} ${u.last_name}`).join(', ')
      toast(names || 'No likes yet', { icon: '👍' })
    } catch {
      toast.error('Failed to load likes')
    }
  }

  const autoResize = (el) => {
    el.style.height = 'auto'
    el.style.height = el.scrollHeight + 'px'
  }

  const formatDate = (dateStr) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', {
      month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    })
  }

  if (loading) return <div style={styles.loading}>Loading comments...</div>

  return (
    <div style={styles.container}>

      {/* ── Add Comment ── */}
      <div style={styles.row}>
        <div style={styles.avatar}>
          {user?.first_name?.[0]}{user?.last_name?.[0]}
        </div>
        <div style={styles.inputWrapper}>
          <textarea
            style={styles.textarea}
            placeholder="Write a comment..."
            value={newComment}
            rows={1}
            onChange={e => {
              setNewComment(e.target.value)
              autoResize(e.target)
            }}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleAddComment(e)
              }
            }}
          />
          {newComment.trim() && (
            <button
              style={styles.sendBtn}
              disabled={submitting}
              onClick={handleAddComment}
            >
              {submitting ? '…' : '➤'}
            </button>
          )}
        </div>
      </div>

      {/* ── Hint ── */}
      <p style={styles.hint}>Enter to send · Shift+Enter for new line</p>

      {/* ── Empty state ── */}
      {comments.length === 0 && (
        <p style={styles.noComments}>No comments yet. Be the first!</p>
      )}

      {/* ── Comments List ── */}
      {comments.map(comment => (
        <div key={comment.id} style={styles.commentBlock}>

          {/* Comment */}
          <div style={styles.row}>
            <div style={styles.avatar}>
              {comment.first_name[0]}{comment.last_name[0]}
            </div>
            <div style={styles.contentCol}>
              <div style={styles.bubble}>
                <span style={styles.authorName}>
                  {comment.first_name} {comment.last_name}
                </span>
                <p style={styles.bodyText}>{comment.content}</p>
              </div>
              <div style={styles.actionRow}>
                <button
                  style={{
                    ...styles.actionLink,
                    color: comment.liked_by_me ? '#1877f2' : '#606770',
                    fontWeight: comment.liked_by_me ? '700' : '600',
                  }}
                  onClick={() => handleLikeComment(comment.id)}
                >
                  Like
                </button>
                {parseInt(comment.like_count) > 0 && (
                  <span
                    style={styles.likeChip}
                    onClick={() => handleShowLikes('comment', comment.id)}
                    title="See who liked"
                  >
                    👍 {comment.like_count}
                  </span>
                )}
                <button
                  style={styles.actionLink}
                  onClick={() => handleStartReply(
                    comment.id,
                    `${comment.first_name} ${comment.last_name}`
                  )}
                >
                  Reply
                </button>
                <span style={styles.timestamp}>{formatDate(comment.created_at)}</span>
                {user?.id === comment.user_id && (
                  <button
                    style={{ ...styles.actionLink, color: '#e74c3c' }}
                    onClick={() => handleDeleteComment(comment.id)}
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* ── Replies ── */}
          {(comment.replies?.length > 0 || replyingTo?.commentId === comment.id) && (
            <div style={styles.repliesWrapper}>

              {comment.replies?.map(reply => (
                <div key={reply.id} style={styles.row}>
                  <div style={{ ...styles.avatar, ...styles.smallAvatar }}>
                    {reply.first_name[0]}{reply.last_name[0]}
                  </div>
                  <div style={styles.contentCol}>
                    <div style={styles.bubble}>
                      <span style={styles.authorName}>
                        {reply.first_name} {reply.last_name}
                      </span>
                      <p style={styles.bodyText}>{reply.content}</p>
                    </div>
                    <div style={styles.actionRow}>
                      <button
                        style={{
                          ...styles.actionLink,
                          color: reply.liked_by_me ? '#1877f2' : '#606770',
                          fontWeight: reply.liked_by_me ? '700' : '600',
                        }}
                        onClick={() => handleLikeReply(reply.id, comment.id)}
                      >
                        Like
                      </button>
                      {parseInt(reply.like_count) > 0 && (
                        <span
                          style={styles.likeChip}
                          onClick={() => handleShowLikes('reply', reply.id)}
                          title="See who liked"
                        >
                          👍 {reply.like_count}
                        </span>
                      )}
                      <button
                        style={styles.actionLink}
                        onClick={() => handleStartReply(
                          comment.id,
                          `${reply.first_name} ${reply.last_name}`
                        )}
                      >
                        Reply
                      </button>
                      <span style={styles.timestamp}>{formatDate(reply.created_at)}</span>
                      {user?.id === reply.user_id && (
                        <button
                          style={{ ...styles.actionLink, color: '#e74c3c' }}
                          onClick={() => handleDeleteReply(reply.id, comment.id)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {/* ── Reply Input ── */}
              {replyingTo?.commentId === comment.id && (
                <div style={styles.row}>
                  <div style={{ ...styles.avatar, ...styles.smallAvatar }}>
                    {user?.first_name?.[0]}{user?.last_name?.[0]}
                  </div>
                  <div style={styles.inputWrapper}>
                    <textarea
                      ref={replyInputRef}
                      style={styles.textarea}
                      placeholder={`Replying to ${replyingTo.name}...`}
                      value={replyText}
                      rows={1}
                      onChange={e => {
                        setReplyText(e.target.value)
                        autoResize(e.target)
                      }}
                      onKeyDown={e => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault()
                          handleAddReply(e, comment.id)
                        }
                        if (e.key === 'Escape') {
                          setReplyingTo(null)
                          setReplyText('')
                        }
                      }}
                    />
                    <button
                      style={{ ...styles.actionLink, fontSize: '13px', marginRight: '4px' }}
                      onClick={() => { setReplyingTo(null); setReplyText('') }}
                    >
                      ✕
                    </button>
                    {replyText.trim() && (
                      <button
                        style={styles.sendBtn}
                        onClick={e => handleAddReply(e, comment.id)}
                      >
                        ➤
                      </button>
                    )}
                  </div>
                </div>
              )}

            </div>
          )}

        </div>
      ))}
    </div>
  )
}

const styles = {
  container: {
    padding: '8px 16px 16px',
    backgroundColor: '#f0f2f5',
  },
  loading: {
    padding: '16px',
    textAlign: 'center',
    color: '#606770',
    fontSize: '14px',
  },
  noComments: {
    textAlign: 'center',
    color: '#90949c',
    fontSize: '13px',
    padding: '8px 0 4px',
  },
  hint: {
    fontSize: '11px',
    color: '#b0b3b8',
    marginBottom: '8px',
    marginLeft: '40px',
  },
  row: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '8px',
    marginBottom: '8px',
  },
  avatar: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    backgroundColor: '#1877f2',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '700',
    fontSize: '12px',
    flexShrink: 0,
  },
  smallAvatar: {
    width: '26px',
    height: '26px',
    fontSize: '10px',
  },
  inputWrapper: {
    flex: 1,
    display: 'flex',
    alignItems: 'flex-end',
    backgroundColor: '#fff',
    borderRadius: '18px',
    padding: '6px 10px',
    border: '1px solid #dddfe2',
    gap: '6px',
  },
  textarea: {
    flex: 1,
    border: 'none',
    fontSize: '14px',
    backgroundColor: 'transparent',
    fontFamily: 'inherit',
    resize: 'none',
    overflowY: 'hidden',
    lineHeight: '1.4',
    padding: '2px 0',
    minHeight: '20px',
    maxHeight: '120px',
    overflowX: 'hidden',
  },
  sendBtn: {
    background: 'none',
    border: 'none',
    color: '#1877f2',
    fontSize: '16px',
    cursor: 'pointer',
    padding: '0 2px',
    flexShrink: 0,
  },
  commentBlock: {
    marginBottom: '4px',
  },
  contentCol: {
    flex: 1,
  },
  bubble: {
    backgroundColor: '#fff',
    borderRadius: '18px',
    padding: '8px 12px',
    display: 'inline-block',
    maxWidth: '100%',
  },
  authorName: {
    fontWeight: '600',
    fontSize: '13px',
    display: 'block',
    marginBottom: '2px',
  },
  bodyText: {
    fontSize: '14px',
    lineHeight: '1.4',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
  actionRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '2px 8px',
    flexWrap: 'wrap',
  },
  actionLink: {
    background: 'none',
    border: 'none',
    fontSize: '12px',
    fontWeight: '600',
    color: '#606770',
    cursor: 'pointer',
    padding: 0,
  },
  likeChip: {
    fontSize: '12px',
    color: '#606770',
    cursor: 'pointer',
    backgroundColor: '#fff',
    border: '1px solid #dddfe2',
    borderRadius: '10px',
    padding: '1px 6px',
  },
  timestamp: {
    fontSize: '11px',
    color: '#90949c',
  },
  repliesWrapper: {
    marginLeft: '40px',
    marginTop: '2px',
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
}

export default Comments