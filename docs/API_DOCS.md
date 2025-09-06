# API Documentation

## Base URL
```
http://localhost:5000/api
```

## Authentication
All endpoints (except authentication endpoints) require a valid session. Include the session cookie in your requests.

## Response Format
All API responses follow this format:
```json
{
  "success": true,
  "data": { ... },
  "message": "Optional message"
}
```

Error responses:
```json
{
  "error": "Error message",
  "status": 400
}
```

## Endpoints

### Authentication

#### POST /auth/register
Register a new user account.

**Request Body:**
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "password": "securepassword"
}
```

**Response:**
```json
{
  "user": {
    "id": "uuid",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com",
    "profilePicture": null,
    "createdAt": "2024-01-01T00:00:00Z"
  }
}
```

**Validation Rules:**
- `firstName`: Required, 1-50 characters
- `lastName`: Required, 1-50 characters
- `email`: Required, valid email format, unique
- `password`: Required, minimum 8 characters

#### POST /auth/login
Authenticate user and create session.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "securepassword"
}
```

**Response:**
```json
{
  "user": {
    "id": "uuid",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com",
    "profilePicture": null
  }
}
```

#### POST /auth/logout
Logout user and destroy session.

**Response:**
```json
{
  "message": "Successfully logged out"
}
```

### Users

#### GET /user
Redirect to current user's profile.

**Response:** 303 Redirect to `/user/:userId`

#### GET /user/:userId
Get user profile information.

**Response:**
```json
{
  "user": {
    "id": "uuid",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com",
    "profilePicture": "url",
    "bio": "User bio",
    "workStatus": "Software Developer",
    "funFact": "Loves coffee",
    "createdAt": "2024-01-01T00:00:00Z"
  }
}
```

#### PATCH /user/:userId
Update user profile (only own profile).

**Request Body:**
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "bio": "Updated bio",
  "workStatus": "Senior Developer",
  "funFact": "Updated fun fact"
}
```

**Response:**
```json
{
  "user": {
    "id": "uuid",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com",
    "bio": "Updated bio",
    "workStatus": "Senior Developer",
    "funFact": "Updated fun fact"
  }
}
```

### Groups

#### GET /groups
Get list of accessible groups.

**Query Parameters:**
- `search` (optional): Search groups by name
- `limit` (optional): Number of results (default: 20)
- `offset` (optional): Pagination offset (default: 0)

**Response:**
```json
{
  "groups": [
    {
      "id": "uuid",
      "name": "Fullstack Developers",
      "description": "Group for fullstack developers",
      "isPrivate": false,
      "memberCount": 15,
      "creator": {
        "id": "uuid",
        "firstName": "John",
        "lastName": "Doe"
      },
      "isMember": true,
      "createdAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

#### POST /groups
Create a new group.

**Request Body:**
```json
{
  "name": "Fullstack Developers",
  "description": "Group for fullstack developers",
  "isPrivate": false
}
```

**Response:**
```json
{
  "group": {
    "id": "uuid",
    "name": "Fullstack Developers",
    "description": "Group for fullstack developers",
    "isPrivate": false,
    "creatorId": "uuid",
    "createdAt": "2024-01-01T00:00:00Z"
  }
}
```

#### GET /groups/:groupId
Get group details.

**Response:**
```json
{
  "group": {
    "id": "uuid",
    "name": "Fullstack Developers",
    "description": "Group for fullstack developers",
    "isPrivate": false,
    "creatorId": "uuid",
    "creator": {
      "id": "uuid",
      "firstName": "John",
      "lastName": "Doe",
      "profilePicture": "url"
    },
    "createdAt": "2024-01-01T00:00:00Z"
  }
}
```

#### GET /groups/:groupId/members
Get group members.

**Response:**
```json
{
  "members": [
    {
      "id": "uuid",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john@example.com",
      "profilePicture": "url"
    }
  ]
}
```

#### POST /groups/:groupId/join
Join a group.

**Response:**
```json
{
  "message": "Successfully joined group"
}
```

#### DELETE /groups/:groupId/leave
Leave a group.

**Response:**
```json
{
  "message": "Successfully left group"
}
```

### Topics

#### GET /topics
Get list of topics.

**Query Parameters:**
- `search` (optional): Search topics by name
- `limit` (optional): Number of results (default: 20)
- `offset` (optional): Pagination offset (default: 0)

**Response:**
```json
{
  "topics": [
    {
      "id": "uuid",
      "name": "JavaScript",
      "description": "JavaScript programming discussions",
      "subscriberCount": 25,
      "creator": {
        "id": "uuid",
        "firstName": "John",
        "lastName": "Doe"
      },
      "isSubscribed": true,
      "createdAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

#### POST /topics
Create a new topic.

**Request Body:**
```json
{
  "name": "JavaScript",
  "description": "JavaScript programming discussions"
}
```

**Response:**
```json
{
  "topic": {
    "id": "uuid",
    "name": "JavaScript",
    "description": "JavaScript programming discussions",
    "creatorId": "uuid",
    "createdAt": "2024-01-01T00:00:00Z"
  }
}
```

#### GET /topics/:topicId
Get topic details.

**Response:**
```json
{
  "topic": {
    "id": "uuid",
    "name": "JavaScript",
    "description": "JavaScript programming discussions",
    "creatorId": "uuid",
    "creator": {
      "id": "uuid",
      "firstName": "John",
      "lastName": "Doe",
      "profilePicture": "url"
    },
    "createdAt": "2024-01-01T00:00:00Z"
  }
}
```

#### GET /topics/:topicId/subscribers
Get topic subscribers.

**Response:**
```json
{
  "subscribers": [
    {
      "id": "uuid",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john@example.com",
      "profilePicture": "url"
    }
  ]
}
```

#### POST /topics/:topicId/join
Subscribe to a topic.

**Response:**
```json
{
  "message": "Successfully subscribed to topic"
}
```

#### DELETE /topics/:topicId/leave
Unsubscribe from a topic.

**Response:**
```json
{
  "message": "Successfully unsubscribed from topic"
}
```

### Posts

#### GET /posts
Get posts from subscribed groups and topics.

**Query Parameters:**
- `search` (optional): Search posts by title or content
- `limit` (optional): Number of results (default: 20)
- `offset` (optional): Pagination offset (default: 0)

**Response:**
```json
{
  "posts": [
    {
      "id": "uuid",
      "title": "Post Title",
      "body": "Post content with **markdown** support",
      "author": {
        "id": "uuid",
        "firstName": "John",
        "lastName": "Doe",
        "profilePicture": "url"
      },
      "targetType": "group",
      "targetId": "uuid",
      "createdAt": "2024-01-01T00:00:00Z",
      "updatedAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

#### GET /posts/user
Get direct messages to current user.

**Query Parameters:**
- `search` (optional): Search posts by title or content
- `limit` (optional): Number of results (default: 20)
- `offset` (optional): Pagination offset (default: 0)

#### GET /posts/user/:userId
Get direct messages from specific user.

**Query Parameters:**
- `search` (optional): Search posts by title or content
- `limit` (optional): Number of results (default: 20)
- `offset` (optional): Pagination offset (default: 0)

#### GET /posts/group/:groupId
Get posts for specific group.

**Query Parameters:**
- `search` (optional): Search posts by title or content
- `limit` (optional): Number of results (default: 20)
- `offset` (optional): Pagination offset (default: 0)

#### GET /posts/topic/:topicId
Get posts for specific topic.

**Query Parameters:**
- `search` (optional): Search posts by title or content
- `limit` (optional): Number of results (default: 20)
- `offset` (optional): Pagination offset (default: 0)

#### GET /posts/event/:eventId
Get posts for specific event.

**Query Parameters:**
- `search` (optional): Search posts by title or content
- `limit` (optional): Number of results (default: 20)
- `offset` (optional): Pagination offset (default: 0)

#### POST /posts
Create a new post.

**Request Body:**
```json
{
  "title": "Post Title",
  "body": "Post content with **markdown** support",
  "targetType": "group",
  "targetId": "uuid",
  "parentPostId": "uuid" // Optional, for replies
}
```

**Response:**
```json
{
  "post": {
    "id": "uuid",
    "title": "Post Title",
    "body": "Post content with **markdown** support",
    "author": {
      "id": "uuid",
      "firstName": "John",
      "lastName": "Doe",
      "profilePicture": "url"
    },
    "targetType": "group",
    "targetId": "uuid",
    "parentPostId": null,
    "createdAt": "2024-01-01T00:00:00Z",
    "updatedAt": "2024-01-01T00:00:00Z"
  }
}
```

#### GET /posts/:postId
Get specific post details.

**Response:**
```json
{
  "post": {
    "id": "uuid",
    "title": "Post Title",
    "body": "Post content with **markdown** support",
    "author": {
      "id": "uuid",
      "firstName": "John",
      "lastName": "Doe",
      "profilePicture": "url"
    },
    "targetType": "group",
    "targetId": "uuid",
    "parentPostId": null,
    "createdAt": "2024-01-01T00:00:00Z",
    "updatedAt": "2024-01-01T00:00:00Z"
  }
}
```

#### GET /posts/:postId/replies
Get replies to a specific post.

**Query Parameters:**
- `limit` (optional): Number of results (default: 20)
- `offset` (optional): Pagination offset (default: 0)

**Response:**
```json
{
  "replies": [
    {
      "id": "uuid",
      "title": "Reply Title",
      "body": "Reply content",
      "author": {
        "id": "uuid",
        "firstName": "John",
        "lastName": "Doe",
        "profilePicture": "url"
      },
      "targetType": "group",
      "targetId": "uuid",
      "parentPostId": "uuid",
      "createdAt": "2024-01-01T00:00:00Z",
      "updatedAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

#### PUT /posts/:postId
Update a post (only author).

**Request Body:**
```json
{
  "title": "Updated Title",
  "body": "Updated content"
}
```

**Response:**
```json
{
  "post": {
    "id": "uuid",
    "title": "Updated Title",
    "body": "Updated content",
    "updatedAt": "2024-01-01T00:00:00Z"
  }
}
```

### Events

#### GET /events
Get events from subscribed groups and topics.

**Query Parameters:**
- `search` (optional): Search events by title or description
- `limit` (optional): Number of results (default: 20)
- `offset` (optional): Pagination offset (default: 0)

**Response:**
```json
{
  "events": [
    {
      "id": "uuid",
      "title": "Team Meetup",
      "description": "Monthly team meetup",
      "eventDate": "2024-01-15T18:00:00Z",
      "location": "Conference Room A",
      "maxParticipants": 20,
      "creator": {
        "id": "uuid",
        "firstName": "John",
        "lastName": "Doe",
        "profilePicture": "url"
      },
      "createdAt": "2024-01-01T00:00:00Z",
      "updatedAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

#### POST /events
Create a new event.

**Request Body:**
```json
{
  "title": "Team Meetup",
  "description": "Monthly team meetup",
  "eventDate": "2024-01-15T18:00:00Z",
  "location": "Conference Room A",
  "maxParticipants": 20
}
```

**Response:**
```json
{
  "event": {
    "id": "uuid",
    "title": "Team Meetup",
    "description": "Monthly team meetup",
    "eventDate": "2024-01-15T18:00:00Z",
    "location": "Conference Room A",
    "maxParticipants": 20,
    "creatorId": "uuid",
    "createdAt": "2024-01-01T00:00:00Z",
    "updatedAt": "2024-01-01T00:00:00Z"
  }
}
```

#### GET /events/:eventId
Get event details.

**Response:**
```json
{
  "event": {
    "id": "uuid",
    "title": "Team Meetup",
    "description": "Monthly team meetup",
    "eventDate": "2024-01-15T18:00:00Z",
    "location": "Conference Room A",
    "maxParticipants": 20,
    "creator": {
      "id": "uuid",
      "firstName": "John",
      "lastName": "Doe",
      "profilePicture": "url"
    },
    "createdAt": "2024-01-01T00:00:00Z",
    "updatedAt": "2024-01-01T00:00:00Z"
  }
}
```

#### GET /events/:eventId/rsvps
Get event RSVPs.

**Response:**
```json
{
  "rsvps": [
    {
      "id": "uuid",
      "eventId": "uuid",
      "user": {
        "id": "uuid",
        "firstName": "John",
        "lastName": "Doe",
        "profilePicture": "url"
      },
      "status": "attending",
      "rsvpAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

#### POST /events/:eventId/rsvp
RSVP to an event.

**Request Body:**
```json
{
  "status": "attending" // or "declined"
}
```

**Response:**
```json
{
  "rsvp": {
    "id": "uuid",
    "eventId": "uuid",
    "userId": "uuid",
    "status": "attending",
    "rsvpAt": "2024-01-01T00:00:00Z"
  }
}
```

## Error Codes

### HTTP Status Codes
- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `500` - Internal Server Error

### Common Error Messages
- `"Database error"` - Database operation failed
- `"Access denied"` - User doesn't have permission
- `"Group membership required"` - User must be member of group
- `"Topic subscription required"` - User must be subscribed to topic
- `"Event access required"` - User must have access to event
- `"Post not found"` - Post doesn't exist
- `"Group not found"` - Group doesn't exist
- `"Topic not found"` - Topic doesn't exist
- `"Event not found"` - Event doesn't exist
- `"User not found"` - User doesn't exist

## Rate Limiting
- Authentication endpoints: 5 requests per minute
- Other endpoints: 100 requests per minute

## CORS
The API supports CORS for the following origins:
- `http://localhost:3000` (development)
- `https://yourdomain.com` (production)

## Security Headers
The API includes the following security headers:
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Strict-Transport-Security: max-age=31536000; includeSubDomains`
