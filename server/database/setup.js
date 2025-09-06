const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

// Ensure database directory exists
const dbDir = path.join(__dirname);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// Try to create database in a writable location
const dbPath = path.join(process.cwd(), 'alumni_network.db');

// Create database connection lazily
let db = null;

function getDatabase() {
  if (!db) {
    console.log('Database path:', dbPath);
    console.log('Directory exists:', fs.existsSync(dbDir));
    console.log('File exists:', fs.existsSync(dbPath));
    
    db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('Error opening database:', err);
      } else {
        console.log('Database opened successfully');
      }
    });
  }
  return db;
}

function initializeDatabase() {
  return new Promise((resolve, reject) => {
    const database = getDatabase();
    database.serialize(() => {
      // Users table
      database.run(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          email TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          first_name TEXT NOT NULL,
          last_name TEXT NOT NULL,
          profile_picture TEXT,
          work_status TEXT,
          bio TEXT,
          fun_fact TEXT,
          two_factor_secret TEXT,
          two_factor_enabled BOOLEAN DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Groups table
      database.run(`
        CREATE TABLE IF NOT EXISTS groups (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT,
          is_private BOOLEAN DEFAULT 0,
          created_by TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (created_by) REFERENCES users (id)
        )
      `);

      // Group members table
      database.run(`
        CREATE TABLE IF NOT EXISTS group_members (
          id TEXT PRIMARY KEY,
          group_id TEXT NOT NULL,
          user_id TEXT NOT NULL,
          role TEXT DEFAULT 'member',
          joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (group_id) REFERENCES groups (id),
          FOREIGN KEY (user_id) REFERENCES users (id),
          UNIQUE(group_id, user_id)
        )
      `);

      // Topics table
      database.run(`
        CREATE TABLE IF NOT EXISTS topics (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT,
          created_by TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (created_by) REFERENCES users (id)
        )
      `);

      // Topic subscriptions table
      database.run(`
        CREATE TABLE IF NOT EXISTS topic_subscriptions (
          id TEXT PRIMARY KEY,
          topic_id TEXT NOT NULL,
          user_id TEXT NOT NULL,
          subscribed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (topic_id) REFERENCES topics (id),
          FOREIGN KEY (user_id) REFERENCES users (id),
          UNIQUE(topic_id, user_id)
        )
      `);

      // Events table
      database.run(`
        CREATE TABLE IF NOT EXISTS events (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          description TEXT,
          event_date DATETIME NOT NULL,
          location TEXT,
          max_participants INTEGER,
          created_by TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (created_by) REFERENCES users (id)
        )
      `);

      // Event invitations table
      database.run(`
        CREATE TABLE IF NOT EXISTS event_invitations (
          id TEXT PRIMARY KEY,
          event_id TEXT NOT NULL,
          target_type TEXT NOT NULL CHECK (target_type IN ('user', 'group', 'topic')),
          target_id TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (event_id) REFERENCES events (id)
        )
      `);

      // Event RSVPs table
      database.run(`
        CREATE TABLE IF NOT EXISTS event_rsvps (
          id TEXT PRIMARY KEY,
          event_id TEXT NOT NULL,
          user_id TEXT NOT NULL,
          status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'declined')),
          rsvp_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (event_id) REFERENCES events (id),
          FOREIGN KEY (user_id) REFERENCES users (id),
          UNIQUE(event_id, user_id)
        )
      `);

      // Posts table
      database.run(`
        CREATE TABLE IF NOT EXISTS posts (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          body TEXT NOT NULL,
          author_id TEXT NOT NULL,
          parent_post_id TEXT,
          target_type TEXT NOT NULL CHECK (target_type IN ('user', 'group', 'topic', 'event')),
          target_id TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (author_id) REFERENCES users (id),
          FOREIGN KEY (parent_post_id) REFERENCES posts (id)
        )
      `);

      // User sessions table (for authentication)
      database.run(`
        CREATE TABLE IF NOT EXISTS user_sessions (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          token TEXT UNIQUE NOT NULL,
          expires_at DATETIME NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users (id)
        )
      `);

      // Create indexes for better performance
      database.run(`CREATE INDEX IF NOT EXISTS idx_posts_target ON posts(target_type, target_id)`);
      database.run(`CREATE INDEX IF NOT EXISTS idx_posts_author ON posts(author_id)`);
      database.run(`CREATE INDEX IF NOT EXISTS idx_posts_parent ON posts(parent_post_id)`);
      database.run(`CREATE INDEX IF NOT EXISTS idx_events_date ON events(event_date)`);
      database.run(`CREATE INDEX IF NOT EXISTS idx_group_members_group ON group_members(group_id)`);
      database.run(`CREATE INDEX IF NOT EXISTS idx_topic_subscriptions_topic ON topic_subscriptions(topic_id)`);
      database.run(`CREATE INDEX IF NOT EXISTS idx_user_sessions_token ON user_sessions(token)`);
      database.run(`CREATE INDEX IF NOT EXISTS idx_user_sessions_user ON user_sessions(user_id)`);

      database.run('PRAGMA foreign_keys = ON', (err) => {
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      });
    });
  });
}

function closeDatabase() {
  return new Promise((resolve, reject) => {
    if (db) {
      db.close((err) => {
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      });
    } else {
      resolve();
    }
  });
}

module.exports = {
  get db() { return getDatabase(); },
  initializeDatabase,
  closeDatabase
};

// If this file is run directly, initialize the database
if (require.main === module) {
  console.log('Setting up database...');
  initializeDatabase()
    .then(() => {
      console.log('Database setup completed successfully!');
      return closeDatabase();
    })
    .then(() => {
      console.log('Database connection closed.');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Database setup failed:', error);
      process.exit(1);
    });
}
