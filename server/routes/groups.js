const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { body, validationResult } = require('express-validator');
const { db } = require('../database/setup');
const { requireAuth, getCurrentUser, requireOwnership, requireGroupMembership } = require('../middleware/auth');

const router = express.Router();

// Validation rules
const createGroupValidation = [
  body('name').trim().isLength({ min: 1, max: 100 }),
  body('description').optional().trim().isLength({ max: 500 }),
  body('isPrivate').optional().isBoolean()
];

// GET /group - Get list of groups
router.get('/', requireAuth, (req, res) => {
  const { search, limit = 20, offset = 0 } = req.query;
  const userId = req.session.userId;

  let query = `
    SELECT g.*, u.first_name, u.last_name, u.profile_picture,
           CASE WHEN gm.user_id IS NOT NULL THEN 1 ELSE 0 END as is_member,
           (SELECT COUNT(*) FROM group_members gm2 WHERE gm2.group_id = g.id) as member_count
    FROM groups g
    JOIN users u ON g.created_by = u.id
    LEFT JOIN group_members gm ON g.id = gm.group_id AND gm.user_id = ?
    WHERE (g.is_private = 0 OR gm.user_id IS NOT NULL)
  `;
  const params = [userId];

  if (search) {
    query += ` AND (g.name LIKE ? OR g.description LIKE ?)`;
    params.push(`%${search}%`, `%${search}%`);
  }

  query += ` ORDER BY g.created_at DESC LIMIT ? OFFSET ?`;
  params.push(parseInt(limit), parseInt(offset));

  db.all(query, params, (err, groups) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    res.json({
      groups: groups.map(group => ({
        id: group.id,
        name: group.name,
        description: group.description,
        isPrivate: Boolean(group.is_private),
        memberCount: group.member_count || 0,
        creator: {
          id: group.created_by,
          firstName: group.first_name,
          lastName: group.last_name,
          profilePicture: group.profile_picture
        },
        isMember: Boolean(group.is_member),
        createdAt: group.created_at,
        updatedAt: group.updated_at
      }))
    });
  });
});

// GET /group/:group_id - Get group details
router.get('/:groupId', requireAuth, (req, res) => {
  const { groupId } = req.params;
  const userId = req.session.userId;

  // Check if user can access this group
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

      // Get group details
      db.get(
        `SELECT g.*, u.first_name, u.last_name, u.profile_picture,
                CASE WHEN gm.user_id IS NOT NULL THEN 1 ELSE 0 END as is_member
         FROM groups g
         JOIN users u ON g.created_by = u.id
         LEFT JOIN group_members gm ON g.id = gm.group_id AND gm.user_id = ?
         WHERE g.id = ?`,
        [userId, groupId],
        (err, group) => {
          if (err) {
            return res.status(500).json({ error: 'Database error' });
          }
          if (!group) {
            return res.status(404).json({ error: 'Group not found' });
          }

          res.json({
            group: {
              id: group.id,
              name: group.name,
              description: group.description,
              isPrivate: Boolean(group.is_private),
              creator: {
                id: group.created_by,
                firstName: group.first_name,
                lastName: group.last_name,
                profilePicture: group.profile_picture
              },
              isMember: Boolean(group.is_member),
              createdAt: group.created_at,
              updatedAt: group.updated_at
            }
          });
        }
      );
    }
  );
});

// POST /group - Create new group
router.post('/', requireAuth, createGroupValidation, (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { name, description, isPrivate = false } = req.body;
  const userId = req.session.userId;
  const groupId = uuidv4();

  db.run(
    'INSERT INTO groups (id, name, description, is_private, created_by) VALUES (?, ?, ?, ?, ?)',
    [groupId, name, description, isPrivate, userId],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to create group' });
      }

      // Add creator as first member
      const memberId = uuidv4();
      db.run(
        'INSERT INTO group_members (id, group_id, user_id, role) VALUES (?, ?, ?, ?)',
        [memberId, groupId, userId, 'admin'],
        function(err) {
          if (err) {
            return res.status(500).json({ error: 'Failed to add group member' });
          }

          res.status(201).json({
            message: 'Group created successfully',
            group: {
              id: groupId,
              name,
              description,
              isPrivate,
              createdAt: new Date().toISOString()
            }
          });
        }
      );
    }
  );
});

// POST /group/:group_id/join - Join group
router.post('/:groupId/join', requireAuth, (req, res) => {
  const { groupId } = req.params;
  const { userId: targetUserId } = req.body;
  const currentUserId = req.session.userId;
  const userIdToAdd = targetUserId || currentUserId;

  // Check if group exists and is accessible
  db.get(
    'SELECT is_private FROM groups WHERE id = ?',
    [groupId],
    (err, group) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!group) {
        return res.status(404).json({ error: 'Group not found' });
      }

      // If private group, check if current user is member
      if (group.is_private && currentUserId !== userIdToAdd) {
        db.get(
          'SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?',
          [groupId, currentUserId],
          (err, membership) => {
            if (err) {
              return res.status(500).json({ error: 'Database error' });
            }
            if (!membership) {
              return res.status(403).json({ error: 'Access denied' });
            }
            addMember();
          }
        );
      } else {
        addMember();
      }

      function addMember() {
        // Check if already a member
        db.get(
          'SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?',
          [groupId, userIdToAdd],
          (err, existing) => {
            if (err) {
              return res.status(500).json({ error: 'Database error' });
            }
            if (existing) {
              return res.status(400).json({ error: 'User is already a member of this group' });
            }

            // Add member
            const memberId = uuidv4();
            db.run(
              'INSERT INTO group_members (id, group_id, user_id) VALUES (?, ?, ?)',
              [memberId, groupId, userIdToAdd],
              function(err) {
                if (err) {
                  return res.status(500).json({ error: 'Failed to join group' });
                }

                res.status(201).json({
                  message: 'Successfully joined group',
                  membership: {
                    id: memberId,
                    groupId,
                    userId: userIdToAdd,
                    joinedAt: new Date().toISOString()
                  }
                });
              }
            );
          }
        );
      }
    }
  );
});

// GET /group/:group_id/members - Get group members
router.get('/:groupId/members', requireAuth, requireGroupMembership(), (req, res) => {
  const { groupId } = req.params;
  const { limit = 50, offset = 0 } = req.query;

  const query = `
    SELECT u.id, u.first_name, u.last_name, u.profile_picture, gm.role, gm.joined_at
    FROM group_members gm
    JOIN users u ON gm.user_id = u.id
    WHERE gm.group_id = ?
    ORDER BY gm.joined_at ASC
    LIMIT ? OFFSET ?
  `;

  db.all(query, [groupId, parseInt(limit), parseInt(offset)], (err, members) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    res.json({
      members: members.map(member => ({
        id: member.id,
        firstName: member.first_name,
        lastName: member.last_name,
        profilePicture: member.profile_picture,
        role: member.role,
        joinedAt: member.joined_at
      }))
    });
  });
});

// GET /group/:group_id/posts - Get posts for group
router.get('/:groupId/posts', requireAuth, requireGroupMembership(), (req, res) => {
  const { groupId } = req.params;
  const { search, limit = 20, offset = 0 } = req.query;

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
});

// GET /group/:group_id/events - Get events for group
router.get('/:groupId/events', requireAuth, requireGroupMembership(), (req, res) => {
  const { groupId } = req.params;
  const { limit = 20, offset = 0 } = req.query;

  const query = `
    SELECT e.*, u.first_name, u.last_name, u.profile_picture
    FROM events e
    JOIN users u ON e.created_by = u.id
    JOIN event_invitations ei ON e.id = ei.event_id
    WHERE ei.target_type = 'group' AND ei.target_id = ?
    ORDER BY e.event_date ASC
    LIMIT ? OFFSET ?
  `;

  db.all(query, [groupId, parseInt(limit), parseInt(offset)], (err, events) => {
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

// GET /group/:groupId - Get group details
router.get('/:groupId', requireAuth, (req, res) => {
  const { groupId } = req.params;
  const userId = req.session.userId;

  const query = `
    SELECT g.*, u.first_name, u.last_name, u.profile_picture
    FROM groups g
    JOIN users u ON g.created_by = u.id
    WHERE g.id = ?
  `;

  db.get(query, [groupId], (err, group) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    // Check if group is private and user is not a member
    if (group.is_private) {
      db.get(
        'SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?',
        [groupId, userId],
        (err, membership) => {
          if (err) {
            return res.status(500).json({ error: 'Database error' });
          }
          if (!membership) {
            return res.status(403).json({ error: 'Access denied' });
          }
          
          res.json({
            group: {
              id: group.id,
              name: group.name,
              description: group.description,
              isPrivate: group.is_private,
              creatorId: group.created_by,
              creator: {
                id: group.created_by,
                firstName: group.first_name,
                lastName: group.last_name,
                profilePicture: group.profile_picture
              },
              createdAt: group.created_at,
              updatedAt: group.updated_at
            }
          });
        }
      );
    } else {
      res.json({
        group: {
          id: group.id,
          name: group.name,
          description: group.description,
          isPrivate: group.is_private,
          creatorId: group.created_by,
          creator: {
            id: group.created_by,
            firstName: group.first_name,
            lastName: group.last_name,
            profilePicture: group.profile_picture
          },
          createdAt: group.created_at,
          updatedAt: group.updated_at
        }
      });
    }
  });
});

// GET /group/:groupId/members - Get group members
router.get('/:groupId/members', requireAuth, (req, res) => {
  const { groupId } = req.params;
  const userId = req.session.userId;

  // Check if group is private and user is not a member
  db.get(
    'SELECT is_private FROM groups WHERE id = ?',
    [groupId],
    (err, group) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!group) {
        return res.status(404).json({ error: 'Group not found' });
      }

      if (group.is_private) {
        db.get(
          'SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?',
          [groupId, userId],
          (err, membership) => {
            if (err) {
              return res.status(500).json({ error: 'Database error' });
            }
            if (!membership) {
              return res.status(403).json({ error: 'Access denied' });
            }
            fetchMembers();
          }
        );
      } else {
        fetchMembers();
      }
    }
  );

  function fetchMembers() {
    const query = `
      SELECT u.id, u.first_name, u.last_name, u.email, u.profile_picture
      FROM group_members gm
      JOIN users u ON gm.user_id = u.id
      WHERE gm.group_id = ?
      ORDER BY u.first_name, u.last_name
    `;

    db.all(query, [groupId], (err, members) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      res.json({
        members: members.map(member => ({
          id: member.id,
          firstName: member.first_name,
          lastName: member.last_name,
          email: member.email,
          profilePicture: member.profile_picture
        }))
      });
    });
  }
});

// DELETE /group/:groupId/leave - Leave group (alias for POST)
router.delete('/:groupId/leave', requireAuth, (req, res) => {
  const { groupId } = req.params;
  const userId = req.session.userId;

  // Check if user is a member
  db.get(
    'SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?',
    [groupId, userId],
    (err, membership) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!membership) {
        return res.status(400).json({ error: 'You are not a member of this group' });
      }

      // Remove membership
      db.run(
        'DELETE FROM group_members WHERE group_id = ? AND user_id = ?',
        [groupId, userId],
        function(err) {
          if (err) {
            return res.status(500).json({ error: 'Failed to leave group' });
          }

          res.json({
            message: 'Successfully left group'
          });
        }
      );
    }
  );
});

// POST /group/:group_id/leave - Leave group
router.post('/:groupId/leave', requireAuth, (req, res) => {
  const { groupId } = req.params;
  const userId = req.session.userId;

  // Check if user is a member
  db.get(
    'SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?',
    [groupId, userId],
    (err, membership) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!membership) {
        return res.status(400).json({ error: 'You are not a member of this group' });
      }

      // Remove membership
      db.run(
        'DELETE FROM group_members WHERE group_id = ? AND user_id = ?',
        [groupId, userId],
        function(err) {
          if (err) {
            return res.status(500).json({ error: 'Failed to leave group' });
          }

          res.json({
            message: 'Successfully left group'
          });
        }
      );
    }
  );
});

module.exports = router;
