const express = require('express');
const { db } = require('../database/setup');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// GET /search - Comprehensive search across users, groups, and topics
router.get('/', requireAuth, (req, res) => {
  const { q: query, type, limit = 20, offset = 0 } = req.query;
  const userId = req.session.userId;

  if (!query || query.trim().length === 0) {
    return res.status(400).json({ error: 'Search query is required' });
  }

  const searchTerm = `%${query.trim()}%`;
  const results = {};

  // Search users
  if (!type || type === 'users') {
    const userQuery = `
      SELECT id, first_name, last_name, profile_picture, work_status, bio, created_at
      FROM users 
      WHERE (first_name LIKE ? OR last_name LIKE ? OR email LIKE ? OR work_status LIKE ? OR bio LIKE ?)
      AND id != ?
      ORDER BY 
        CASE 
          WHEN first_name LIKE ? OR last_name LIKE ? THEN 1
          WHEN work_status LIKE ? OR bio LIKE ? THEN 2
          ELSE 3
        END,
        created_at DESC
      LIMIT ? OFFSET ?
    `;
    
    const userParams = [
      searchTerm, searchTerm, searchTerm, searchTerm, searchTerm, userId,
      searchTerm, searchTerm, searchTerm, searchTerm,
      parseInt(limit), parseInt(offset)
    ];

    db.all(userQuery, userParams, (err, users) => {
      if (err) {
        console.error('User search error:', err);
        results.users = [];
      } else {
        results.users = users.map(user => ({
          id: user.id,
          firstName: user.first_name,
          lastName: user.last_name,
          profilePicture: user.profile_picture,
          workStatus: user.work_status,
          bio: user.bio,
          createdAt: user.created_at
        }));
      }

      // Search groups
      if (!type || type === 'groups') {
        const groupQuery = `
          SELECT g.*, u.first_name, u.last_name, u.profile_picture,
                 CASE WHEN gm.user_id IS NOT NULL THEN 1 ELSE 0 END as is_member
          FROM groups g
          JOIN users u ON g.created_by = u.id
          LEFT JOIN group_members gm ON g.id = gm.group_id AND gm.user_id = ?
          WHERE (g.name LIKE ? OR g.description LIKE ?)
          AND (g.is_private = 0 OR gm.user_id IS NOT NULL)
          ORDER BY 
            CASE 
              WHEN g.name LIKE ? THEN 1
              WHEN g.description LIKE ? THEN 2
              ELSE 3
            END,
            g.created_at DESC
          LIMIT ? OFFSET ?
        `;
        
        const groupParams = [
          userId, searchTerm, searchTerm, searchTerm, searchTerm,
          parseInt(limit), parseInt(offset)
        ];

        db.all(groupQuery, groupParams, (err, groups) => {
          if (err) {
            console.error('Group search error:', err);
            results.groups = [];
          } else {
            results.groups = groups.map(group => ({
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
              createdAt: group.created_at
            }));
          }

          // Search topics
          if (!type || type === 'topics') {
            const topicQuery = `
              SELECT t.*, u.first_name, u.last_name, u.profile_picture,
                     CASE WHEN ts.user_id IS NOT NULL THEN 1 ELSE 0 END as is_subscribed
              FROM topics t
              JOIN users u ON t.created_by = u.id
              LEFT JOIN topic_subscriptions ts ON t.id = ts.topic_id AND ts.user_id = ?
              WHERE (t.name LIKE ? OR t.description LIKE ?)
              ORDER BY 
                CASE 
                  WHEN t.name LIKE ? THEN 1
                  WHEN t.description LIKE ? THEN 2
                  ELSE 3
                END,
                t.created_at DESC
              LIMIT ? OFFSET ?
            `;
            
            const topicParams = [
              userId, searchTerm, searchTerm, searchTerm, searchTerm,
              parseInt(limit), parseInt(offset)
            ];

            db.all(topicQuery, topicParams, (err, topics) => {
              if (err) {
                console.error('Topic search error:', err);
                results.topics = [];
              } else {
                results.topics = topics.map(topic => ({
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
                  createdAt: topic.created_at
                }));
              }

              // Return all results
              res.json({
                query: query.trim(),
                results,
                total: {
                  users: results.users.length,
                  groups: results.groups.length,
                  topics: results.topics.length
                }
              });
            });
          } else {
            // Return results without topics
            res.json({
              query: query.trim(),
              results,
              total: {
                users: results.users.length,
                groups: results.groups.length,
                topics: 0
              }
            });
          }
        });
      } else {
        // Return results without groups and topics
        res.json({
          query: query.trim(),
          results,
          total: {
            users: results.users.length,
            groups: 0,
            topics: 0
          }
        });
      }
    });
  } else {
    // Only search specific type
    if (type === 'groups') {
      const groupQuery = `
        SELECT g.*, u.first_name, u.last_name, u.profile_picture,
               CASE WHEN gm.user_id IS NOT NULL THEN 1 ELSE 0 END as is_member
        FROM groups g
        JOIN users u ON g.created_by = u.id
        LEFT JOIN group_members gm ON g.id = gm.group_id AND gm.user_id = ?
        WHERE (g.name LIKE ? OR g.description LIKE ?)
        AND (g.is_private = 0 OR gm.user_id IS NOT NULL)
        ORDER BY 
          CASE 
            WHEN g.name LIKE ? THEN 1
            WHEN g.description LIKE ? THEN 2
            ELSE 3
          END,
          g.created_at DESC
        LIMIT ? OFFSET ?
      `;
      
      const groupParams = [
        userId, searchTerm, searchTerm, searchTerm, searchTerm,
        parseInt(limit), parseInt(offset)
      ];

      db.all(groupQuery, groupParams, (err, groups) => {
        if (err) {
          console.error('Group search error:', err);
          return res.status(500).json({ error: 'Database error' });
        }

        res.json({
          query: query.trim(),
          results: {
            groups: groups.map(group => ({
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
              createdAt: group.created_at
            }))
          },
          total: {
            users: 0,
            groups: groups.length,
            topics: 0
          }
        });
      });
    } else if (type === 'topics') {
      const topicQuery = `
        SELECT t.*, u.first_name, u.last_name, u.profile_picture,
               CASE WHEN ts.user_id IS NOT NULL THEN 1 ELSE 0 END as is_subscribed
        FROM topics t
        JOIN users u ON t.created_by = u.id
        LEFT JOIN topic_subscriptions ts ON t.id = ts.topic_id AND ts.user_id = ?
        WHERE (t.name LIKE ? OR t.description LIKE ?)
        ORDER BY 
          CASE 
            WHEN t.name LIKE ? THEN 1
            WHEN t.description LIKE ? THEN 2
            ELSE 3
          END,
          t.created_at DESC
        LIMIT ? OFFSET ?
      `;
      
      const topicParams = [
        userId, searchTerm, searchTerm, searchTerm, searchTerm,
        parseInt(limit), parseInt(offset)
      ];

      db.all(topicQuery, topicParams, (err, topics) => {
        if (err) {
          console.error('Topic search error:', err);
          return res.status(500).json({ error: 'Database error' });
        }

        res.json({
          query: query.trim(),
          results: {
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
              createdAt: topic.created_at
            }))
          },
          total: {
            users: 0,
            groups: 0,
            topics: topics.length
          }
        });
      });
    } else {
      res.status(400).json({ error: 'Invalid search type. Must be one of: users, groups, topics' });
    }
  }
});

module.exports = router;
