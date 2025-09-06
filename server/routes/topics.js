const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { body, validationResult } = require('express-validator');
const { db } = require('../database/setup');
const { requireAuth, getCurrentUser, requireOwnership, requireTopicSubscription } = require('../middleware/auth');

const router = express.Router();

// Validation rules
const createTopicValidation = [
  body('name').trim().isLength({ min: 1, max: 100 }),
  body('description').optional().trim().isLength({ max: 500 })
];

// GET /topic - Get list of topics
router.get('/', requireAuth, (req, res) => {
  const { search, limit = 20, offset = 0 } = req.query;
  const userId = req.session.userId;

  let query = `
    SELECT t.*, u.first_name, u.last_name, u.profile_picture,
           CASE WHEN ts.user_id IS NOT NULL THEN 1 ELSE 0 END as is_subscribed
    FROM topics t
    JOIN users u ON t.created_by = u.id
    LEFT JOIN topic_subscriptions ts ON t.id = ts.topic_id AND ts.user_id = ?
  `;
  const params = [userId];

  if (search) {
    query += ` WHERE (t.name LIKE ? OR t.description LIKE ?)`;
    params.push(`%${search}%`, `%${search}%`);
  }

  query += ` ORDER BY t.created_at DESC LIMIT ? OFFSET ?`;
  params.push(parseInt(limit), parseInt(offset));

  db.all(query, params, (err, topics) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    res.json({
      topics: topics.map(topic => ({
        id: topic.id,
        name: topic.name,
        description: topic.description,
        creator: {
          id: topic.created_by,
          firstName: topic.first_name,
          lastName: topic.last_name,
          profilePicture: topic.profile_picture
        },
        isSubscribed: Boolean(topic.is_subscribed),
        createdAt: topic.created_at,
        updatedAt: topic.updated_at
      }))
    });
  });
});

// GET /topic/:topic_id - Get topic details
router.get('/:topicId', requireAuth, (req, res) => {
  const { topicId } = req.params;
  const userId = req.session.userId;

  db.get(
    `SELECT t.*, u.first_name, u.last_name, u.profile_picture,
            CASE WHEN ts.user_id IS NOT NULL THEN 1 ELSE 0 END as is_subscribed
     FROM topics t
     JOIN users u ON t.created_by = u.id
     LEFT JOIN topic_subscriptions ts ON t.id = ts.topic_id AND ts.user_id = ?
     WHERE t.id = ?`,
    [userId, topicId],
    (err, topic) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!topic) {
        return res.status(404).json({ error: 'Topic not found' });
      }

      res.json({
        topic: {
          id: topic.id,
          name: topic.name,
          description: topic.description,
          creator: {
            id: topic.created_by,
            firstName: topic.first_name,
            lastName: topic.last_name,
            profilePicture: topic.profile_picture
          },
          isSubscribed: Boolean(topic.is_subscribed),
          createdAt: topic.created_at,
          updatedAt: topic.updated_at
        }
      });
    }
  );
});

// POST /topic - Create new topic
router.post('/', requireAuth, createTopicValidation, (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { name, description } = req.body;
  const userId = req.session.userId;
  const topicId = uuidv4();

  db.run(
    'INSERT INTO topics (id, name, description, created_by) VALUES (?, ?, ?, ?)',
    [topicId, name, description, userId],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to create topic' });
      }

      // Add creator as first subscriber
      const subscriptionId = uuidv4();
      db.run(
        'INSERT INTO topic_subscriptions (id, topic_id, user_id) VALUES (?, ?, ?)',
        [subscriptionId, topicId, userId],
        function(err) {
          if (err) {
            return res.status(500).json({ error: 'Failed to add topic subscription' });
          }

          res.status(201).json({
            message: 'Topic created successfully',
            topic: {
              id: topicId,
              name,
              description,
              createdAt: new Date().toISOString()
            }
          });
        }
      );
    }
  );
});

// POST /topic/:topic_id/subscribe - Subscribe to topic
router.post('/:topicId/subscribe', requireAuth, (req, res) => {
  const { topicId } = req.params;
  const userId = req.session.userId;

  // Check if topic exists
  db.get(
    'SELECT 1 FROM topics WHERE id = ?',
    [topicId],
    (err, topic) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!topic) {
        return res.status(404).json({ error: 'Topic not found' });
      }

      // Check if already subscribed
      db.get(
        'SELECT 1 FROM topic_subscriptions WHERE topic_id = ? AND user_id = ?',
        [topicId, userId],
        (err, existing) => {
          if (err) {
            return res.status(500).json({ error: 'Database error' });
          }
          if (existing) {
            return res.status(400).json({ error: 'Already subscribed to this topic' });
          }

          // Add subscription
          const subscriptionId = uuidv4();
          db.run(
            'INSERT INTO topic_subscriptions (id, topic_id, user_id) VALUES (?, ?, ?)',
            [subscriptionId, topicId, userId],
            function(err) {
              if (err) {
                return res.status(500).json({ error: 'Failed to subscribe to topic' });
              }

              res.status(201).json({
                message: 'Successfully subscribed to topic',
                subscription: {
                  id: subscriptionId,
                  topicId,
                  userId,
                  subscribedAt: new Date().toISOString()
                }
              });
            }
          );
        }
      );
    }
  );
});

// GET /topic/:topic_id/subscribers - Get topic subscribers
router.get('/:topicId/subscribers', requireAuth, requireTopicSubscription(), (req, res) => {
  const { topicId } = req.params;
  const { limit = 50, offset = 0 } = req.query;

  const query = `
    SELECT u.id, u.first_name, u.last_name, u.profile_picture, ts.subscribed_at
    FROM topic_subscriptions ts
    JOIN users u ON ts.user_id = u.id
    WHERE ts.topic_id = ?
    ORDER BY ts.subscribed_at ASC
    LIMIT ? OFFSET ?
  `;

  db.all(query, [topicId, parseInt(limit), parseInt(offset)], (err, subscribers) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    res.json({
      subscribers: subscribers.map(subscriber => ({
        id: subscriber.id,
        firstName: subscriber.first_name,
        lastName: subscriber.last_name,
        profilePicture: subscriber.profile_picture,
        subscribedAt: subscriber.subscribed_at
      }))
    });
  });
});

// GET /topic/:topic_id/posts - Get posts for topic
router.get('/:topicId/posts', requireAuth, requireTopicSubscription(), (req, res) => {
  const { topicId } = req.params;
  const { search, limit = 20, offset = 0 } = req.query;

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
});

// GET /topic/:topic_id/events - Get events for topic
router.get('/:topicId/events', requireAuth, requireTopicSubscription(), (req, res) => {
  const { topicId } = req.params;
  const { limit = 20, offset = 0 } = req.query;

  const query = `
    SELECT e.*, u.first_name, u.last_name, u.profile_picture
    FROM events e
    JOIN users u ON e.created_by = u.id
    JOIN event_invitations ei ON e.id = ei.event_id
    WHERE ei.target_type = 'topic' AND ei.target_id = ?
    ORDER BY e.event_date ASC
    LIMIT ? OFFSET ?
  `;

  db.all(query, [topicId, parseInt(limit), parseInt(offset)], (err, events) => {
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

// GET /topic/:topicId - Get topic details
router.get('/:topicId', requireAuth, (req, res) => {
  const { topicId } = req.params;

  const query = `
    SELECT t.*, u.first_name, u.last_name, u.profile_picture
    FROM topics t
    JOIN users u ON t.created_by = u.id
    WHERE t.id = ?
  `;

  db.get(query, [topicId], (err, topic) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (!topic) {
      return res.status(404).json({ error: 'Topic not found' });
    }

    res.json({
      topic: {
        id: topic.id,
        name: topic.name,
        description: topic.description,
        creatorId: topic.created_by,
        creator: {
          id: topic.created_by,
          firstName: topic.first_name,
          lastName: topic.last_name,
          profilePicture: topic.profile_picture
        },
        createdAt: topic.created_at,
        updatedAt: topic.updated_at
      }
    });
  });
});

// GET /topic/:topicId/subscribers - Get topic subscribers
router.get('/:topicId/subscribers', requireAuth, (req, res) => {
  const { topicId } = req.params;

  const query = `
    SELECT u.id, u.first_name, u.last_name, u.email, u.profile_picture
    FROM topic_subscriptions ts
    JOIN users u ON ts.user_id = u.id
    WHERE ts.topic_id = ?
    ORDER BY u.first_name, u.last_name
  `;

  db.all(query, [topicId], (err, subscribers) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    res.json({
      subscribers: subscribers.map(subscriber => ({
        id: subscriber.id,
        firstName: subscriber.first_name,
        lastName: subscriber.last_name,
        email: subscriber.email,
        profilePicture: subscriber.profile_picture
      }))
    });
  });
});

// DELETE /topic/:topicId/leave - Unsubscribe from topic (alias for POST unsubscribe)
router.delete('/:topicId/leave', requireAuth, (req, res) => {
  const { topicId } = req.params;
  const userId = req.session.userId;

  // Check if user is subscribed
  db.get(
    'SELECT 1 FROM topic_subscriptions WHERE topic_id = ? AND user_id = ?',
    [topicId, userId],
    (err, subscription) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!subscription) {
        return res.status(400).json({ error: 'You are not subscribed to this topic' });
      }

      // Remove subscription
      db.run(
        'DELETE FROM topic_subscriptions WHERE topic_id = ? AND user_id = ?',
        [topicId, userId],
        function(err) {
          if (err) {
            return res.status(500).json({ error: 'Failed to unsubscribe from topic' });
          }

          res.json({
            message: 'Successfully unsubscribed from topic'
          });
        }
      );
    }
  );
});

// POST /topic/:topic_id/unsubscribe - Unsubscribe from topic
router.post('/:topicId/unsubscribe', requireAuth, (req, res) => {
  const { topicId } = req.params;
  const userId = req.session.userId;

  // Check if user is subscribed
  db.get(
    'SELECT 1 FROM topic_subscriptions WHERE topic_id = ? AND user_id = ?',
    [topicId, userId],
    (err, subscription) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!subscription) {
        return res.status(400).json({ error: 'You are not subscribed to this topic' });
      }

      // Remove subscription
      db.run(
        'DELETE FROM topic_subscriptions WHERE topic_id = ? AND user_id = ?',
        [topicId, userId],
        function(err) {
          if (err) {
            return res.status(500).json({ error: 'Failed to unsubscribe from topic' });
          }

          res.json({
            message: 'Successfully unsubscribed from topic'
          });
        }
      );
    }
  );
});

module.exports = router;
