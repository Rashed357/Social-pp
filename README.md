# SocialApp — Full Stack Social Media Application

## Overview
SocialApp is a full-stack social media web application built with React.js, Node.js, Express, and PostgreSQL. It allows users to register, log in, and interact through posts, comments, replies, likes, and a full follow/profile system.

---

## Tech Stack

### Frontend
- **React.js** (Vite) — UI framework
- **React Router DOM** — client-side routing
- **Axios** — HTTP requests to the backend
- **Zustand** — global auth state management
- **React Hot Toast** — user notifications

### Backend
- **Node.js + Express** — REST API server
- **PostgreSQL** — relational database
- **bcryptjs** — password hashing
- **JSON Web Tokens (JWT)** — stateless authentication
- **Cloudinary** — cloud image storage
- **Multer** — multipart file handling

---

## Features

### Authentication & Authorization
- Secure JWT-based authentication with 7-day token expiry
- Passwords hashed with bcryptjs (salt rounds: 12)
- Protected routes — feed and profiles are inaccessible without a valid token
- Registration requires: first name, last name, email, password (min 6 chars)
- Token stored in localStorage via Zustand persist middleware
- Auto logout on token expiry (401 response interceptor)

### Feed Page
- Displays all public posts + the logged-in user's own private posts
- Posts sorted by newest first
- Pagination (10 posts per page, load more button)
- Only accessible to logged-in users
- Click on any author name or avatar to visit their profile

### Posts
- Create posts with text, image, or both
- Images uploaded to Cloudinary (max 5MB, jpg/png/gif/webp)
- Public posts visible to all users
- Private posts visible only to the author
- Delete own posts
- Like / Unlike with live count update
- See full list of who liked a post (clickable — navigates to their profile)

### Comments
- Add comments to any accessible post
- Delete own comments
- Like / Unlike comments
- See who liked a comment (shown as toast notification)
- Enter to submit, Shift+Enter for new line
- Comment box auto-grows as you type

### Replies (Nested — Facebook style)
- Reply to any comment or any reply
- Replies are grouped and indented under their parent comment
- Replying to a reply prefills @Name automatically
- Delete own replies
- Like / Unlike replies
- See who liked a reply
- Press Escape to cancel a reply
- Enter to submit, Shift+Enter for new line

### Profile System
- Every user has a profile page at `/profile/:userId`
- Shows full name, email, join date
- Shows follower count, following count, post count
- Click Followers / Following count to see the full list
- Follow / Unfollow any user (cannot follow yourself)
- Profile timeline shows all of that user's public posts (+ private posts if it's your own profile)
- Clicking any author name or avatar anywhere navigates to their profile
- Your own name in the navbar is clickable — goes to your profile

---

## Database Design

### Tables
| Table | Description |
|---|---|
| `users` | Stores user accounts |
| `posts` | Stores posts with visibility flag |
| `comments` | Stores comments linked to posts |
| `replies` | Stores replies linked to comments |
| `post_likes` | Many-to-many: users ↔ posts |
| `comment_likes` | Many-to-many: users ↔ comments |
| `reply_likes` | Many-to-many: users ↔ replies |
| `follows` | Many-to-many: users ↔ users (follower/following) |

### Performance Indexes
Indexes are created on all foreign keys and frequently queried columns:
- `posts.user_id`, `posts.created_at DESC`
- `comments.post_id`
- `replies.comment_id`
- `post_likes.post_id`, `comment_likes.comment_id`, `reply_likes.reply_id`
- `follows.follower_id`, `follows.following_id`

This ensures fast queries even with millions of posts and reads.

---

## Security Decisions
- Passwords are never stored in plain text — always hashed with bcrypt
- JWT secret is stored in `.env` and never exposed to the frontend
- All feed, post, comment, and profile routes require a valid JWT token
- Users can only delete their own posts, comments, and replies
- Private posts are filtered at the database level — not just the frontend
- File uploads are validated by MIME type and size (5MB max)
- CORS is restricted to the frontend origin only (`http://localhost:5173`)
- Input validation on all auth endpoints
- Users cannot follow themselves (enforced on the backend)

---

## Scalability Decisions
- Database indexes on all high-read columns for fast lookups
- Pagination implemented on feed and profile timelines (10 posts per page)
- Images stored on Cloudinary CDN — no load on the app server
- PostgreSQL connection pool (max 20 connections) for high concurrency
- Stateless JWT auth — no server-side session storage needed
- Follow system uses UNIQUE constraint to prevent duplicate follows at DB level

---

## Project Structure
social-app/
├── backend/
│   ├── config/
│   │   ├── db.js                 # PostgreSQL connection pool
│   │   ├── cloudinary.js         # Cloudinary configuration
│   │   └── schema.sql            # Database schema
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── postController.js
│   │   ├── commentController.js
│   │   └── profileController.js
│   ├── middleware/
│   │   ├── auth.js               # JWT verification middleware
│   │   └── upload.js             # Multer file upload middleware
│   ├── routes/
│   │   ├── auth.js
│   │   ├── posts.js
│   │   ├── comments.js
│   │   └── profile.js
│   ├── .env                      # Environment variables (not committed)
│   └── server.js                 # Express app entry point
│
└── frontend/
└── src/
├── api/
│   └── axios.js          # Axios instance with interceptors
├── components/
│   ├── Post.jsx          # Post card with like, comment, delete
│   ├── Comments.jsx      # Nested comments & replies
│   └── ProtectedRoute.jsx
├── pages/
│   ├── Login.jsx
│   ├── Register.jsx
│   ├── Feed.jsx
│   └── Profile.jsx       # User profile & follow system
├── store/
│   └── authStore.js      # Zustand global auth store
└── App.jsx

---

## API Endpoints

### Auth
| Method | Endpoint | Description | Auth |
|---|---|---|---|
| POST | `/api/auth/register` | Register new user | No |
| POST | `/api/auth/login` | Login user | No |
| GET | `/api/auth/me` | Get current user | Yes |

### Posts
| Method | Endpoint | Description | Auth |
|---|---|---|---|
| GET | `/api/posts` | Get all accessible posts | Yes |
| POST | `/api/posts` | Create a post | Yes |
| GET | `/api/posts/:id` | Get single post | Yes |
| DELETE | `/api/posts/:id` | Delete own post | Yes |
| POST | `/api/posts/:id/like` | Toggle like on post | Yes |
| GET | `/api/posts/:id/likes` | Get post likers | Yes |

### Comments & Replies
| Method | Endpoint | Description | Auth |
|---|---|---|---|
| GET | `/api/comments/post/:postId` | Get comments for a post | Yes |
| POST | `/api/comments/post/:postId` | Add comment | Yes |
| DELETE | `/api/comments/:id` | Delete own comment | Yes |
| POST | `/api/comments/:id/like` | Toggle like on comment | Yes |
| GET | `/api/comments/:id/likes` | Get comment likers | Yes |
| POST | `/api/comments/reply/:commentId` | Add reply | Yes |
| DELETE | `/api/comments/reply/:id` | Delete own reply | Yes |
| POST | `/api/comments/reply/:id/like` | Toggle like on reply | Yes |
| GET | `/api/comments/reply/:id/likes` | Get reply likers | Yes |

### Profile & Follow
| Method | Endpoint | Description | Auth |
|---|---|---|---|
| GET | `/api/profile/:userId` | Get user profile | Yes |
| GET | `/api/profile/:userId/posts` | Get user's posts | Yes |
| POST | `/api/profile/:userId/follow` | Follow / Unfollow user | Yes |
| GET | `/api/profile/:userId/followers` | Get followers list | Yes |
| GET | `/api/profile/:userId/following` | Get following list | Yes |

---

## How to Run Locally

### Prerequisites
- Node.js v18+
- PostgreSQL 18+
- Cloudinary account (free)

### Backend Setup
```bash
cd backend
npm install
# Fill in .env with your credentials
psql -U postgres -d socialapp -f config/schema.sql
node server.js
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

### Environment Variables (backend/.env)
PORT=5000
DB_USER=postgres
DB_HOST=localhost
DB_NAME=socialapp
DB_PASSWORD=your_password
DB_PORT=5432
JWT_SECRET=your_jwt_secret
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

### Running the App
1. Start backend first: `node server.js` (runs on port 5000)
2. Start frontend: `npm run dev` (runs on port 5173)
3. Open browser at: `http://localhost:5173`

---

## Author
Built as a full-stack assessment project demonstrating:
- REST API design
- Relational database modeling
- JWT authentication
- React component architecture
- Cloud image storage
- Nested comment & reply system
- Social follow/profile system
- Security and performance best practices
Save it!

Now let's push everything to GitHub. Are you ready for that?

---

## API Endpoints

### Auth
| Method | Endpoint | Description | Auth |
|---|---|---|---|
| POST | `/api/auth/register` | Register new user | No |
| POST | `/api/auth/login` | Login user | No |
| GET | `/api/auth/me` | Get current user | Yes |

### Posts
| Method | Endpoint | Description | Auth |
|---|---|---|---|
| GET | `/api/posts` | Get all accessible posts | Yes |
| POST | `/api/posts` | Create a post | Yes |
| GET | `/api/posts/:id` | Get single post | Yes |
| DELETE | `/api/posts/:id` | Delete own post | Yes |
| POST | `/api/posts/:id/like` | Toggle like on post | Yes |
| GET | `/api/posts/:id/likes` | Get post likers | Yes |

### Comments & Replies
| Method | Endpoint | Description | Auth |
|---|---|---|---|
| GET | `/api/comments/post/:postId` | Get comments for a post | Yes |
| POST | `/api/comments/post/:postId` | Add comment | Yes |
| DELETE | `/api/comments/:id` | Delete own comment | Yes |
| POST | `/api/comments/:id/like` | Toggle like on comment | Yes |
| GET | `/api/comments/:id/likes` | Get comment likers | Yes |
| POST | `/api/comments/reply/:commentId` | Add reply | Yes |
| DELETE | `/api/comments/reply/:id` | Delete own reply | Yes |
| POST | `/api/comments/reply/:id/like` | Toggle like on reply | Yes |
| GET | `/api/comments/reply/:id/likes` | Get reply likers | Yes |

### Profile & Follow
| Method | Endpoint | Description | Auth |
|---|---|---|---|
| GET | `/api/profile/:userId` | Get user profile | Yes |
| GET | `/api/profile/:userId/posts` | Get user's posts | Yes |
| POST | `/api/profile/:userId/follow` | Follow / Unfollow user | Yes |
| GET | `/api/profile/:userId/followers` | Get followers list | Yes |
| GET | `/api/profile/:userId/following` | Get following list | Yes |

---

## How to Run Locally

### Prerequisites
- Node.js v18+
- PostgreSQL 18+
- Cloudinary account (free)

### Backend Setup
```bash
cd backend
npm install
# Fill in .env with your credentials
psql -U postgres -d socialapp -f config/schema.sql
node server.js
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

### Environment Variables (backend/.env)

PORT=5000
DB_USER=postgres
DB_HOST=localhost
DB_NAME=socialapp
DB_PASSWORD=your_password
DB_PORT=5432
JWT_SECRET=your_jwt_secret
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

### Running the App
1. Start backend first: `node server.js` (runs on port 5000)
2. Start frontend: `npm run dev` (runs on port 5173)
3. Open browser at: `http://localhost:5173`

---

## Author
Built as a full-stack assessment project demonstrating:
- REST API design
- Relational database modeling
- JWT authentication
- React component architecture
- Cloud image storage
- Nested comment & reply system
- Social follow/profile system
- Security and performance best practices