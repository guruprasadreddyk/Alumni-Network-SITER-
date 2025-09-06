const { db } = require('../database/setup');

// Middleware to check if user is authenticated
function requireAuth(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
}

// Middleware to get current user from session
async function getCurrentUser(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const user = await getUserById(req.session.userId);
    if (!user) {
      req.session.destroy();
      return res.status(401).json({ error: 'Invalid session' });
    }
    
    req.user = user;
    next();
  } catch (error) {
    console.error('Error getting current user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// Helper function to get user by ID
function getUserById(userId) {
  return new Promise((resolve, reject) => {
    db.get(
      'SELECT id, email, first_name, last_name, profile_picture, work_status, bio, fun_fact, created_at FROM users WHERE id = ?',
      [userId],
      (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      }
    );
  });
}

// Middleware to check if user owns a resource
function requireOwnership(resourceType) {
  return async (req, res, next) => {
    try {
      const resourceId = req.params[`${resourceType}Id`] || req.params.id;
      const userId = req.session.userId;

      if (!userId) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      let query;
      let params;

      switch (resourceType) {
        case 'user':
          if (resourceId !== userId) {
            return res.status(403).json({ error: 'Access denied' });
          }
          break;
        case 'group':
          query = 'SELECT created_by FROM groups WHERE id = ?';
          params = [resourceId];
          break;
        case 'topic':
          query = 'SELECT created_by FROM topics WHERE id = ?';
          params = [resourceId];
          break;
        case 'post':
          query = 'SELECT author_id FROM posts WHERE id = ?';
          params = [resourceId];
          break;
        case 'event':
          query = 'SELECT created_by FROM events WHERE id = ?';
          params = [resourceId];
          break;
        default:
          return res.status(400).json({ error: 'Invalid resource type' });
      }

      if (query) {
        db.get(query, params, (err, row) => {
          if (err) {
            return res.status(500).json({ error: 'Internal server error' });
          }
          if (!row) {
            return res.status(404).json({ error: 'Resource not found' });
          }
          if (row.created_by !== userId && row.author_id !== userId) {
            return res.status(403).json({ error: 'Access denied' });
          }
          next();
        });
      } else {
        next();
      }
    } catch (error) {
      console.error('Error in ownership check:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };
}

// Middleware to check if user is member of a group
function requireGroupMembership(groupIdParam = 'groupId') {
  return (req, res, next) => {
    const groupId = req.params[groupIdParam];
    const userId = req.session.userId;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    db.get(
      'SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?',
      [groupId, userId],
      (err, row) => {
        if (err) {
          return res.status(500).json({ error: 'Internal server error' });
        }
        if (!row) {
          return res.status(403).json({ error: 'Group membership required' });
        }
        next();
      }
    );
  };
}

// Middleware to check if user is subscribed to a topic
function requireTopicSubscription(topicIdParam = 'topicId') {
  return (req, res, next) => {
    const topicId = req.params[topicIdParam];
    const userId = req.session.userId;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    db.get(
      'SELECT 1 FROM topic_subscriptions WHERE topic_id = ? AND user_id = ?',
      [topicId, userId],
      (err, row) => {
        if (err) {
          return res.status(500).json({ error: 'Internal server error' });
        }
        if (!row) {
          return res.status(403).json({ error: 'Topic subscription required' });
        }
        next();
      }
    );
  };
}

module.exports = {
  requireAuth,
  getCurrentUser,
  requireOwnership,
  requireGroupMembership,
  requireTopicSubscription
};
