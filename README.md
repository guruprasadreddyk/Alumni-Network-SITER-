# SITER Academy Alumni Network Portal

A comprehensive platform for SITER Academy alumni to connect, share updates, organize events, and maintain professional relationships.

## 🚀 Features

### Core Functionality
- **User Authentication & Profiles** - Secure login with profile management
- **Timeline Feed** - Real-time posts from groups and topics you're subscribed to
- **Groups & Topics** - Create and join interest-based communities
- **Event Management** - Create, manage, and RSVP to events
- **Post System** - Create posts with markdown support and threaded discussions
- **Search & Discovery** - Find posts, users, groups, and topics
- **Calendar Integration** - View and manage your events

### Advanced Features
- **Markdown Support** - Rich text formatting for posts and descriptions
- **Real-time Updates** - Live notifications and updates
- **Privacy Controls** - Private groups and selective content sharing
- **Mobile Responsive** - Works seamlessly on all devices
- **Modern UI/UX** - Clean, intuitive interface built with Tailwind CSS

## 🛠️ Technology Stack

### Frontend
- **React 18** - Modern React with hooks and functional components
- **React Router** - Client-side routing
- **Tailwind CSS** - Utility-first CSS framework
- **Lucide React** - Beautiful icons
- **React Hot Toast** - Toast notifications
- **React Markdown** - Markdown rendering
- **Axios** - HTTP client

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web framework
- **SQLite3** - Lightweight database
- **bcryptjs** - Password hashing
- **jsonwebtoken** - JWT authentication
- **express-session** - Session management
- **multer** - File upload handling
- **express-validator** - Input validation
- **helmet** - Security middleware
- **cors** - Cross-origin resource sharing

### Development Tools
- **Nodemon** - Auto-restart server during development
- **Concurrently** - Run multiple commands simultaneously

## 📋 Prerequisites

- Node.js (v18.0.0 or higher)
- npm or yarn package manager

## 🚀 Installation & Setup

### 1. Clone the Repository
```bash
git clone <repository-url>
cd alumni-network-portal
```

### 2. Install Dependencies
```bash
# Install server dependencies
npm install

# Install client dependencies
cd client
npm install
cd ..
```

### 3. Environment Configuration
```bash
# Copy the example environment file
cp env.example .env
```

The `.env` file contains:
```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Session Configuration
SESSION_SECRET=your-super-secret-session-key-change-in-production

# Client Configuration
CLIENT_URL=http://localhost:3000
```

### 4. Database Setup
```bash
# Create database tables
npm run db:setup

# Seed the database with sample data
npm run db:seed
```

### 5. Start the Application

**Option A: Run both server and client simultaneously (Recommended)**
```bash
npm run dev
```

**Option B: Run them separately**
```bash
# Terminal 1 - Start the server
npm run server:dev

# Terminal 2 - Start the client
npm run client:dev
```

### 6. Access the Application
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000

## 📚 API Documentation

### Authentication Endpoints

#### POST /api/auth/register
Register a new user account.
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "password": "securepassword"
}
```

#### POST /api/auth/login
Authenticate user and create session.
```json
{
  "email": "john@example.com",
  "password": "securepassword"
}
```

#### POST /api/auth/logout
Logout user and destroy session.

### User Endpoints

#### GET /api/user
Redirect to current user's profile.

#### GET /api/user/:userId
Get user profile information.

#### PATCH /api/user/:userId
Update user profile (only own profile).

### Group Endpoints

#### GET /api/groups
Get list of accessible groups.

#### POST /api/groups
Create a new group.
```json
{
  "name": "Fullstack Developers",
  "description": "Group for fullstack developers",
  "isPrivate": false
}
```

#### GET /api/groups/:groupId
Get group details.

#### POST /api/groups/:groupId/join
Join a group.

#### DELETE /api/groups/:groupId/leave
Leave a group.

### Topic Endpoints

#### GET /api/topics
Get list of topics.

#### POST /api/topics
Create a new topic.
```json
{
  "name": "JavaScript",
  "description": "JavaScript programming discussions"
}
```

#### GET /api/topics/:topicId
Get topic details.

#### POST /api/topics/:topicId/join
Subscribe to a topic.

#### DELETE /api/topics/:topicId/leave
Unsubscribe from a topic.

### Post Endpoints

#### GET /api/posts
Get posts from subscribed groups and topics.

#### POST /api/posts
Create a new post.
```json
{
  "title": "My Post Title",
  "body": "Post content with **markdown** support",
  "targetType": "group",
  "targetId": "group-uuid"
}
```

#### GET /api/posts/:postId
Get specific post details.

#### GET /api/posts/:postId/replies
Get replies to a post.

#### PUT /api/posts/:postId
Update a post (only author).

### Event Endpoints

#### GET /api/events
Get events from subscribed groups and topics.

#### POST /api/events
Create a new event.
```json
{
  "title": "Team Meetup",
  "description": "Monthly team meetup",
  "eventDate": "2024-01-15T18:00:00Z",
  "location": "Conference Room A",
  "maxParticipants": 20
}
```

#### GET /api/events/:eventId
Get event details.

#### POST /api/events/:eventId/rsvp
RSVP to an event.
```json
{
  "status": "attending"
}
```

## 🗄️ Database Schema

### Core Tables
- **users** - User accounts and profiles
- **groups** - Group information
- **group_members** - Group membership relationships
- **topics** - Topic information
- **topic_subscriptions** - Topic subscription relationships
- **posts** - Posts and replies
- **events** - Event information
- **event_rsvps** - Event RSVP records
- **event_invitations** - Event invitation relationships

## 🔧 Available Scripts

- `npm run dev` - Start both server and client in development mode
- `npm run server:dev` - Start server with nodemon
- `npm run client:dev` - Start React development server
- `npm run build` - Build client for production
- `npm start` - Start production server
- `npm run db:setup` - Initialize database tables
- `npm run db:seed` - Add sample data to database
- `npm run install:all` - Install all dependencies

## 🚀 Deployment

### Production Build
```bash
# Build the client
npm run build

# Start production server
npm start
```

### Environment Variables for Production
```env
NODE_ENV=production
PORT=5000
SESSION_SECRET=your-production-session-secret
CLIENT_URL=https://yourdomain.com
```

### Database Backup
The application uses SQLite for simplicity. For production, consider:
- Regular database backups
- Using a more robust database like PostgreSQL
- Implementing proper backup strategies

## 🔒 Security Features

- **Password Hashing** - bcryptjs for secure password storage
- **Session Management** - Secure session handling
- **Input Validation** - Comprehensive input sanitization
- **CORS Protection** - Cross-origin request protection
- **Helmet Security** - Security headers middleware
- **Rate Limiting** - Protection against brute force attacks
- **XSS Protection** - Input sanitization and output encoding

## 🧪 Testing

The application includes comprehensive error handling and validation. For production deployment, consider adding:

- Unit tests with Jest
- Integration tests
- End-to-end tests with Cypress
- API testing with Supertest

## 📱 Mobile Responsiveness

The application is fully responsive and works on:
- Desktop computers
- Tablets
- Mobile phones
- All modern browsers

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 👥 Team

**SITER Academy Fullstack Team**
- Developed as part of the Fullstack Development course
- Autumn 2025 intake

## 📞 Support

For support or questions:
- Check the documentation
- Review the API endpoints
- Contact the development team

---

**Note**: This is a capstone project demonstrating full-stack development capabilities. All features are fully functional and ready for deployment.
