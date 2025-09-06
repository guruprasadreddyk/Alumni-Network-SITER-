const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { body, validationResult } = require('express-validator');
const { db } = require('../database/setup');
const { requireAuth, getCurrentUser, requireOwnership } = require('../middleware/auth');

const router = express.Router();

// Validation rules
const createEventValidation = [
  body('title').trim().isLength({ min: 1, max: 200 }),
  body('description').optional().trim().isLength({ max: 2000 }),
  body('eventDate').isISO8601(),
  body('location').optional().trim().isLength({ max: 200 }),
  body('maxParticipants').optional().isInt({ min: 1 })
];

const updateEventValidation = [
  body('title').optional().trim().isLength({ min: 1, max: 200 }),
  body('description').optional().trim().isLength({ max: 2000 }),
  body('eventDate').optional().isISO8601(),
  body('location').optional().trim().isLength({ max: 200 }),
  body('maxParticipants').optional().isInt({ min: 1 })
];

// GET /event - Get events for subscribed groups and topics
router.get('/', requireAuth, (req, res) => {
  const { search, limit = 20, offset = 0 } = req.query;
  const userId = req.session.userId;

  let query = `
    SELECT DISTINCT e.*, u.first_name, u.last_name, u.profile_picture
    FROM events e
    JOIN users u ON e.created_by = u.id
    JOIN event_invitations ei ON e.id = ei.event_id
    WHERE (
      (ei.target_type = 'group' AND EXISTS (
        SELECT 1 FROM group_members gm WHERE gm.group_id = ei.target_id AND gm.user_id = ?
      )) OR
      (ei.target_type = 'topic' AND EXISTS (
        SELECT 1 FROM topic_subscriptions ts WHERE ts.topic_id = ei.target_id AND ts.user_id = ?
      )) OR
      (ei.target_type = 'user' AND ei.target_id = ?)
    )
  `;
  const params = [userId, userId, userId];

  if (search) {
    query += ` AND (e.title LIKE ? OR e.description LIKE ? OR e.location LIKE ?)`;
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  query += ` ORDER BY e.event_date ASC LIMIT ? OFFSET ?`;
  params.push(parseInt(limit), parseInt(offset));

  db.all(query, params, (err, events) => {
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

// POST /event - Create new event
router.post('/', requireAuth, createEventValidation, (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log('Validation errors:', errors.array());
    return res.status(400).json({ errors: errors.array() });
  }

  const { title, description, eventDate, location, maxParticipants } = req.body;
  const userId = req.session.userId;
  const eventId = uuidv4();

  console.log('Creating event with data:', { title, description, eventDate, location, maxParticipants, userId });

  db.run(
    'INSERT INTO events (id, title, description, event_date, location, max_participants, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [eventId, title, description, eventDate, location, maxParticipants, userId],
    function(err) {
      if (err) {
        console.error('Database error creating event:', err);
        return res.status(500).json({ error: 'Failed to create event' });
      }

      res.status(201).json({
        message: 'Event created successfully',
        event: {
          id: eventId,
          title,
          description,
          eventDate,
          location,
          maxParticipants,
          createdAt: new Date().toISOString()
        }
      });
    }
  );
});

// PUT /event/:event_id - Update existing event
router.put('/:eventId', requireAuth, updateEventValidation, requireOwnership('event'), (req, res) => {
  const { eventId } = req.params;
  const { title, description, eventDate, location, maxParticipants } = req.body;

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  // Build update query
  const updates = [];
  const params = [];

  if (title !== undefined) {
    updates.push('title = ?');
    params.push(title);
  }
  if (description !== undefined) {
    updates.push('description = ?');
    params.push(description);
  }
  if (eventDate !== undefined) {
    updates.push('event_date = ?');
    params.push(eventDate);
  }
  if (location !== undefined) {
    updates.push('location = ?');
    params.push(location);
  }
  if (maxParticipants !== undefined) {
    updates.push('max_participants = ?');
    params.push(maxParticipants);
  }

  if (updates.length === 0) {
    return res.status(400).json({ error: 'No fields to update' });
  }

  updates.push('updated_at = CURRENT_TIMESTAMP');
  params.push(eventId);

  const query = `UPDATE events SET ${updates.join(', ')} WHERE id = ?`;

  db.run(query, params, function(err) {
    if (err) {
      return res.status(500).json({ error: 'Failed to update event' });
    }

    if (this.changes === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }

    res.json({
      message: 'Event updated successfully',
      eventId
    });
  });
});

// POST /event/:event_id/invite/group/:group_id - Invite group to event
router.post('/:eventId/invite/group/:groupId', requireAuth, requireOwnership('event'), (req, res) => {
  const { eventId, groupId } = req.params;
  const userId = req.session.userId;

  // Check if group exists and user is member
  db.get(
    'SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?',
    [groupId, userId],
    (err, membership) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!membership) {
        return res.status(403).json({ error: 'Group membership required' });
      }

      // Check if invitation already exists
      db.get(
        'SELECT 1 FROM event_invitations WHERE event_id = ? AND target_type = ? AND target_id = ?',
        [eventId, 'group', groupId],
        (err, existing) => {
          if (err) {
            return res.status(500).json({ error: 'Database error' });
          }
          if (existing) {
            return res.status(400).json({ error: 'Group already invited to this event' });
          }

          // Create invitation
          const invitationId = uuidv4();
          db.run(
            'INSERT INTO event_invitations (id, event_id, target_type, target_id) VALUES (?, ?, ?, ?)',
            [invitationId, eventId, 'group', groupId],
            function(err) {
              if (err) {
                return res.status(500).json({ error: 'Failed to create invitation' });
              }

              res.status(201).json({
                message: 'Group invited successfully',
                invitation: {
                  id: invitationId,
                  eventId,
                  targetType: 'group',
                  targetId: groupId,
                  createdAt: new Date().toISOString()
                }
              });
            }
          );
        }
      );
    }
  );
});

// DELETE /event/:event_id/invite/group/:group_id - Remove group invitation
router.delete('/:eventId/invite/group/:groupId', requireAuth, requireOwnership('event'), (req, res) => {
  const { eventId, groupId } = req.params;

  db.run(
    'DELETE FROM event_invitations WHERE event_id = ? AND target_type = ? AND target_id = ?',
    [eventId, 'group', groupId],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Invitation not found' });
      }

      res.json({
        message: 'Group invitation removed successfully'
      });
    }
  );
});

// POST /event/:event_id/invite/topic/:topic_id - Invite topic to event
router.post('/:eventId/invite/topic/:topicId', requireAuth, requireOwnership('event'), (req, res) => {
  const { eventId, topicId } = req.params;
  const userId = req.session.userId;

  // Check if topic exists and user is subscribed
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

      // Check if invitation already exists
      db.get(
        'SELECT 1 FROM event_invitations WHERE event_id = ? AND target_type = ? AND target_id = ?',
        [eventId, 'topic', topicId],
        (err, existing) => {
          if (err) {
            return res.status(500).json({ error: 'Database error' });
          }
          if (existing) {
            return res.status(400).json({ error: 'Topic already invited to this event' });
          }

          // Create invitation
          const invitationId = uuidv4();
          db.run(
            'INSERT INTO event_invitations (id, event_id, target_type, target_id) VALUES (?, ?, ?, ?)',
            [invitationId, eventId, 'topic', topicId],
            function(err) {
              if (err) {
                return res.status(500).json({ error: 'Failed to create invitation' });
              }

              res.status(201).json({
                message: 'Topic invited successfully',
                invitation: {
                  id: invitationId,
                  eventId,
                  targetType: 'topic',
                  targetId: topicId,
                  createdAt: new Date().toISOString()
                }
              });
            }
          );
        }
      );
    }
  );
});

// DELETE /event/:event_id/invite/topic/:topic_id - Remove topic invitation
router.delete('/:eventId/invite/topic/:topicId', requireAuth, requireOwnership('event'), (req, res) => {
  const { eventId, topicId } = req.params;

  db.run(
    'DELETE FROM event_invitations WHERE event_id = ? AND target_type = ? AND target_id = ?',
    [eventId, 'topic', topicId],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Invitation not found' });
      }

      res.json({
        message: 'Topic invitation removed successfully'
      });
    }
  );
});

// POST /event/:event_id/invite/user/:user_id - Invite user to event
router.post('/:eventId/invite/user/:targetUserId', requireAuth, requireOwnership('event'), (req, res) => {
  const { eventId, targetUserId } = req.params;

  // Check if invitation already exists
  db.get(
    'SELECT 1 FROM event_invitations WHERE event_id = ? AND target_type = ? AND target_id = ?',
    [eventId, 'user', targetUserId],
    (err, existing) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (existing) {
        return res.status(400).json({ error: 'User already invited to this event' });
      }

      // Create invitation
      const invitationId = uuidv4();
      db.run(
        'INSERT INTO event_invitations (id, event_id, target_type, target_id) VALUES (?, ?, ?, ?)',
        [invitationId, eventId, 'user', targetUserId],
        function(err) {
          if (err) {
            return res.status(500).json({ error: 'Failed to create invitation' });
          }

          res.status(201).json({
            message: 'User invited successfully',
            invitation: {
              id: invitationId,
              eventId,
              targetType: 'user',
              targetId: targetUserId,
              createdAt: new Date().toISOString()
            }
          });
        }
      );
    }
  );
});

// DELETE /event/:event_id/invite/user/:user_id - Remove user invitation
router.delete('/:eventId/invite/user/:targetUserId', requireAuth, requireOwnership('event'), (req, res) => {
  const { eventId, targetUserId } = req.params;

  db.run(
    'DELETE FROM event_invitations WHERE event_id = ? AND target_type = ? AND target_id = ?',
    [eventId, 'user', targetUserId],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Invitation not found' });
      }

      res.json({
        message: 'User invitation removed successfully'
      });
    }
  );
});

// POST /event/:event_id/rsvp - RSVP to event
router.post('/:eventId/rsvp', requireAuth, (req, res) => {
  const { eventId } = req.params;
  const { status = 'confirmed' } = req.body;
  const userId = req.session.userId;

  // Validate status
  if (!['pending', 'confirmed', 'declined'].includes(status)) {
    return res.status(400).json({ error: 'Invalid RSVP status' });
  }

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

      // Check if RSVP already exists
      db.get(
        'SELECT 1 FROM event_rsvps WHERE event_id = ? AND user_id = ?',
        [eventId, userId],
        (err, existing) => {
          if (err) {
            return res.status(500).json({ error: 'Database error' });
          }

          if (existing) {
            // Update existing RSVP
            db.run(
              'UPDATE event_rsvps SET status = ?, rsvp_at = CURRENT_TIMESTAMP WHERE event_id = ? AND user_id = ?',
              [status, eventId, userId],
              function(err) {
                if (err) {
                  return res.status(500).json({ error: 'Failed to update RSVP' });
                }

                res.json({
                  message: 'RSVP updated successfully',
                  rsvp: {
                    eventId,
                    userId,
                    status,
                    updatedAt: new Date().toISOString()
                  }
                });
              }
            );
          } else {
            // Create new RSVP
            const rsvpId = uuidv4();
            db.run(
              'INSERT INTO event_rsvps (id, event_id, user_id, status) VALUES (?, ?, ?, ?)',
              [rsvpId, eventId, userId, status],
              function(err) {
                if (err) {
                  return res.status(500).json({ error: 'Failed to create RSVP' });
                }

                res.status(201).json({
                  message: 'RSVP created successfully',
                  rsvp: {
                    id: rsvpId,
                    eventId,
                    userId,
                    status,
                    createdAt: new Date().toISOString()
                  }
                });
              }
            );
          }
        }
      );
    }
  );
});

// GET /event/:event_id/rsvps - Get event RSVPs
router.get('/:eventId/rsvps', requireAuth, (req, res) => {
  const { eventId } = req.params;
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

      const query = `
        SELECT er.*, u.first_name, u.last_name, u.profile_picture
        FROM event_rsvps er
        JOIN users u ON er.user_id = u.id
        WHERE er.event_id = ?
        ORDER BY er.rsvp_at ASC
      `;

      db.all(query, [eventId], (err, rsvps) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }

        res.json({
          rsvps: rsvps.map(rsvp => ({
            id: rsvp.id,
            eventId: rsvp.event_id,
            user: {
              id: rsvp.user_id,
              firstName: rsvp.first_name,
              lastName: rsvp.last_name,
              profilePicture: rsvp.profile_picture
            },
            status: rsvp.status,
            rsvpAt: rsvp.rsvp_at
          }))
        });
      });
    }
  );
});

// GET /event/:event_id - Get event details
router.get('/:eventId', requireAuth, (req, res) => {
  const { eventId } = req.params;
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

      // Get event details
      db.get(
        `SELECT e.*, u.first_name, u.last_name, u.profile_picture
         FROM events e
         JOIN users u ON e.created_by = u.id
         WHERE e.id = ?`,
        [eventId],
        (err, event) => {
          if (err) {
            return res.status(500).json({ error: 'Database error' });
          }
          if (!event) {
            return res.status(404).json({ error: 'Event not found' });
          }

          res.json({
            event: {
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
            }
          });
        }
      );
    }
  );
});

module.exports = router;
