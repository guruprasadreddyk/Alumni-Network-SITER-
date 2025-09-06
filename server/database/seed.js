const { db } = require('./setup');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

async function seedDatabase() {
  try {
    console.log('Starting database seeding...');

    // Create sample users
    const users = [
      {
        id: uuidv4(),
        email: 'john.doe@example.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe',
        workStatus: 'Software Developer at TechCorp',
        bio: 'Passionate developer with 5+ years of experience in web development.',
        funFact: 'I can solve a Rubik\'s cube in under 2 minutes!'
      },
      {
        id: uuidv4(),
        email: 'jane.smith@example.com',
        password: 'password123',
        firstName: 'Jane',
        lastName: 'Smith',
        workStatus: 'UX Designer at DesignStudio',
        bio: 'Creative designer focused on user experience and accessibility.',
        funFact: 'I\'ve visited 15 different countries!'
      },
      {
        id: uuidv4(),
        email: 'mike.johnson@example.com',
        password: 'password123',
        firstName: 'Mike',
        lastName: 'Johnson',
        workStatus: 'Product Manager at StartupXYZ',
        bio: 'Product strategist with a background in business and technology.',
        funFact: 'I can play 3 different musical instruments.'
      },
      {
        id: uuidv4(),
        email: 'sarah.wilson@example.com',
        password: 'password123',
        firstName: 'Sarah',
        lastName: 'Wilson',
        workStatus: 'Data Scientist at DataCorp',
        bio: 'Analytics expert specializing in machine learning and data visualization.',
        funFact: 'I can speak 4 languages fluently.'
      },
      {
        id: uuidv4(),
        email: 'alex.chen@example.com',
        password: 'password123',
        firstName: 'Alex',
        lastName: 'Chen',
        workStatus: 'DevOps Engineer at CloudTech',
        bio: 'Infrastructure specialist with expertise in cloud platforms and automation.',
        funFact: 'I\'ve climbed 3 different mountains.'
      }
    ];

    console.log('Creating sample users...');
    for (const user of users) {
      const passwordHash = await bcrypt.hash(user.password, 12);
      await new Promise((resolve, reject) => {
        db.run(
          'INSERT OR IGNORE INTO users (id, email, password_hash, first_name, last_name, work_status, bio, fun_fact) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [user.id, user.email, passwordHash, user.firstName, user.lastName, user.workStatus, user.bio, user.funFact],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }

    // Create sample groups
    const groups = [
      {
        id: uuidv4(),
        name: 'SITER Fullstack Autumn 2025',
        description: 'Official group for SITER Academy Fullstack Development course students and alumni.',
        isPrivate: false,
        createdBy: users[0].id
      },
      {
        id: uuidv4(),
        name: 'Web Development Enthusiasts',
        description: 'A community for web developers to share knowledge and collaborate on projects.',
        isPrivate: false,
        createdBy: users[1].id
      },
      {
        id: uuidv4(),
        name: 'Design & UX Community',
        description: 'Group for designers and UX professionals to discuss trends and share work.',
        isPrivate: false,
        createdBy: users[2].id
      },
      {
        id: uuidv4(),
        name: 'Data Science Network',
        description: 'Community for data scientists and analysts to share insights and projects.',
        isPrivate: false,
        createdBy: users[3].id
      }
    ];

    console.log('Creating sample groups...');
    for (const group of groups) {
      await new Promise((resolve, reject) => {
        db.run(
          'INSERT OR IGNORE INTO groups (id, name, description, is_private, created_by) VALUES (?, ?, ?, ?, ?)',
          [group.id, group.name, group.description, group.isPrivate, group.createdBy],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }

    // Create sample topics
    const topics = [
      {
        id: uuidv4(),
        name: 'JavaScript & React',
        description: 'Discussions about JavaScript, React, and modern frontend development.',
        createdBy: users[0].id
      },
      {
        id: uuidv4(),
        name: 'Node.js & Backend',
        description: 'Backend development with Node.js, Express, and related technologies.',
        createdBy: users[1].id
      },
      {
        id: uuidv4(),
        name: 'UI/UX Design',
        description: 'User interface and user experience design principles and practices.',
        createdBy: users[2].id
      },
      {
        id: uuidv4(),
        name: 'Machine Learning',
        description: 'Machine learning algorithms, tools, and applications.',
        createdBy: users[3].id
      }
    ];

    console.log('Creating sample topics...');
    for (const topic of topics) {
      await new Promise((resolve, reject) => {
        db.run(
          'INSERT OR IGNORE INTO topics (id, name, description, created_by) VALUES (?, ?, ?, ?)',
          [topic.id, topic.name, topic.description, topic.createdBy],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }

    // Add users to groups
    console.log('Adding users to groups...');
    for (let i = 0; i < users.length; i++) {
      for (let j = 0; j < groups.length; j++) {
        const memberId = uuidv4();
        const role = i === 0 ? 'admin' : 'member';
        await new Promise((resolve, reject) => {
          db.run(
            'INSERT OR IGNORE INTO group_members (id, group_id, user_id, role) VALUES (?, ?, ?, ?)',
            [memberId, groups[j].id, users[i].id, role],
            (err) => {
              if (err) reject(err);
              else resolve();
            }
          );
        });
      }
    }

    // Subscribe users to topics
    console.log('Subscribing users to topics...');
    for (let i = 0; i < users.length; i++) {
      for (let j = 0; j < topics.length; j++) {
        const subscriptionId = uuidv4();
        await new Promise((resolve, reject) => {
          db.run(
            'INSERT OR IGNORE INTO topic_subscriptions (id, topic_id, user_id) VALUES (?, ?, ?)',
            [subscriptionId, topics[j].id, users[i].id],
            (err) => {
              if (err) reject(err);
              else resolve();
            }
          );
        });
      }
    }

    // Create sample events
    const events = [
      {
        id: uuidv4(),
        title: 'SITER Alumni Meetup 2025',
        description: 'Annual meetup for SITER Academy alumni to network and share experiences.',
        eventDate: '2025-03-15T18:00:00.000Z',
        location: 'Tech Hub Oslo',
        maxParticipants: 50,
        createdBy: users[0].id
      },
      {
        id: uuidv4(),
        title: 'Web Development Workshop',
        description: 'Hands-on workshop covering modern web development techniques and tools.',
        eventDate: '2025-02-20T14:00:00.000Z',
        location: 'Digital Innovation Center',
        maxParticipants: 25,
        createdBy: users[1].id
      },
      {
        id: uuidv4(),
        title: 'Design Thinking Session',
        description: 'Interactive session on design thinking methodology and user research.',
        eventDate: '2025-02-25T10:00:00.000Z',
        location: 'Creative Studio Oslo',
        maxParticipants: 20,
        createdBy: users[2].id
      }
    ];

    console.log('Creating sample events...');
    for (const event of events) {
      await new Promise((resolve, reject) => {
        db.run(
          'INSERT OR IGNORE INTO events (id, title, description, event_date, location, max_participants, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [event.id, event.title, event.description, event.eventDate, event.location, event.maxParticipants, event.createdBy],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }

    // Create event invitations
    console.log('Creating event invitations...');
    for (const event of events) {
      // Invite all groups to the event
      for (const group of groups) {
        const invitationId = uuidv4();
        await new Promise((resolve, reject) => {
          db.run(
            'INSERT OR IGNORE INTO event_invitations (id, event_id, target_type, target_id) VALUES (?, ?, ?, ?)',
            [invitationId, event.id, 'group', group.id],
            (err) => {
              if (err) reject(err);
              else resolve();
            }
          );
        });
      }
    }

    // Create sample posts
    const posts = [
      {
        id: uuidv4(),
        title: 'Welcome to SITER Fullstack Autumn 2025!',
        body: 'Hello everyone! Welcome to our official group. I\'m excited to connect with all of you and share our learning journey together. Let\'s make this an amazing experience!',
        authorId: users[0].id,
        targetType: 'group',
        targetId: groups[0].id
      },
      {
        id: uuidv4(),
        title: 'JavaScript Best Practices',
        body: 'Here are some JavaScript best practices I\'ve learned:\n\n1. Use `const` and `let` instead of `var`\n2. Prefer arrow functions for callbacks\n3. Use template literals for string interpolation\n4. Implement proper error handling\n\nWhat are your favorite JS tips?',
        authorId: users[1].id,
        targetType: 'topic',
        targetId: topics[0].id
      },
      {
        id: uuidv4(),
        title: 'Design System Guidelines',
        body: 'Creating a consistent design system is crucial for product success. Here are the key components:\n\n- Color palette\n- Typography scale\n- Component library\n- Spacing system\n- Icon set',
        authorId: users[2].id,
        targetType: 'topic',
        targetId: topics[2].id
      },
      {
        id: uuidv4(),
        title: 'Direct Message Test',
        body: 'Hi Jane! I wanted to discuss a potential collaboration on a project. Are you available for a call this week?',
        authorId: users[0].id,
        targetType: 'user',
        targetId: users[1].id
      }
    ];

    console.log('Creating sample posts...');
    for (const post of posts) {
      await new Promise((resolve, reject) => {
        db.run(
          'INSERT OR IGNORE INTO posts (id, title, body, author_id, target_type, target_id) VALUES (?, ?, ?, ?, ?, ?)',
          [post.id, post.title, post.body, post.authorId, post.targetType, post.targetId],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }

    // Create some replies
    const replies = [
      {
        id: uuidv4(),
        title: 'Re: Welcome to SITER Fullstack Autumn 2025!',
        body: 'Thanks John! I\'m really looking forward to this course. The curriculum looks comprehensive.',
        authorId: users[1].id,
        parentPostId: posts[0].id,
        targetType: 'group',
        targetId: groups[0].id
      },
      {
        id: uuidv4(),
        title: 'Re: JavaScript Best Practices',
        body: 'Great tips! I would also add using async/await instead of promises for better readability.',
        authorId: users[2].id,
        parentPostId: posts[1].id,
        targetType: 'topic',
        targetId: topics[0].id
      }
    ];

    console.log('Creating sample replies...');
    for (const reply of replies) {
      await new Promise((resolve, reject) => {
        db.run(
          'INSERT OR IGNORE INTO posts (id, title, body, author_id, parent_post_id, target_type, target_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [reply.id, reply.title, reply.body, reply.authorId, reply.parentPostId, reply.targetType, reply.targetId],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }

    // Create some RSVPs
    console.log('Creating sample RSVPs...');
    for (const event of events) {
      for (let i = 0; i < Math.min(3, users.length); i++) {
        const rsvpId = uuidv4();
        const status = ['confirmed', 'pending', 'declined'][i];
        await new Promise((resolve, reject) => {
          db.run(
            'INSERT OR IGNORE INTO event_rsvps (id, event_id, user_id, status) VALUES (?, ?, ?, ?)',
            [rsvpId, event.id, users[i].id, status],
            (err) => {
              if (err) reject(err);
              else resolve();
            }
          );
        });
      }
    }

    console.log('Database seeding completed successfully!');
    console.log(`Created ${users.length} users, ${groups.length} groups, ${topics.length} topics, ${events.length} events, and ${posts.length + replies.length} posts`);

  } catch (error) {
    console.error('Error seeding database:', error);
    throw error;
  }
}

// Run seeding if this file is executed directly
if (require.main === module) {
  seedDatabase()
    .then(() => {
      console.log('Seeding completed. Exiting...');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Seeding failed:', error);
      process.exit(1);
    });
}

module.exports = { seedDatabase };
