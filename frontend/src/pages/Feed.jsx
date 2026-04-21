import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/axios'
import { useAuthStore } from '../store/authStore'
import Post from '../components/Post'

function Feed() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [form, setForm] = useState({ content: '', visibility: 'public' })
  const [image, setImage] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const fileRef = useRef()

  useEffect(() => {
    fetchPosts(1, true)
  }, [])

  const fetchPosts = async (pageNum = 1, reset = false) => {
    try {
      const res = await api.get(`/posts?page=${pageNum}&limit=10`)
      if (reset) {
        setPosts(res.data)
      } else {
        setPosts(prev => [...prev, ...res.data])
      }
      setHasMore(res.data.length === 10)
      setPage(pageNum)
    } catch {
      toast.error('Failed to load posts')
    } finally {
      setLoading(false)
    }
  }

  const handleImageChange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    setImage(file)
    setImagePreview(URL.createObjectURL(file))
  }

  const handleRemoveImage = () => {
    setImage(null)
    setImagePreview(null)
    fileRef.current.value = ''
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.content.trim() && !image) {
      toast.error('Post must have text or image')
      return
    }
    setSubmitting(true)
    try {
      const formData = new FormData()
      formData.append('content', form.content)
      formData.append('visibility', form.visibility)
      if (image) formData.append('image', image)

      const res = await api.post('/posts', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      setPosts(prev => [res.data, ...prev])
      setForm({ content: '', visibility: 'public' })
      setImage(null)
      setImagePreview(null)
      if (fileRef.current) fileRef.current.value = ''
      toast.success('Post created!')
    } catch {
      toast.error('Failed to create post')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = (postId) => {
    setPosts(prev => prev.filter(p => p.id !== postId))
  }

  const handleLoadMore = () => {
    fetchPosts(page + 1, false)
  }

  return (
    <div style={styles.container}>
      {/* Navbar */}
      <div style={styles.navbar}>
        <span style={styles.logo}>SocialApp</span>
        <div style={styles.navRight}>
          <span
            style={styles.navUser}
            onClick={() => navigate(`/profile/${user?.id}`)}
          >
            {user?.first_name} {user?.last_name}
          </span>
          <button style={styles.logoutBtn} onClick={logout}>
            Log Out
          </button>
        </div>
      </div>

      {/* Main content */}
      <div style={styles.main}>
        {/* Create Post */}
        <div style={styles.card}>
          <div style={styles.createHeader}>
            <div
              style={styles.avatar}
              onClick={() => navigate(`/profile/${user?.id}`)}
            >
              {user?.first_name?.[0]}{user?.last_name?.[0]}
            </div>
            <textarea
              style={styles.textarea}
              placeholder={`What's on your mind, ${user?.first_name}?`}
              value={form.content}
              onChange={e => setForm({ ...form, content: e.target.value })}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  handleSubmit(e)
                }
              }}
              rows={3}
            />
          </div>

          {/* Image Preview */}
          {imagePreview && (
            <div style={styles.previewWrapper}>
              <img src={imagePreview} alt="preview" style={styles.preview} />
              <button style={styles.removeImg} onClick={handleRemoveImage}>✕</button>
            </div>
          )}

          <div style={styles.createFooter}>
            <div style={styles.footerLeft}>
              <button
                style={styles.photoBtn}
                onClick={() => fileRef.current.click()}
                type="button"
              >
                📷 Photo
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleImageChange}
              />
              <select
                style={styles.select}
                value={form.visibility}
                onChange={e => setForm({ ...form, visibility: e.target.value })}
              >
                <option value="public">🌐 Public</option>
                <option value="private">🔒 Private</option>
              </select>
            </div>
            <button
              style={styles.postBtn}
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? 'Posting...' : 'Post'}
            </button>
          </div>
        </div>

        {/* Posts Feed */}
        {loading ? (
          <div style={styles.loading}>Loading posts...</div>
        ) : posts.length === 0 ? (
          <div style={styles.empty}>
            No posts yet. Be the first to post!
          </div>
        ) : (
          <>
            {posts.map(post => (
              <Post key={post.id} post={post} onDelete={handleDelete} />
            ))}
            {hasMore && (
              <button style={styles.loadMore} onClick={handleLoadMore}>
                Load more posts
              </button>
            )}
          </>
        )}
      </div>
    </div>
  )
}

const styles = {
  container: {
    minHeight: '100vh',
    backgroundColor: '#f0f2f5',
  },
  navbar: {
    backgroundColor: '#fff',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    padding: '0 24px',
    height: '56px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'sticky',
    top: 0,
    zIndex: 100,
  },
  logo: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#1877f2',
  },
  navRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
  },
  navUser: {
    fontSize: '15px',
    fontWeight: '600',
    color: '#1877f2',
    cursor: 'pointer',
  },
  logoutBtn: {
    padding: '8px 16px',
    backgroundColor: '#e4e6eb',
    border: 'none',
    borderRadius: '6px',
    fontWeight: '600',
    fontSize: '14px',
    color: '#1c1e21',
    cursor: 'pointer',
  },
  main: {
    maxWidth: '600px',
    margin: '0 auto',
    padding: '24px 16px',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: '8px',
    boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
    marginBottom: '16px',
    padding: '16px',
  },
  createHeader: {
    display: 'flex',
    gap: '12px',
    marginBottom: '12px',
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
  textarea: {
    flex: 1,
    border: 'none',
    resize: 'none',
    fontSize: '16px',
    backgroundColor: '#f0f2f5',
    borderRadius: '20px',
    padding: '10px 16px',
    fontFamily: 'inherit',
  },
  previewWrapper: {
    position: 'relative',
    marginBottom: '12px',
  },
  preview: {
    width: '100%',
    maxHeight: '300px',
    objectFit: 'cover',
    borderRadius: '8px',
  },
  removeImg: {
    position: 'absolute',
    top: '8px',
    right: '8px',
    backgroundColor: 'rgba(0,0,0,0.6)',
    color: '#fff',
    border: 'none',
    borderRadius: '50%',
    width: '28px',
    height: '28px',
    fontSize: '14px',
    cursor: 'pointer',
  },
  createFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTop: '1px solid #dddfe2',
    paddingTop: '12px',
  },
  footerLeft: {
    display: 'flex',
    gap: '8px',
    alignItems: 'center',
  },
  photoBtn: {
    background: 'none',
    border: 'none',
    padding: '8px 12px',
    borderRadius: '6px',
    fontSize: '14px',
    fontWeight: '600',
    color: '#606770',
    cursor: 'pointer',
  },
  select: {
    border: '1px solid #dddfe2',
    borderRadius: '6px',
    padding: '6px 10px',
    fontSize: '14px',
    color: '#1c1e21',
    backgroundColor: '#fff',
    cursor: 'pointer',
  },
  postBtn: {
    padding: '8px 24px',
    backgroundColor: '#1877f2',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    fontWeight: '600',
    fontSize: '15px',
    cursor: 'pointer',
  },
  loading: {
    textAlign: 'center',
    padding: '40px',
    color: '#606770',
    fontSize: '16px',
  },
  empty: {
    textAlign: 'center',
    padding: '40px',
    color: '#606770',
    fontSize: '16px',
    backgroundColor: '#fff',
    borderRadius: '8px',
    boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
  },
  loadMore: {
    width: '100%',
    padding: '12px',
    backgroundColor: '#fff',
    border: '1px solid #dddfe2',
    borderRadius: '8px',
    fontSize: '15px',
    fontWeight: '600',
    color: '#1877f2',
    cursor: 'pointer',
    marginTop: '8px',
  },
}

export default Feed