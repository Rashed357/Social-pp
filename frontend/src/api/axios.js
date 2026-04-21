import axios from 'axios'

const api = axios.create({
    baseURL: 'http://localhost:5000/api',
})

// Automatically attach token to every request
api.interceptors.request.use((config) => {
    const storage = localStorage.getItem('auth-storage')
    if (storage) {
        const parsed = JSON.parse(storage)
        const token = parsed?.state?.token
        if (token) {
            config.headers.Authorization = `Bearer ${token}`
        }
    }
    return config
})

// Handle 401 errors globally
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('auth-storage')
            window.location.href = '/login'
        }
        return Promise.reject(error)
    }
)

export default api