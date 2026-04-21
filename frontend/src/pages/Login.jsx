import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/axios'
import { useAuthStore } from '../store/authStore'

function Login() {
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({ email: '', password: '' })

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await api.post('/auth/login', form)
      setAuth(res.data.token, res.data.user)
      toast.success('Welcome back!')
      navigate('/feed')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={styles.logo}>SocialApp</h1>
        <p style={styles.tagline}>Connect with friends and the world.</p>

        <form onSubmit={handleSubmit} style={styles.form}>
          <input
            style={styles.input}
            type="email"
            name="email"
            placeholder="Email address"
            value={form.email}
            onChange={handleChange}
            required
          />
          <input
            style={styles.input}
            type="password"
            name="password"
            placeholder="Password"
            value={form.password}
            onChange={handleChange}
            required
          />
          <button style={styles.button} type="submit" disabled={loading}>
            {loading ? 'Logging in...' : 'Log In'}
          </button>
        </form>

        <div style={styles.divider} />

        <p style={styles.registerText}>
          Don't have an account?{' '}
          <Link to="/register" style={styles.link}>
            Sign up
          </Link>
        </p>
      </div>
    </div>
  )
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0f2f5',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: '8px',
    padding: '40px',
    width: '100%',
    maxWidth: '400px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    textAlign: 'center',
  },
  logo: {
    fontSize: '32px',
    color: '#1877f2',
    fontWeight: '700',
    marginBottom: '8px',
  },
  tagline: {
    fontSize: '16px',
    color: '#606770',
    marginBottom: '24px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  input: {
    padding: '14px 16px',
    fontSize: '16px',
    border: '1px solid #dddfe2',
    borderRadius: '6px',
    width: '100%',
  },
  button: {
    padding: '14px',
    fontSize: '17px',
    fontWeight: '700',
    backgroundColor: '#1877f2',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    marginTop: '4px',
  },
  divider: {
    borderTop: '1px solid #dddfe2',
    margin: '24px 0',
  },
  registerText: {
    fontSize: '15px',
    color: '#606770',
  },
  link: {
    color: '#1877f2',
    fontWeight: '600',
    textDecoration: 'none',
  },
}

export default Login