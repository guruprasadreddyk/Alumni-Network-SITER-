const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { body, validationResult } = require('express-validator');
const { db } = require('../database/setup');
const { requireAuth, getCurrentUser, requireOwnership } = require('../middleware/auth');
const marked = require('marked');
const sanitizeHtml = require('sanitize-html');

const router = express.Router();

// Validation rules
const createPostValidation = [
  body('title').trim().isLength({ min: 1, max: 200 }),
  body('body').trim().isLength({ min: 1, max: 10000 }),
  body('targetType').isIn(['user', 'group', 'topic', 'event']),
  body('targetId').notEmpty(),
  body('parentPostId').optional().isUUID()
];

const updatePostValidation = [
  body('title').optional().trim().isLength({ min: 1, max: 200 }),
  body('body').optional().trim().isLength({ min: 1, max: 10000 })
];

// GET /post - Get posts for subscribed groups and topics
router.get('/', requireAuth, (req, res) => {
  const { search, limit = 20, offset = 0 } = req.query;
  const userId = req.session.userId;

  let query = `
    SELECT DISTINCT p.*, u.first_name, u.last_name, u.profile_picture
    FROM posts p
    JOIN users u ON p.author_id = u.id
    WHERE p.parent_post_id IS NULL AND (
      (p.target_type = 'group' AND EXISTS (
        SELECT 1 FROM group_members gm WHERE gm.group_id = p.target_id AND gm.user_id = ?
      )) OR
      (p.target_type = 'topic' AND EXISTS (
        SELECT 1 FROM topic_subscriptions ts WHERE ts.topic_id = p.target_id AND ts.user_id = ?
      )) OR
      (p.target_type = 'user' AND p.target_id = ?) OR
      (p.target_type = 'event' AND EXISTS (
        SELECT 1 FROM event_invitations ei 
        JOIN group_members gm ON ei.target_type = 'group' AND ei.target_id = gm.group_id AND gm.user_id = ?
        WHERE ei.event_id = p.target_id
        UNION
        SELECT 1 FROM event_invitations ei 
        JOIN topic_subscriptions ts ON ei.target_type = 'topic' AND ei.target_id = ts.topic_id AND ts.user_id = ?
        WHERE ei.event_id = p.target_id
        UNION
        SELECT 1 FROM event_invitations ei 
        WHERE ei.target_type = 'user' AND ei.target_id = ? AND ei.event_id = p.target_id
      ))
    )
  `;
  const params = [userId, userId, userId, userId, userId, userId];

  if (search) {
    query += ` AND (p.title LIKE ? OR p.body LIKE ?)`;
    params.push(`%${search}%`, `%${search}%`);
  }

  query += ` ORDER BY p.updated_at DESC LIMIT ? OFFSET ?`;
  params.push(parseInt(limit), parseInt(offset));

  db.all(query, params, (err, posts) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    res.json({
      posts: posts.map(post => ({
        id: post.id,
        title: post.title,
        body: post.body,
        author: {
          id: post.author_id,
          firstName: post.first_name,
          lastName: post.last_name,
          profilePicture: post.profile_picture
        },
        targetType: post.target_type,
        targetId: post.target_id,
        createdAt: post.created_at,
        updatedAt: post.updated_at
      }))
    });
  });
});

// GET /post/user - Get direct messages to current user
router.get('/user', requireAuth, (req, res) => {
  const { search, limit = 20, offset = 0 } = req.query;
  const userId = req.session.userId;

  let query = `
    SELECT p.*, u.first_name, u.last_name, u.profile_picture
    FROM posts p
    JOIN users u ON p.author_id = u.id
    WHERE p.target_type = 'user' AND p.target_id = ? AND p.parent_post_id IS NULL
  `;
  const params = [userId];

  if (search) {
    query += ` AND (p.title LIKE ? OR p.body LIKE ?)`;
    params.push(`%${search}%`, `%${search}%`);
  }

  query += ` ORDER BY p.updated_at DESC LIMIT ? OFFSET ?`;
  params.push(parseInt(limit), parseInt(offset));

  db.all(query, params, (err, posts) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    res.json({
      posts: posts.map(post => ({
        id: post.id,
        title: post.title,
        body: post.body,
        author: {
          id: post.author_id,
          firstName: post.first_name,
          lastName: post.last_name,
          profilePicture: post.profile_picture
        },
        targetType: post.target_type,
        targetId: post.target_id,
        createdAt: post.created_at,
        updatedAt: post.updated_at
      }))
    });
  });
});

// GET /post/user/:user_id - Get conversation with specific user
router.get('/user/:targetUserId', requireAuth, (req, res) => {
  const { targetUserId } = req.params;
  const { search, limit = 20, offset = 0 } = req.query;
  const userId = req.session.userId;

  let query = `
    SELECT p.*, u.first_name, u.last_name, u.profile_picture
    FROM posts p
    JOIN users u ON p.author_id = u.id
    WHERE p.target_type = 'user' AND (
      (p.target_id = ? AND p.author_id = ?) OR
      (p.target_id = ? AND p.author_id = ?)
    )
    ORDER BY p.created_at ASC
    LIMIT ? OFFSET ?
  `;
  const params = [targetUserId, userId, userId, targetUserId, parseInt(limit), parseInt(offset)];

  db.all(query, params, (err, posts) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    res.json({
      posts: posts.map(post => ({
        id: post.id,
        title: post.title,
        body: post.body,
        author: {
          id: post.author_id,
          firstName: post.first_name,
          lastName: post.last_name,
          profilePicture: post.profile_picture
        },
        targetType: post.target_type,
        targetId: post.target_id,
        createdAt: post.created_at,
        updatedAt: post.updated_at
      }))
    });
  });
});

// GET /post/group/:group_id - Get posts for specific group
router.get('/group/:groupId', requireAuth, (req, res) => {
  const { groupId } = req.params;
  const { search, limit = 20, offset = 0 } = req.query;
  const userId = req.session.userId;

  // Check if user is member of the group
  db.get(
    'SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ? UNION SELECT 1 FROM groups WHERE id = ? AND is_private = 0',
    [groupId, userId, groupId],
    (err, access) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!access) {
        return res.status(403).json({ error: 'Access denied' });
      }

      let query = `
        SELECT p.*, u.first_name, u.last_name, u.profile_picture
        FROM posts p
        JOIN users u ON p.author_id = u.id
        WHERE p.target_type = 'group' AND p.target_id = ? AND p.parent_post_id IS NULL
      `;
      const params = [groupId];

      if (search) {
        query += ` AND (p.title LIKE ? OR p.body LIKE ?)`;
        params.push(`%${search}%`, `%${search}%`);
      }

      query += ` ORDER BY p.updated_at DESC LIMIT ? OFFSET ?`;
      params.push(parseInt(limit), parseInt(offset));

      db.all(query, params, (err, posts) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }

        res.json({
          posts: posts.map(post => ({
            id: post.id,
            title: post.title,
            body: post.body,
            author: {
              id: post.author_id,
              firstName: post.first_name,
              lastName: post.last_name,
              profilePicture: post.profile_picture
            },
            targetType: post.target_type,
            targetId: post.target_id,
            createdAt: post.created_at,
            updatedAt: post.updated_at
          }))
        });
      });
    }
  );
});

// GET /post/topic/:topic_id - Get posts for specific topic
router.get('/topic/:topicId', requireAuth, (req, res) => {
  const { topicId } = req.params;
  const { search, limit = 20, offset = 0 } = req.query;
  const userId = req.session.userId;

  // Check if user is subscribed to the topic
  db.get(
    'SELECT 1 FROM topic_subscriptions WHERE topic_id = ? AND user_id = ?',
    [topicId, userId],
    (err, subscription) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!subscription) {
        return res.status(403).json({ error: 'Topic subscription required' });
      }

      let query = `
        SELECT p.*, u.first_name, u.last_name, u.profile_picture
        FROM posts p
        JOIN users u ON p.author_id = u.id
        WHERE p.target_type = 'topic' AND p.target_id = ? AND p.parent_post_id IS NULL
      `;
      const params = [topicId];

      if (search) {
        query += ` AND (p.title LIKE ? OR p.body LIKE ?)`;
        params.push(`%${search}%`, `%${search}%`);
      }

      query += ` ORDER BY p.updated_at DESC LIMIT ? OFFSET ?`;
      params.push(parseInt(limit), parseInt(offset));

      db.all(query, params, (err, posts) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }

        res.json({
          posts: posts.map(post => ({
            id: post.id,
            title: post.title,
            body: post.body,
            author: {
              id: post.author_id,
              firstName: post.first_name,
              lastName: post.last_name,
              profilePicture: post.profile_picture
            },
            targetType: post.target_type,
            targetId: post.target_id,
            createdAt: post.created_at,
            updatedAt: post.updated_at
          }))
        });
      });
    }
  );
});

// GET /post/event/:event_id - Get posts for specific event
router.get('/event/:eventId', requireAuth, (req, res) => {
  const { eventId } = req.params;
  const { search, limit = 20, offset = 0 } = req.query;
  const userId = req.session.userId;

  // Check if user has access to the event
  db.get(
    `SELECT 1 FROM event_invitations ei 
     JOIN group_members gm ON ei.target_type = 'group' AND ei.target_id = gm.group_id AND gm.user_id = ?
     WHERE ei.event_id = ?
     UNION
     SELECT 1 FROM event_invitations ei 
     JOIN topic_subscriptions ts ON ei.target_type = 'topic' AND ei.target_id = ts.topic_id AND ts.user_id = ?
     WHERE ei.event_id = ?
     UNION
     SELECT 1 FROM event_invitations ei 
     WHERE ei.target_type = 'user' AND ei.target_id = ? AND ei.event_id = ?`,
    [userId, eventId, userId, eventId, userId, eventId],
    (err, access) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!access) {
        return res.status(403).json({ error: 'Access denied' });
      }

      let query = `
        SELECT p.*, u.first_name, u.last_name, u.profile_picture
        FROM posts p
        JOIN users u ON p.author_id = u.id
        WHERE p.target_type = 'event' AND p.target_id = ? AND p.parent_post_id IS NULL
      `;
      const params = [eventId];

      if (search) {
        query += ` AND (p.title LIKE ? OR p.body LIKE ?)`;
        params.push(`%${search}%`, `%${search}%`);
      }

      query += ` ORDER BY p.updated_at DESC LIMIT ? OFFSET ?`;
      params.push(parseInt(limit), parseInt(offset));

      db.all(query, params, (err, posts) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }

        res.json({
          posts: posts.map(post => ({
            id: post.id,
            title: post.title,
            body: post.body,
            author: {
              id: post.author_id,
              firstName: post.first_name,
              lastName: post.last_name,
              profilePicture: post.profile_picture
            },
            targetType: post.target_type,
            targetId: post.target_id,
            createdAt: post.created_at,
            updatedAt: post.updated_at
          }))
        });
      });
    }
  );
});

// POST /post - Create new post
router.post('/', requireAuth, createPostValidation, (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { title, body, targetType, targetId, parentPostId } = req.body;
  const userId = req.session.userId;
  const postId = uuidv4();

  // Sanitize the body content
  const sanitizedBody = sanitizeHtml(marked.parse(body));

  // Validate target access
  validateTargetAccess(targetType, targetId, userId)
    .then(() => {
      db.run(
        'INSERT INTO posts (id, title, body, author_id, parent_post_id, target_type, target_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [postId, title, sanitizedBody, userId, parentPostId || null, targetType, targetId],
        function(err) {
          if (err) {
            return res.status(500).json({ error: 'Failed to create post' });
          }

          res.status(201).json({
            message: 'Post created successfully',
            post: {
              id: postId,
              title,
              body: sanitizedBody,
              authorId: userId,
              parentPostId,
              targetType,
              targetId,
              createdAt: new Date().toISOString()
            }
          });
        }
      );
    })
    .catch(error => {
      res.status(403).json({ error: error.message });
    });
});

// PUT /post/:post_id - Update existing post
router.put('/:postId', requireAuth, updatePostValidation, requireOwnership('post'), (req, res) => {
  const { postId } = req.params;
  const { title, body } = req.body;

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  // Check if audience can be changed (it shouldn't be)
  db.get(
    'SELECT target_type, target_id FROM posts WHERE id = ?',
    [postId],
    (err, post) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!post) {
        return res.status(404).json({ error: 'Post not found' });
      }

      // Build update query
      const updates = [];
      const params = [];

      if (title !== undefined) {
        updates.push('title = ?');
        params.push(title);
      }
      if (body !== undefined) {
        updates.push('body = ?');
        params.push(sanitizeHtml(marked.parse(body)));
      }

      if (updates.length === 0) {
        return res.status(400).json({ error: 'No fields to update' });
      }

      updates.push('updated_at = CURRENT_TIMESTAMP');
      params.push(postId);

      const query = `UPDATE posts SET ${updates.join(', ')} WHERE id = ?`;

      db.run(query, params, function(err) {
        if (err) {
          return res.status(500).json({ error: 'Failed to update post' });
        }

        if (this.changes === 0) {
          return res.status(404).json({ error: 'Post not found' });
        }

        res.json({
          message: 'Post updated successfully',
          postId
        });
      });
    }
  );
});

// GET /post/:post_id/thread - Get post thread with replies
router.get('/:postId/thread', requireAuth, (req, res) => {
  const { postId } = req.params;

  // Get the main post and all replies
  const query = `
    WITH RECURSIVE post_tree AS (
      SELECT p.*, u.first_name, u.last_name, u.profile_picture, 0 as level
      FROM posts p
      JOIN users u ON p.author_id = u.id
      WHERE p.id = ?
      
      UNION ALL
      
      SELECT p.*, u.first_name, u.last_name, u.profile_picture, pt.level + 1
      FROM posts p
      JOIN users u ON p.author_id = u.id
      JOIN post_tree pt ON p.parent_post_id = pt.id
    )
    SELECT * FROM post_tree
    ORDER BY level, created_at ASC
  `;

  db.all(query, [postId], (err, posts) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (posts.length === 0) {
      return res.status(404).json({ error: 'Post not found' });
    }

    res.json({
      thread: posts.map(post => ({
        id: post.id,
        title: post.title,
        body: post.body,
        author: {
          id: post.author_id,
          firstName: post.first_name,
          lastName: post.last_name,
          profilePicture: post.profile_picture
        },
        targetType: post.target_type,
        targetId: post.target_id,
        parentPostId: post.parent_post_id,
        level: post.level,
        createdAt: post.created_at,
        updatedAt: post.updated_at
      }))
    });
  });
});

// GET /post/:postId - Get a specific post
router.get('/:postId', requireAuth, (req, res) => {
  const { postId } = req.params;
  const userId = req.session.userId;

  const query = `
    SELECT p.*, u.first_name, u.last_name, u.profile_picture
    FROM posts p
    JOIN users u ON p.author_id = u.id
    WHERE p.id = ?
  `;

  db.get(query, [postId], (err, post) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    res.json({
      post: {
        id: post.id,
        title: post.title,
        body: post.body,
        author: {
          id: post.author_id,
          firstName: post.first_name,
          lastName: post.last_name,
          profilePicture: post.profile_picture
        },
        targetType: post.target_type,
        targetId: post.target_id,
        parentPostId: post.parent_post_id,
        createdAt: post.created_at,
        updatedAt: post.updated_at
      }
    });
  });
});

// GET /post/:postId/replies - Get replies to a specific post
router.get('/:postId/replies', requireAuth, (req, res) => {
  const { postId } = req.params;
  const { limit = 20, offset = 0 } = req.query;

  const query = `
    SELECT p.*, u.first_name, u.last_name, u.profile_picture
    FROM posts p
    JOIN users u ON p.author_id = u.id
    WHERE p.parent_post_id = ?
    ORDER BY p.created_at ASC
    LIMIT ? OFFSET ?
  `;

  db.all(query, [postId, parseInt(limit), parseInt(offset)], (err, replies) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    res.json({
      replies: replies.map(reply => ({
        id: reply.id,
        title: reply.title,
        body: reply.body,
        author: {
          id: reply.author_id,
          firstName: reply.first_name,
          lastName: reply.last_name,
          profilePicture: reply.profile_picture
        },
        targetType: reply.target_type,
        targetId: reply.target_id,
        parentPostId: reply.parent_post_id,
        createdAt: reply.created_at,
        updatedAt: reply.updated_at
      }))
    });
  });
});

// GET /post/event/:event_id - Get posts for specific event
router.get('/event/:eventId', requireAuth, (req, res) => {
  const { eventId } = req.params;
  const { search, limit = 20, offset = 0 } = req.query;
  const userId = req.session.userId;

  // Check if user has access to the event
  db.get(
    `SELECT 1 FROM event_invitations ei 
     JOIN group_members gm ON ei.target_type = 'group' AND ei.target_id = gm.group_id AND gm.user_id = ?
     WHERE ei.event_id = ?
     UNION
     SELECT 1 FROM event_invitations ei 
     JOIN topic_subscriptions ts ON ei.target_type = 'topic' AND ei.target_id = ts.topic_id AND ts.user_id = ?
     WHERE ei.event_id = ?
     UNION
     SELECT 1 FROM event_invitations ei 
     WHERE ei.target_type = 'user' AND ei.target_id = ? AND ei.event_id = ?`,
    [userId, eventId, userId, eventId, userId, eventId],
    (err, access) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!access) {
        return res.status(403).json({ error: 'Event access required' });
      }

      let query = `
        SELECT p.*, u.first_name, u.last_name, u.profile_picture
        FROM posts p
        JOIN users u ON p.author_id = u.id
        WHERE p.target_type = 'event' AND p.target_id = ? AND p.parent_post_id IS NULL
      `;
      const params = [eventId];

      if (search) {
        query += ` AND (p.title LIKE ? OR p.body LIKE ?)`;
        params.push(`%${search}%`, `%${search}%`);
      }

      query += ` ORDER BY p.updated_at DESC LIMIT ? OFFSET ?`;
      params.push(parseInt(limit), parseInt(offset));

      db.all(query, params, (err, posts) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }

        res.json({
          posts: posts.map(post => ({
            id: post.id,
            title: post.title,
            body: post.body,
            author: {
              id: post.author_id,
              firstName: post.first_name,
              lastName: post.last_name,
              profilePicture: post.profile_picture
            },
            targetType: post.target_type,
            targetId: post.target_id,
            createdAt: post.created_at,
            updatedAt: post.updated_at
          }))
        });
      });
    }
  );
});

// Helper function to validate target access
function validateTargetAccess(targetType, targetId, userId) {
  return new Promise((resolve, reject) => {
    switch (targetType) {
      case 'user':
        // Users can always post to other users
        resolve();
        break;
      case 'group':
        // Check if user is member of the group
        db.get(
          'SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ? UNION SELECT 1 FROM groups WHERE id = ? AND is_private = 0',
          [targetId, userId, targetId],
          (err, access) => {
            if (err) reject(new Error('Database error'));
            else if (!access) reject(new Error('Group membership required'));
            else resolve();
          }
        );
        break;
      case 'topic':
        // Check if user is subscribed to the topic
        db.get(
          'SELECT 1 FROM topic_subscriptions WHERE topic_id = ? AND user_id = ?',
          [targetId, userId],
          (err, subscription) => {
            if (err) reject(new Error('Database error'));
            else if (!subscription) reject(new Error('Topic subscription required'));
            else resolve();
          }
        );
        break;
      case 'event':
        // Check if user has access to the event
        db.get(
          `SELECT 1 FROM event_invitations ei 
           JOIN group_members gm ON ei.target_type = 'group' AND ei.target_id = gm.group_id AND gm.user_id = ?
           WHERE ei.event_id = ?
           UNION
           SELECT 1 FROM event_invitations ei 
           JOIN topic_subscriptions ts ON ei.target_type = 'topic' AND ei.target_id = ts.topic_id AND ts.user_id = ?
           WHERE ei.event_id = ?
           UNION
           SELECT 1 FROM event_invitations ei 
           WHERE ei.target_type = 'user' AND ei.target_id = ? AND ei.event_id = ?`,
          [userId, targetId, userId, targetId, userId, targetId],
          (err, access) => {
            if (err) reject(new Error('Database error'));
            else if (!access) reject(new Error('Event access required'));
            else resolve();
          }
        );
        break;
      default:
        reject(new Error('Invalid target type'));
    }
  });
}

module.exports = router;
