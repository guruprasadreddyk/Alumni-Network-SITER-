const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { body, validationResult } = require('express-validator');
const { db } = require('../database/setup');
const { requireAuth, getCurrentUser, requireOwnership } = require('../middleware/auth');

const router = express.Router();

// Validation rules
const updateUserValidation = [
  body('firstName').optional().trim().isLength({ min: 1 }),
  body('lastName').optional().trim().isLength({ min: 1 }),
  body('workStatus').optional().trim(),
  body('bio').optional().trim(),
  body('funFact').optional().trim()
];

// GET /user - Redirect to current user's profile
router.get('/', requireAuth, (req, res) => {
  res.redirect(303, `/api/users/${req.session.userId}`);
});

// GET /user/:user_id - Get user profile
router.get('/:userId', async (req, res) => {
  const { userId } = req.params;

  db.get(
    'SELECT id, first_name, last_name, profile_picture, work_status, bio, fun_fact, created_at FROM users WHERE id = ?',
    [userId],
    (err, user) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json({
        user: {
          id: user.id,
          firstName: user.first_name,
          lastName: user.last_name,
          profilePicture: user.profile_picture,
          workStatus: user.work_status,
          bio: user.bio,
          funFact: user.fun_fact,
          createdAt: user.created_at
        }
      });
    }
  );
});

// PATCH /user/:user_id - Update user profile
router.patch('/:userId', requireAuth, updateUserValidation, requireOwnership('user'), (req, res) => {
  const { userId } = req.params;
  const { firstName, lastName, workStatus, bio, funFact } = req.body;

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  // Build update query dynamically
  const updates = [];
  const params = [];
  
  if (firstName !== undefined) {
    updates.push('first_name = ?');
    params.push(firstName);
  }
  if (lastName !== undefined) {
    updates.push('last_name = ?');
    params.push(lastName);
  }
  if (workStatus !== undefined) {
    updates.push('work_status = ?');
    params.push(workStatus);
  }
  if (bio !== undefined) {
    updates.push('bio = ?');
    params.push(bio);
  }
  if (funFact !== undefined) {
    updates.push('fun_fact = ?');
    params.push(funFact);
  }

  if (updates.length === 0) {
    return res.status(400).json({ error: 'No fields to update' });
  }

  updates.push('updated_at = CURRENT_TIMESTAMP');
  params.push(userId);

  const query = `UPDATE users SET ${updates.join(', ')} WHERE id = ?`;

  db.run(query, params, function(err) {
    if (err) {
      return res.status(500).json({ error: 'Failed to update user' });
    }

    if (this.changes === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get updated user
    db.get(
      'SELECT id, first_name, last_name, profile_picture, work_status, bio, fun_fact, created_at, updated_at FROM users WHERE id = ?',
      [userId],
      (err, updatedUser) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }

        res.json({
          message: 'User updated successfully',
          user: {
            id: updatedUser.id,
            firstName: updatedUser.first_name,
            lastName: updatedUser.last_name,
            profilePicture: updatedUser.profile_picture,
            workStatus: updatedUser.work_status,
            bio: updatedUser.bio,
            funFact: updatedUser.fun_fact,
            createdAt: updatedUser.created_at,
            updatedAt: updatedUser.updated_at
          }
        });
      }
    );
  });
});

// GET /user/:user_id/posts - Get posts by user
router.get('/:userId/posts', requireAuth, (req, res) => {
  const { userId } = req.params;
  const { search, limit = 20, offset = 0 } = req.query;

  let query = `
    SELECT p.*, u.first_name, u.last_name, u.profile_picture
    FROM posts p
    JOIN users u ON p.author_id = u.id
    WHERE p.author_id = ? AND p.parent_post_id IS NULL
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

// GET /user/:user_id/events - Get events created by user
router.get('/:userId/events', requireAuth, (req, res) => {
  const { userId } = req.params;
  const { limit = 20, offset = 0 } = req.query;

  const query = `
    SELECT e.*, u.first_name, u.last_name, u.profile_picture
    FROM events e
    JOIN users u ON e.created_by = u.id
    WHERE e.created_by = ?
    ORDER BY e.event_date ASC
    LIMIT ? OFFSET ?
  `;

  db.all(query, [userId, parseInt(limit), parseInt(offset)], (err, events) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    res.json({
      events: events.map(event => ({
        id: event.id,
        title: event.title,
        description: event.description,
        eventDate: event.event_date,
        location: event.location,
        maxParticipants: event.max_participants,
        creator: {
          id: event.created_by,
          firstName: event.first_name,
          lastName: event.last_name,
          profilePicture: event.profile_picture
        },
        createdAt: event.created_at,
        updatedAt: event.updated_at
      }))
    });
  });
});

// GET /user/:user_id/groups - Get groups user is member of
router.get('/:userId/groups', requireAuth, (req, res) => {
  const { userId } = req.params;

  const query = `
    SELECT g.*, gm.role, gm.joined_at
    FROM groups g
    JOIN group_members gm ON g.id = gm.group_id
    WHERE gm.user_id = ?
    ORDER BY gm.joined_at DESC
  `;

  db.all(query, [userId], (err, groups) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    res.json({
      groups: groups.map(group => ({
        id: group.id,
        name: group.name,
        description: group.description,
        isPrivate: Boolean(group.is_private),
        role: group.role,
        joinedAt: group.joined_at,
        createdAt: group.created_at
      }))
    });
  });
});

// GET /user/:user_id/topics - Get topics user is subscribed to
router.get('/:userId/topics', requireAuth, (req, res) => {
  const { userId } = req.params;

  const query = `
    SELECT t.*, ts.subscribed_at
    FROM topics t
    JOIN topic_subscriptions ts ON t.id = ts.topic_id
    WHERE ts.user_id = ?
    ORDER BY ts.subscribed_at DESC
  `;

  db.all(query, [userId], (err, topics) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    res.json({
      topics: topics.map(topic => ({
        id: topic.id,
        name: topic.name,
        description: topic.description,
        subscribedAt: topic.subscribed_at,
        createdAt: topic.created_at
      }))
    });
  });
});

module.exports = router;
