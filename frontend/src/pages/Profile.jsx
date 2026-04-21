import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/axios'
import { useAuthStore } from '../store/authStore'
import Post from '../components/Post'

function Profile() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const [profile, setProfile] = useState(null)
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [postsLoading, setPostsLoading] = useState(true)
  const [following, setFollowing] = useState(false)
  const [followerCount, setFollowerCount] = useState(0)
  const [followingCount, setFollowingCount] = useState(0)
  const [showFollowers, setShowFollowers] = useState(false)
  const [showFollowing, setShowFollowing] = useState(false)
  const [followersList, setFollowersList] = useState([])
  const [followingList, setFollowingList] = useState([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)

  const isOwnProfile = parseInt(userId) === user?.id

  useEffect(() => {
    fetchProfile()
    fetchPosts(1, true)
  }, [userId])

  const fetchProfile = async () => {
    setLoading(true)
    try {
      const res = await api.get(`/profile/${userId}`)
      setProfile(res.data)
      setFollowing(res.data.is_following)
      setFollowerCount(parseInt(res.data.follower_count))
      setFollowingCount(parseInt(res.data.following_count))
    } catch {
      toast.error('Failed to load profile')
    } finally {
      setLoading(false)
    }
  }

  const fetchPosts = async (pageNum = 1, reset = false) => {
    setPostsLoading(true)
    try {
      const res = await api.get(`/profile/${userId}/posts?page=${pageNum}&limit=10`)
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
      setPostsLoading(false)
    }
  }

  const handleFollow = async () => {
    try {
      const res = await api.post(`/profile/${userId}/follow`)
      setFollowing(res.data.following)
      setFollowerCount(prev => res.data.following ? prev + 1 : prev - 1)
      toast.success(res.data.following ? 'Following!' : 'Unfollowed')
    } catch {
      toast.error('Failed to follow')
    }
  }

  const handleShowFollowers = async () => {
    if (showFollowers) { setShowFollowers(false); return }
    try {
      const res = await api.get(`/profile/${userId}/followers`)
      setFollowersList(res.data)
      setShowFollowers(true)
      setShowFollowing(false)
    } catch {
      toast.error('Failed to load followers')
    }
  }

  const handleShowFollowing = async () => {
    if (showFollowing) { setShowFollowing(false); return }
    try {
      const res = await api.get(`/profile/${userId}/following`)
      setFollowingList(res.data)
      setShowFollowing(true)
      setShowFollowers(false)
    } catch {
      toast.error('Failed to load following')
    }
  }

  const handleDeletePost = (postId) => {
    setPosts(prev => prev.filter(p => p.id !== postId))
  }

  const handleLoadMore = () => {
    fetchPosts(page + 1, false)
  }

  if (loading) return (
    <div style={styles.pageContainer}>
      <div style={styles.navbar}>
        <span style={styles.logo} onClick={() => navigate('/feed')}>SocialApp</span>
      </div>
      <div style={styles.loading}>Loading profile...</div>
    </div>
  )

  if (!profile) return (
    <div style={styles.pageContainer}>
      <div style={styles.navbar}>
        <span style={styles.logo} onClick={() => navigate('/feed')}>SocialApp</span>
      </div>
      <div style={styles.loading}>User not found.</div>
    </div>
  )

  return (
    <div style={styles.pageContainer}>
      {/* Navbar */}
      <div style={styles.navbar}>
        <span style={styles.logo} onClick={() => navigate('/feed')}>SocialApp</span>
        <button style={styles.backBtn} onClick={() => navigate('/feed')}>
          ← Back to Feed
        </button>
      </div>

      <div style={styles.main}>
        {/* Profile Card */}
        <div style={styles.profileCard}>
          {/* Avatar */}
          <div style={styles.bigAvatar}>
            {profile.first_name[0]}{profile.last_name[0]}
          </div>

          {/* Name */}
          <h1 style={styles.profileName}>
            {profile.first_name} {profile.last_name}
          </h1>
          <p style={styles.profileEmail}>{profile.email}</p>
          <p style={styles.joinDate}>
            Joined {new Date(profile.created_at).toLocaleDateString('en-US', {
              month: 'long', year: 'numeric'
            })}
          </p>

          {/* Stats */}
          <div style={styles.statsRow}>
            <div style={styles.statItem} onClick={handleShowFollowers}>
              <span style={styles.statNumber}>{followerCount}</span>
              <span style={styles.statLabel}>Followers</span>
            </div>
            <div style={styles.statDivider} />
            <div style={styles.statItem} onClick={handleShowFollowing}>
              <span style={styles.statNumber}>{followingCount}</span>
              <span style={styles.statLabel}>Following</span>
            </div>
            <div style={styles.statDivider} />
            <div style={styles.statItem}>
              <span style={styles.statNumber}>{posts.length}</span>
              <span style={styles.statLabel}>Posts</span>
            </div>
          </div>

          {/* Follow Button */}
          {!isOwnProfile && (
            <button
              style={{
                ...styles.followBtn,
                backgroundColor: following ? '#e4e6eb' : '#1877f2',
                color: following ? '#1c1e21' : '#fff',
              }}
              onClick={handleFollow}
            >
              {following ? 'Following ✓' : '+ Follow'}
            </button>
          )}

          {isOwnProfile && (
            <div style={styles.ownProfileBadge}>This is your profile</div>
          )}
        </div>

        {/* Followers List */}
        {showFollowers && (
          <div style={styles.listCard}>
            <h3 style={styles.listTitle}>Followers</h3>
            {followersList.length === 0 ? (
              <p style={styles.emptyList}>No followers yet</p>
            ) : (
              followersList.map(u => (
                <div
                  key={u.id}
                  style={styles.userRow}
                  onClick={() => {
                    setShowFollowers(false)
                    navigate(`/profile/${u.id}`)
                  }}
                >
                  <div style={styles.smallAvatar}>
                    {u.first_name[0]}{u.last_name[0]}
                  </div>
                  <span style={styles.userName}>
                    {u.first_name} {u.last_name}
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {/* Following List */}
        {showFollowing && (
          <div style={styles.listCard}>
            <h3 style={styles.listTitle}>Following</h3>
            {followingList.length === 0 ? (
              <p style={styles.emptyList}>Not following anyone yet</p>
            ) : (
              followingList.map(u => (
                <div
                  key={u.id}
                  style={styles.userRow}
                  onClick={() => {
                    setShowFollowing(false)
                    navigate(`/profile/${u.id}`)
                  }}
                >
                  <div style={styles.smallAvatar}>
                    {u.first_name[0]}{u.last_name[0]}
                  </div>
                  <span style={styles.userName}>
                    {u.first_name} {u.last_name}
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {/* Posts */}
        <h2 style={styles.postsTitle}>
          {isOwnProfile ? 'Your Posts' : `${profile.first_name}'s Posts`}
        </h2>

        {postsLoading ? (
          <div style={styles.loading}>Loading posts...</div>
        ) : posts.length === 0 ? (
          <div style={styles.emptyPosts}>
            {isOwnProfile ? 'You have no posts yet.' : 'No public posts yet.'}
          </div>
        ) : (
          <>
            {posts.map(post => (
              <Post key={post.id} post={post} onDelete={handleDeletePost} />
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
  pageContainer: {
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
    cursor: 'pointer',
  },
  backBtn: {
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
  loading: {
    textAlign: 'center',
    padding: '60px',
    color: '#606770',
    fontSize: '16px',
  },
  profileCard: {
    backgroundColor: '#fff',
    borderRadius: '8px',
    boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
    padding: '32px 24px',
    textAlign: 'center',
    marginBottom: '16px',
  },
  bigAvatar: {
    width: '80px',
    height: '80px',
    borderRadius: '50%',
    backgroundColor: '#1877f2',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '700',
    fontSize: '28px',
    margin: '0 auto 16px',
  },
  profileName: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#1c1e21',
    marginBottom: '4px',
  },
  profileEmail: {
    fontSize: '14px',
    color: '#606770',
    marginBottom: '4px',
  },
  joinDate: {
    fontSize: '13px',
    color: '#90949c',
    marginBottom: '20px',
  },
  statsRow: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '0',
    marginBottom: '20px',
    backgroundColor: '#f0f2f5',
    borderRadius: '8px',
    padding: '12px 0',
  },
  statItem: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    cursor: 'pointer',
  },
  statNumber: {
    fontSize: '20px',
    fontWeight: '700',
    color: '#1c1e21',
  },
  statLabel: {
    fontSize: '12px',
    color: '#606770',
    marginTop: '2px',
  },
  statDivider: {
    width: '1px',
    height: '32px',
    backgroundColor: '#dddfe2',
  },
  followBtn: {
    padding: '10px 40px',
    border: 'none',
    borderRadius: '6px',
    fontSize: '15px',
    fontWeight: '700',
    cursor: 'pointer',
  },
  ownProfileBadge: {
    display: 'inline-block',
    padding: '8px 20px',
    backgroundColor: '#f0f2f5',
    borderRadius: '6px',
    fontSize: '14px',
    color: '#606770',
    fontWeight: '600',
  },
  listCard: {
    backgroundColor: '#fff',
    borderRadius: '8px',
    boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
    padding: '16px',
    marginBottom: '16px',
  },
  listTitle: {
    fontSize: '16px',
    fontWeight: '700',
    marginBottom: '12px',
    color: '#1c1e21',
  },
  emptyList: {
    color: '#606770',
    fontSize: '14px',
    textAlign: 'center',
    padding: '8px',
  },
  userRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '8px',
    borderRadius: '8px',
    cursor: 'pointer',
  },
  smallAvatar: {
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    backgroundColor: '#1877f2',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '700',
    fontSize: '13px',
    flexShrink: 0,
  },
  userName: {
    fontSize: '15px',
    fontWeight: '600',
    color: '#1c1e21',
  },
  postsTitle: {
    fontSize: '18px',
    fontWeight: '700',
    color: '#1c1e21',
    marginBottom: '12px',
    paddingLeft: '4px',
  },
  emptyPosts: {
    textAlign: 'center',
    padding: '40px',
    color: '#606770',
    fontSize: '15px',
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

export default Profile