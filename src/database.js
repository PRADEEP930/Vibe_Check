const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');
require('dotenv').config();

class Database {
  constructor() {
    this.dbPath = process.env.DB_PATH || './db/polls.db';
    this.init();
  }

  init() {
    // Ensure db directory exists
    const dbDir = path.dirname(this.dbPath);
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }

    this.db = new sqlite3.Database(this.dbPath, (err) => {
      if (err) {
        console.error('Error opening database:', err.message);
        process.exit(1);
      }
      console.log('Connected to SQLite database');
    });

    this.createTables();
  }

  createTables() {
    const initSQL = fs.readFileSync(path.join(__dirname, '../db/init.sql'), 'utf8');
    
    // Split SQL statements and execute one by one
    const statements = initSQL.split(';').filter(stmt => stmt.trim());
    
    const executeStatements = async () => {
      for (const stmt of statements) {
        try {
          await this.run(stmt + ';');
        } catch (err) {
          // Ignore "already exists" errors
          if (!err.message.includes('already exists')) {
            console.error('Error executing SQL:', err.message);
          }
        }
      }
      console.log('Database tables created/verified successfully');
    };

    executeStatements();
  }

  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ id: this.lastID, changes: this.changes });
        }
      });
    });
  }

  get(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, result) => {
        if (err) {
          reject(err);
        } else {
          resolve(result);
        }
      });
    });
  }

  all(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  close() {
    return new Promise((resolve, reject) => {
      this.db.close((err) => {
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      });
    });
  }
}

// Create a singleton instance
const db = new Database();

// Export the database instance
module.exports = db;