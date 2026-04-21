import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/axios'
import { useAuthStore } from '../store/authStore'

function Register() {
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
  })

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters')
      return
    }
    setLoading(true)
    try {
      const res = await api.post('/auth/register', form)
      setAuth(res.data.token, res.data.user)
      toast.success('Account created!')
      navigate('/feed')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={styles.logo}>SocialApp</h1>
        <p style={styles.tagline}>Create a new account. It's quick and easy.</p>

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.nameRow}>
            <input
              style={styles.input}
              type="text"
              name="first_name"
              placeholder="First name"
              value={form.first_name}
              onChange={handleChange}
              required
            />
            <input
              style={styles.input}
              type="text"
              name="last_name"
              placeholder="Last name"
              value={form.last_name}
              onChange={handleChange}
              required
            />
          </div>
          <input
            style={styles.inputFull}
            type="email"
            name="email"
            placeholder="Email address"
            value={form.email}
            onChange={handleChange}
            required
          />
          <input
            style={styles.inputFull}
            type="password"
            name="password"
            placeholder="Password (min 6 characters)"
            value={form.password}
            onChange={handleChange}
            required
          />
          <button style={styles.button} type="submit" disabled={loading}>
            {loading ? 'Creating account...' : 'Sign Up'}
          </button>
        </form>

        <div style={styles.divider} />

        <p style={styles.loginText}>
          Already have an account?{' '}
          <Link to="/login" style={styles.link}>
            Log in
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
  nameRow: {
    display: 'flex',
    gap: '8px',
  },
  input: {
    padding: '14px 16px',
    fontSize: '15px',
    border: '1px solid #dddfe2',
    borderRadius: '6px',
    width: '100%',
  },
  inputFull: {
    padding: '14px 16px',
    fontSize: '15px',
    border: '1px solid #dddfe2',
    borderRadius: '6px',
    width: '100%',
  },
  button: {
    padding: '14px',
    fontSize: '17px',
    fontWeight: '700',
    backgroundColor: '#42b72a',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    marginTop: '4px',
  },
  divider: {
    borderTop: '1px solid #dddfe2',
    margin: '24px 0',
  },
  loginText: {
    fontSize: '15px',
    color: '#606770',
  },
  link: {
    color: '#1877f2',
    fontWeight: '600',
    textDecoration: 'none',
  },
}

export default Register