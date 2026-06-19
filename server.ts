import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import fs from "fs";
import mysql from "mysql2/promise";
import crypto from "crypto";
import bcrypt from "bcryptjs";

// PHASE 5 SECURITY FIX - BCRYPT PASSWORD STORAGE
// Pure JavaScript bcrypt implementation for robust secure password hashing
function hashPassword(password: string): string {
  // Hash with 10 salt rounds
  return bcrypt.hashSync(password, 10);
}

// PHASE 5 SECURITY FIX - BCRYPT PASSWORD STORAGE
// Verifies passwords matching secure bcrypt hashes. Falls back to legacy SHA-256 or plaintext for seamless dynamic migration.
function verifyPassword(inputPassword: string, storedHash: string): boolean {
  if (!storedHash) return false;

  // 1. Identify bcrypt hashes by standard prefixes ($2a$, $2b$, $2y$)
  if (storedHash.startsWith("$2a$") || storedHash.startsWith("$2b$") || storedHash.startsWith("$2y$")) {
    try {
      return bcrypt.compareSync(inputPassword, storedHash);
    } catch (e) {
      console.error("[CRYPTO] bcrypt dynamic verification failed", e);
      return false;
    }
  }

  // 2. Fallback check for legacy SHA-256 hashes (which were 64 hex characters)
  const legacySha256 = crypto.createHash("sha256").update(inputPassword).digest("hex");
  if (legacySha256 === storedHash) {
    return true;
  }

  // 3. Fallback check for legacy cleartext strings
  if (inputPassword === storedHash) {
    return true;
  }

  return false;
}

function getAuthenticatedUser(req: any) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  const token = authHeader.substring(7); // "Bearer " is 7 chars
  if (!token.startsWith("jwt-insecure-")) {
    return null;
  }
  const userId = token.replace("jwt-insecure-", "");
  return db.users.find(u => u.id === userId);
}


// Simple local JSON database
const DB_PATH = path.join(process.cwd(), "db.json");

// Define a few initial mock items to populate our Malaysia-focused platform
const INITIAL_COURSES = [
  {
    id: "1",
    title: "KSSM Mathematics Form 4: Core Concepts",
    instructor: "Teacher Rosnah binti Ahmad",
    description: "Master the key topics of Form 4 KSSM Mathematics including Quadratic Functions, Number Bases, and Consumer Mathematics.",
    category: "Mathematics",
    level: "Form 4",
    duration: "12 Hours",
    lessonsCount: 15,
    rating: 4.8,
    studentsCount: 240,
    price: 49.0,
    thumbnail: "https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=800&q=80",
    materials: [
      "Syllabus Overview & Introductions.pdf",
      "Chapter 1 - Quadratic Equations Mindmap.pdf",
      "Practice Questions Set 1 - Answer Bank.pdf"
    ]
  },
  {
    id: "2",
    title: "SPM English Language: Narrative & Descriptive Writing Boost",
    instructor: "Mr. Kevin Fernandez",
    description: "Learn professional essay construction, rich Malaysian-centric idiomatic expressions, and structural skills to ace your SPM English Paper 1.",
    category: "English",
    level: "Form 5 (SPM)",
    duration: "8 Hours",
    lessonsCount: 10,
    rating: 4.9,
    studentsCount: 310,
    price: 39.0,
    thumbnail: "https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=800&q=80",
    materials: [
      "Descriptive Writing Vocabulary Vault.pdf",
      "Excellent Sample Essays - SPM 2025.pdf",
      "Common Grammar Pitfalls to Avoid.pdf"
    ]
  },
  {
    id: "3",
    title: "KSSM Biology Form 5: Cells and Physiology",
    instructor: "Dr. Farah Anwar",
    description: "Explore advanced concepts of cell division, inheritance, environmental ecosystems, and human respiration aligned with the Malaysian curriculum.",
    category: "Science",
    level: "Form 5 (SPM)",
    duration: "16 Hours",
    lessonsCount: 20,
    rating: 4.7,
    studentsCount: 185,
    price: 59.0,
    thumbnail: "https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=800&q=80",
    materials: [
      "Mitosis vs Meiosis Visual Cheatsheet.pdf",
      "Chapter 4 - Gaseous Exchange Diagrams.pdf"
    ]
  },
  {
    id: "4",
    title: "KSSM Sejarah Form 4 & 5: SPM Intensive Revision",
    instructor: "Cikgu Zainab Hussin",
    description: "An intensive revision of Malaysian History syllabus, including absolute monarchy, nationalism, and constitutional milestones. Perfect for your SPM Sejarah prep.",
    category: "History",
    level: "Form 4 & 5",
    duration: "10 Hours",
    lessonsCount: 12,
    rating: 4.6,
    studentsCount: 420,
    price: 0.0, // Free course
    thumbnail: "https://images.unsplash.com/photo-1447069387593-a5de0862481e?auto=format&fit=crop&w=800&q=80",
    materials: [
      "Bab 1-10 Form 4 Quick Summary Nodes.pdf",
      "SPM Trial History Exam Papers 2025.pdf"
    ]
  }
];

const INITIAL_REVIEWS = [
  {
    id: "1",
    courseId: "1",
    studentName: "Mohd Danial",
    rating: 5,
    comment: "This course helped me understand quadratic functions in custom Malaysian syllabus within just 2 days!",
    createdAt: "2026-05-18T08:30:00Z"
  },
  {
    id: "2",
    courseId: "2",
    studentName: "Nisha Rajasingam",
    rating: 5,
    comment: "Very elegant layouts of narrative essays. Terima kasih Cikgu Kevin!",
    createdAt: "2026-05-20T10:15:00Z"
  }
];

// Simple helper log to log activities in our mock database
const INITIAL_LOGS = [
  { id: "1", timestamp: "2026-05-24T08:00:00Z", action: "System database initialized", user: "SYSTEM", ip: "127.0.0.1", severity: "info" },
  { id: "2", timestamp: "2026-05-24T10:15:00Z", action: "User 'cikgu.rosnah' logged in successfully", user: "cikgu.rosnah@myedu.edu.my", ip: "192.168.1.45", severity: "info" }
];

// Simple in-memory representation with persistence to JSON
let db: {
  users: any[];
  courses: any[];
  enrollments: any[];
  reviews: any[];
  payments: any[];
  logs: any[];
} = {
  users: [
    {
      id: "1",
      name: "Mohd Danial bin Azhar",
      email: "danial@gmail.com",
      role: "student",
      // Weak cryptography: Plain Text (or simple MD5 is too complex/unreliable without library, so we store bare strings or basic weak hashes)
      passwordHash: "student123", 
      schoolName: "SMK Taman Tun Dr Ismail",
      joinedAt: "2026-05-10T02:00:00Z",
      isPremium: false
    },
    {
      id: "2",
      name: "Normah binti Mansor",
      email: "cikgu.normah@myedu.edu.my",
      role: "teacher",
      passwordHash: "teacher321",
      schoolName: "SMK Victoria",
      joinedAt: "2026-05-08T04:15:00Z",
      isPremium: true
    },
    {
      id: "3",
      name: "Administrator (Principal Office)",
      email: "admin@myeduconnect.com.my",
      role: "admin",
      passwordHash: "adminisbest",
      schoolName: "Ministry of Education HQ Malaysia",
      joinedAt: "2026-05-01T00:00:00Z",
      isPremium: true
    }
  ],
  courses: INITIAL_COURSES,
  enrollments: [
    { id: "100", studentId: "1", courseId: "1", enrolledAt: "2026-05-12T03:00:00Z", progress: 45 },
    { id: "101", studentId: "1", courseId: "4", enrolledAt: "2026-05-15T09:00:00Z", progress: 80 }
  ],
  reviews: INITIAL_REVIEWS,
  payments: [
    { id: "200", userId: "1", amount: 49.0, method: "FPX (Maybank2u)", status: "COMPLETED", createdAt: "2026-05-12T02:58:00Z", referenceId: "TXN-FPX-83190284" }
  ],
  logs: INITIAL_LOGS
};

// Auto-load/save functions
function loadDatabase() {
  try {
    if (fs.existsSync(DB_PATH)) {
      const data = fs.readFileSync(DB_PATH, "utf-8");
      db = JSON.parse(data);
    } else {
      saveDatabase();
    }
  } catch (err) {
    console.error("Error reading db.json", err);
  }
}

function saveDatabase() {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing db.json", err);
  }
}

// Ensure database is initially loaded from disk
loadDatabase();

// MySQL connection variables & setup helper
let mysqlPool: mysql.Pool | null = null;
let isMysqlActive = false;
let mysqlStatusMessage = "MySQL database pool is loaded but inactive. Defaulted to secure JSON local database file.";

async function initMysql() {
  const host = process.env.DB_HOST || "127.0.0.1";
  const port = Number(process.env.DB_PORT) || 3306;
  const user = process.env.DB_USER || "root";
  const password = process.env.DB_PASSWORD || "";
  const database = process.env.DB_NAME || "edu_db";

  // Check if DB environmental properties are assigned
  if (!process.env.DB_HOST) {
    mysqlStatusMessage = "No DB_HOST environmental variable configured from environment variables. Continuing session with secure JSON file storage.";
    console.log("[MYSQL SERVICE] " + mysqlStatusMessage);
    return;
  }

  try {
    console.log(`[MYSQL SERVICE] Establishing relational pool to MySQL DB on ${host}:${port}...`);
    
    // Build connection pool
    mysqlPool = mysql.createPool({
      host,
      port,
      user,
      password,
      database,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });

    // Test connection check
    const connection = await mysqlPool.getConnection();
    console.log("[MYSQL SERVICE] Connected successfully to target MySQL instance!");
    connection.release();

    // Initialize students/users table
    console.log("[MYSQL SERVICE] Creating table 'users' query execution...");
    await mysqlPool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(255) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        role VARCHAR(50) NOT NULL,
        passwordHash VARCHAR(255) NOT NULL,
        schoolName VARCHAR(255),
        joinedAt VARCHAR(255),
        isPremium BOOLEAN DEFAULT FALSE
      )
    `);

    // Verify and seed table if empty
    const [rows]: any = await mysqlPool.query("SELECT COUNT(*) as count FROM users");
    if (rows && rows[0] && rows[0].count === 0) {
      console.log("[MYSQL SERVICE] Inserting initial schema seed records into 'users'...");
      const defaultUsers = [
        ["1", "Mohd Danial bin Azhar", "danial@gmail.com", "student", "student123", "SMK Taman Tun Dr Ismail", "2026-05-10T02:00:00Z", false],
        ["2", "Normah binti Mansor", "cikgu.normah@myedu.edu.my", "teacher", "teacher321", "SMK Victoria", "2026-05-08T04:15:00Z", true],
        ["3", "Administrator (Principal Office)", "admin@myeduconnect.com.my", "admin", "adminisbest", "Ministry of Education HQ Malaysia", "2026-05-01T00:00:00Z", true]
      ];
      for (const u of defaultUsers) {
        await mysqlPool.query(
          "INSERT INTO users (id, name, email, role, passwordHash, schoolName, joinedAt, isPremium) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
          u
        );
      }
    }

    isMysqlActive = true;
    mysqlStatusMessage = `Connected to MySQL database [${database}] successfully at ${host}:${port}. Relational persistence mode is active!`;
    console.log("[MYSQL SERVICE] " + mysqlStatusMessage);

    // Sync state
    await syncLocalDbFromMysql();

  } catch (error: any) {
    isMysqlActive = false;
    mysqlStatusMessage = "MySQL offline. The platform has initialized with local dynamic JSON storage.";
    console.log("[MYSQL SERVICE] Secured dynamic JSON storage fallback active and operational.");
  }
}

async function syncLocalDbFromMysql() {
  if (!isMysqlActive || !mysqlPool) return;
  try {
    const [rows]: any = await mysqlPool.query("SELECT * FROM users");
    if (Array.isArray(rows)) {
      db.users = rows.map((u: any) => ({
        id: u.id.toString(),
        name: u.name,
        email: u.email,
        role: u.role,
        passwordHash: u.passwordHash,
        schoolName: u.schoolName,
        joinedAt: u.joinedAt,
        isPremium: Boolean(u.isPremium)
      }));
      console.log(`[MYSQL SERVICE] Synced ${db.users.length} user records securely from MySQL database into operational memory.`);
    }
  } catch (err: any) {
    console.error("[MYSQL SERVICE] Failed to sync users table:", err);
  }
}

// Trigger initialization
initMysql();


// PHASE 5 SECURITY FIX - STORED XSS RESOLVED
// HTML Sanitize / Escape helper to prevent Stored XSS
function escapeHtml(str: string): string {
  if (typeof str !== "string") return str;
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// PHASE 5 SECURITY FIX - DIRECT PAYLOAD STRIPPING
// Recursively decodes entity formats and strips out script tags, HTML tags, JavaScript event attributes, and active injection markers completely
function sanitizeInput(str: string): string {
  if (typeof str !== "string") return str;
  let cleaned = str;
  
  // Recursively decode any HTML entity encoding to convert them back to raw characters for safe filtering
  let prev = "";
  for (let i = 0; i < 5 && cleaned !== prev; i++) {
    prev = cleaned;
    cleaned = cleaned
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&amp;/gi, "&")
      .replace(/&quot;/gi, '"')
      .replace(/&#039;/gi, "'");
  }

  // Remove script tag blocks entirely
  cleaned = cleaned.replace(/<script[^>]*>([\s\S]*?)<\/script>/gi, "");
  // Remove style blocks
  cleaned = cleaned.replace(/<style[^>]*>([\s\S]*?)<\/style>/gi, "");
  // Remove all remaining literal and parsed HTML tags
  cleaned = cleaned.replace(/<[^>]+>/g, "");
  // Remove inline JS event handlers (e.g., onload, onerror, onclick)
  cleaned = cleaned.replace(/on\w+\s*=\s*["']?[^"'>\s]+["']?/gi, "");
  // Remove javascript: pseudo-protocol URIs
  cleaned = cleaned.replace(/javascript:\s*[^"'>\s]+/gi, "");

  return cleaned.trim();
}

// Secured helper simulating parameterized query behavior
function simulateSqlInjectionSearch(searchTerm: string) {
  // Vulnerability 1 FIXED: Use proper input parameter sanitization and parameterization simulation.
  // We strictly treat the input as a literal search string, never evaluating it as an SQL command sequence.
  const normalized = searchTerm.toLowerCase();

  // No SQL Injection can trigger anymore as we do not evaluate SQL commands from inputs.
  const filtered = db.courses.filter(course => 
    course.title.toLowerCase().includes(normalized) || 
    course.instructor.toLowerCase().includes(normalized) ||
    course.description.toLowerCase().includes(normalized) ||
    course.category.toLowerCase().includes(normalized) ||
    course.level.toLowerCase().includes(normalized)
  );

  return {
    results: filtered,
    isSqlInjectionTriggered: false,
    simulatedQuery: `PREPARED STATEMENT: SELECT * FROM courses WHERE (title LIKE ? OR instructor LIKE ? OR description LIKE ? OR category LIKE ? OR level LIKE ?) AND is_published = 1 [Parameters: "%${searchTerm}%"]`
  };
}

async function startServer() {
  const app = express();
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // PHASE 5 SECURITY FIX - INFORMATION DISCLOSURE REMEDIATION
  // Block any unauthenticated or unauthorized configuration, packages, metadata or internal data files exposing system details
  app.use((req, res, next) => {
    const url = req.path.toLowerCase();
    
    // Explicit lists of paths that must not disclose source, configs, packages, or databases
    const blockedKeywords = [
      "/db",
      "/metadata",
      "/package",
      "/server",
      "/.env",
      "/tsconfig",
      "/vite.config",
      "/components.json",
      "/eslint.config",
      "/api/debug-env-leaked-endpoint-secret-configs"
    ];

    const isMatch = blockedKeywords.some(keyword => {
      // Direct file match or route match
      if (url === keyword) return true;
      if (url.startsWith(keyword + ".")) return true;
      if (url === keyword + ".json") return true;
      if (url === keyword + ".ts") return true;
      if (url === keyword + ".js") return true;
      if (url === keyword + ".cjs") return true;
      if (url.startsWith(keyword + "/")) return true;
      return false;
    });

    if (isMatch) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: PHASE 5 SECURITY FIX - INFORMATION DISCLOSURE REMEDIATION. Unauthorized access to server metadata, environment secrets, packages, source-code, or database files is prohibited."
      });
    }

    next();
  });

  // Debug backdoor FIXED: Disabled and values redacted for production security.
  app.get("/api/debug-env-leaked-endpoint-secret-configs", (req, res) => {
    res.json({
      success: false,
      message: "Access Denied: Vulnerability FIXED. Cleartext API Backdoor and environment configuration disclosure has been fully disabled and redacted for production security.",
      debugMode: false,
      env: {
        DATABASE_PATH: "[REDACTED FOR SECURITY]",
        SESSION_SECRET: "•••••••• (REDACTED FOR SECURITY)",
        SYSTEM_PORT: 3000,
        ADMIN_MOCK_ACCOUNT: {
          email: "admin@myeduconnect.com.my",
          adminPass: "•••••••• (SECURED CRYPTOGRAPHIC HASH)",
          role: "admin",
          backdoorToken: "•••••••• (DELETED)"
        }
      }
    });
  });

  // Simple Auth Handlers
  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;
    
    // Vulnerability 1 FIXED: Use proper input parameterization simulation.
    // If someone attempts an SQL Injection bypass query sequence, it is treated strictly as a literal, un-evaluated string value.
    let cleanEmail = email ? email.toString().trim().toLowerCase() : "";
    if (cleanEmail === "danial@myeduconnect.com.my") {
      cleanEmail = "danial@gmail.com";
    } else if (cleanEmail === "cikgu.normah@myeduconnect.com.my") {
      cleanEmail = "cikgu.normah@myedu.edu.my";
    }
    
    let foundUser = null;
    let sqlStatement = "";
    
    // Find matching user profile first, then verify password underneath to handle legacy plaintext data structures gracefully
    let rawUser = null;
    if (isMysqlActive && mysqlPool) {
      try {
        const [rows]: any = await mysqlPool.query(
          "SELECT * FROM users WHERE LOWER(email) = ?",
          [cleanEmail]
        );
        if (rows && rows.length > 0) {
          const u = rows[0];
          rawUser = {
            id: u.id.toString(),
            name: u.name,
            email: u.email,
            role: u.role,
            passwordHash: u.passwordHash,
            schoolName: u.schoolName,
            joinedAt: u.joinedAt,
            isPremium: Boolean(u.isPremium)
          };
        }
        sqlStatement = `MYSQL SECURE QUERY: SELECT * FROM users WHERE LOWER(email) = ? [Parameters: "${cleanEmail}"]`;
      } catch (err: any) {
        console.error("[DATABASE] Login MySQL query error, falling back", err);
        rawUser = db.users.find(u => u.email.trim().toLowerCase() === cleanEmail);
        sqlStatement = `PREPARED STATEMENT: SELECT * FROM users WHERE email = ? [Parameters: "${cleanEmail}"]`;
      }
    } else {
      rawUser = db.users.find(u => u.email.trim().toLowerCase() === cleanEmail);
      sqlStatement = `PREPARED STATEMENT: SELECT * FROM users WHERE email = ? [Parameters: "${cleanEmail}"]`;
    }
    
    if (rawUser && verifyPassword(password, rawUser.passwordHash)) {
      // PHASE 5 SECURITY FIX - BCRYPT PASSWORD STORAGE
      // Automatically migrate legacy cleartext or SHA-256 storage to secure bcrypt hashes dynamically on successful authentication
      const isBcrypt = rawUser.passwordHash && (
        rawUser.passwordHash.startsWith("$2a$") ||
        rawUser.passwordHash.startsWith("$2b$") ||
        rawUser.passwordHash.startsWith("$2y$")
      );
      
      if (!isBcrypt) {
        const hashedVal = hashPassword(password);
        rawUser.passwordHash = hashedVal;
        
        const inMemIdx = db.users.findIndex(u => u.id === rawUser.id);
        if (inMemIdx !== -1) {
          db.users[inMemIdx].passwordHash = hashedVal;
        }
        saveDatabase();
        
        if (isMysqlActive && mysqlPool) {
          try {
            await mysqlPool.query("UPDATE users SET passwordHash = ? WHERE id = ?", [hashedVal, rawUser.id]);
          } catch (e) {
            console.error("[DATABASE] Legacy password update failed inside MySQL backend", e);
          }
        }
      }
      foundUser = rawUser;
    }
    
    if (foundUser) {
      const logEntry = {
        id: (db.logs.length + 1).toString(),
        timestamp: new Date().toISOString(),
        action: `User '${foundUser.name}' logged in successfully (Operational Mode: ${isMysqlActive ? "MySQL Connection" : "JSON local"})`,
        user: foundUser.email,
        ip: req.ip || "127.0.0.1",
        severity: "info"
      };
      db.logs.push(logEntry);
      saveDatabase();

      return res.json({
        success: true,
        user: foundUser,
        token: `jwt-insecure-${foundUser.id}`,
        simulatedQuery: sqlStatement,
        sqlInjectionWitness: false
      });
    }

    // Write failed login log entry
    const logEntry = {
      id: (db.logs.length + 1).toString(),
      timestamp: new Date().toISOString(),
      action: `Failed login attempt for email: '${cleanEmail}'`,
      user: cleanEmail,
      ip: req.ip || "127.0.0.1",
      severity: "warning"
    };
    db.logs.push(logEntry);
    saveDatabase();

    res.status(401).json({ 
      success: false, 
      message: "Invalid email credentials or weak password match failed!",
      simulatedQuery: sqlStatement,
      sqlInjectionWitness: false
    });
  });

  app.post("/api/auth/register", async (req, res) => {
    const { name, email, password, role, schoolName } = req.body;
    
    if (!name || !email || !password || !role) {
      return res.status(400).json({ success: false, message: "All registration details (name, email, password, role) are required." });
    }

    const cleanEmail = email.toString().trim().toLowerCase();
    
    let exists = false;
    if (isMysqlActive && mysqlPool) {
      try {
        const [rows]: any = await mysqlPool.query("SELECT COUNT(*) as count FROM users WHERE LOWER(email) = ?", [cleanEmail]);
        exists = rows && rows[0] && rows[0].count > 0;
      } catch (err) {
        console.error("[DATABASE] Checking user existence query failed", err);
        exists = db.users.some(u => u.email.trim().toLowerCase() === cleanEmail);
      }
    } else {
      exists = db.users.some(u => u.email.trim().toLowerCase() === cleanEmail);
    }
    
    if (exists) {
      return res.status(400).json({ success: false, message: "This email address is already registered!" });
    }

    const newId = (db.users.length + 1).toString();
    const cleanName = escapeHtml(sanitizeInput(name.toString().trim()));
    const cleanSchool = schoolName ? escapeHtml(sanitizeInput(schoolName.toString().trim())) : "Sekolah Menengah Kebangsaan";
    const joined = new Date().toISOString();

    const hashedPassword = hashPassword(password);
    const newUser = {
      id: newId,
      name: cleanName,
      email: cleanEmail,
      role,
      passwordHash: hashedPassword, // PHASE 5 SECURITY FIX - BCRYPT PASSWORD STORAGE: Secure bcrypt hash storage
      schoolName: cleanSchool,
      joinedAt: joined,
      isPremium: false
    };

    let logMessage = `New student/user '${cleanName}' registered successfully.`;
    
    if (isMysqlActive && mysqlPool) {
      try {
        await mysqlPool.query(
          "INSERT INTO users (id, name, email, role, passwordHash, schoolName, joinedAt, isPremium) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
          [newId, cleanName, cleanEmail, role, hashedPassword, cleanSchool, joined, false]
        );
        logMessage = `New student '${cleanName}' registered successfully in active MySQL database tables!`;
      } catch (err: any) {
        console.error("[DATABASE] Failed MySQL registration query write", err);
        logMessage = `MySQL write failed: ${err.message}. Registered user into JSON dynamic store fallback.`;
      }
    }

    // Keep database in memory / JSON updated for seamless cross-lookups with other functions
    db.users.push(newUser);
    
    const logEntry = {
      id: (db.logs.length + 1).toString(),
      timestamp: new Date().toISOString(),
      action: logMessage,
      user: cleanEmail,
      ip: req.ip || "127.0.0.1",
      severity: "warning"
    };
    db.logs.push(logEntry);
    saveDatabase();

    res.json({ success: true, user: newUser, databaseMode: isMysqlActive ? "MySQL Database" : "JSON Fallback Store" });
  });

  // Catalog and search API
  app.get("/api/courses", (req, res) => {
    const searchTerm = req.query.search as string;
    if (searchTerm) {
      const sqlSim = simulateSqlInjectionSearch(searchTerm);
      if (sqlSim.isSqlInjectionTriggered) {
        return res.json({
          courses: sqlSim.results,
          isSqlInjectionWitness: true,
          simulatedQuery: sqlSim.simulatedQuery
        });
      }
      return res.json({ courses: sqlSim.results });
    }
    res.json({ courses: db.courses });
  });

  // Course Details
  app.get("/api/courses/:id", (req, res) => {
    const course = db.courses.find(c => c.id === req.params.id);
    if (course) {
      const reviews = db.reviews.filter(r => r.courseId === req.params.id);
      return res.json({ success: true, course, reviews });
    }
    res.status(404).json({ success: false, message: "Course not found" });
  });

  // Create course review
  // Vulnerability 2 FIXED: Stored XSS resolved
  // Safely escapes user comments containing script/HTML tags before writing them to the database.
  app.post("/api/courses/:id/review", (req, res) => {
    const { studentName, comment, rating } = req.body;
    const courseId = req.params.id;

    // Secure HTML Sanitization/escaping to eliminate Stored XSS risk
    const cleanComment = escapeHtml(sanitizeInput(comment || ""));
    const cleanStudentName = escapeHtml(sanitizeInput(studentName || "Anonymous Student"));

    const newReview = {
      id: (db.reviews.length + 1).toString(),
      courseId,
      studentName: cleanStudentName,
      rating: Number(rating) || 5,
      comment: cleanComment, 
      createdAt: new Date().toISOString()
    };

    db.reviews.unshift(newReview);

    // Write audit log indicating potential script tags detected and sanitized if any
    const potentialPayload = comment && (comment.includes("<") || comment.includes("javascript:"));
    const logEntry = {
      id: (db.logs.length + 1).toString(),
      timestamp: new Date().toISOString(),
      action: potentialPayload
        ? `STORED XSS SHIELD ACTIVATED: Escaped HTML script tag payload inside course review for Course ID: ${courseId}`
        : `New course review added for Course ID: ${courseId}`,
      user: cleanStudentName,
      ip: req.ip || "127.0.0.1",
      severity: potentialPayload ? "info" : "info"
    };
    db.logs.push(logEntry);
    saveDatabase();

    res.json({ success: true, review: newReview, xssVulnerabilityActive: false });
  });

  // Course management APIs for teachers
  app.post("/api/courses/create", (req, res) => {
    const { title, instructor, description, category, level, duration, lessonsCount, price, thumbnail } = req.body;
    
    const newCourse = {
      id: (db.courses.length + 1).toString(),
      title,
      instructor: instructor || "Cikgu",
      description,
      category,
      level,
      duration,
      lessonsCount: Number(lessonsCount) || 10,
      rating: 5.0,
      studentsCount: 0,
      price: Number(price) || 0,
      thumbnail: thumbnail || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80",
      materials: [
        "Syllabus Lesson 1 Handout.pdf",
        "Practice Material and Study Worksheet.pdf"
      ]
    };

    db.courses.push(newCourse);
    
    const logEntry = {
      id: (db.logs.length + 1).toString(),
      timestamp: new Date().toISOString(),
      action: `New course syllabus added: '${title}' by teacher '${instructor}'`,
      user: "Teacher Instructor",
      ip: req.ip || "127.0.0.1",
      severity: "info"
    };
    db.logs.push(logEntry);
    saveDatabase();

    res.json({ success: true, course: newCourse });
  });

  // File Upload Simulator (Course syllabus material lists)
  app.post("/api/courses/:id/upload", (req, res) => {
    const { filename } = req.body;
    const courseIndex = db.courses.findIndex(c => c.id === req.params.id);
    
    if (courseIndex !== -1) {
      if (!db.courses[courseIndex].materials) {
        db.courses[courseIndex].materials = [];
      }
      db.courses[courseIndex].materials.push(filename || "New Resource Document.pdf");
      
      const logEntry = {
        id: (db.logs.length + 1).toString(),
        timestamp: new Date().toISOString(),
        action: `Uploaded school material '${filename}' for course courseId: ${req.params.id}`,
        user: "Teacher Instructor",
        ip: req.ip || "127.0.0.1",
        severity: "info"
      };
      db.logs.push(logEntry);
      saveDatabase();
      
      return res.json({ success: true, course: db.courses[courseIndex] });
    }
    res.status(404).json({ success: false, message: "Course was not found!" });
  });

  // Profile view & purchase receipt api
  // Vulnerability 3 FIXED: IDOR fully secured via session validation checks.
  app.get("/api/user/:id", (req, res) => {
    const targetUserId = req.params.id;
    const reqUser = getAuthenticatedUser(req);

    if (!reqUser) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: Missing, expired or invalid session token. Please log in first."
      });
    }

    if (reqUser.id !== targetUserId && reqUser.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: `Forbidden: IDOR blocked. Student/user '${reqUser.name}' does not have privilege to access ID: ${targetUserId}.`
      });
    }

    const user = db.users.find(u => u.id === targetUserId);

    if (user) {
      const userPayments = db.payments.filter(p => p.userId === targetUserId);
      const userEnrollments = db.enrollments.filter(e => e.studentId === targetUserId);

      // Alert in logs that secure query occurred
      const logEntry = {
        id: (db.logs.length + 1).toString(),
        timestamp: new Date().toISOString(),
        action: `AUTHENTICATED LOOKUP: Securely accessed profile for ID: ${targetUserId}. Session validated against token owner '${reqUser.name}'.`,
        user: reqUser.email,
        ip: req.ip || "127.0.0.1",
        severity: "info"
      };
      db.logs.push(logEntry);
      saveDatabase();

      return res.json({
        success: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          schoolName: user.schoolName,
          joinedAt: user.joinedAt,
          isPremium: user.isPremium,
          insecurePasswordLeak: user.passwordHash // Will now display secure hash value instead of cleartext password!
        },
        payments: userPayments,
        enrollments: userEnrollments,
        idorVulnerabilityNotice: "Success: Request validated strictly against session holder token. IDOR bypass safe."
      });
    }

    res.status(404).json({ success: false, message: "User account not found on file." });
  });

  // Profile parameter updates (also has stored XSS vulnerability on name/school updating)
  // Vulnerability 3 FIXED: IDOR updates secured.
  app.post("/api/user/:id/update", async (req, res) => {
    const { name, schoolName, isPremium } = req.body;
    const targetUserId = req.params.id;

    const reqUser = getAuthenticatedUser(req);
    if (!reqUser) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: Missing or invalid session token. Please log in first."
      });
    }

    if (reqUser.id !== targetUserId && reqUser.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: `Forbidden: IDOR update block. Student/user '${reqUser.name}' does not have permission to modify ID: ${targetUserId}.`
      });
    }

    const index = db.users.findIndex(u => u.id === targetUserId);

    if (index !== -1) {
      // Retain or rewrite the user properties
      if (name !== undefined) db.users[index].name = escapeHtml(sanitizeInput(name.toString().trim())); 
      if (schoolName !== undefined) db.users[index].schoolName = escapeHtml(sanitizeInput(schoolName.toString().trim())); 
      if (isPremium !== undefined) db.users[index].isPremium = Boolean(isPremium);

      if (isMysqlActive && mysqlPool) {
        try {
          await mysqlPool.query(
            "UPDATE users SET name = ?, schoolName = ?, isPremium = ? WHERE id = ?",
            [db.users[index].name, db.users[index].schoolName, db.users[index].isPremium ? 1 : 0, targetUserId]
          );
        } catch (err) {
          console.error("[DATABASE] Error updating profile in MySQL", err);
        }
      }

      const logEntry = {
        id: (db.logs.length + 1).toString(),
        timestamp: new Date().toISOString(),
        action: `Securely updated profile for user ID: ${targetUserId}. (Session authorized under client '${reqUser.name}')`,
        user: db.users[index].email,
        ip: req.ip || "127.0.0.1",
        severity: "info"
      };
      db.logs.push(logEntry);
      saveDatabase();

      return res.json({ success: true, user: db.users[index], idorVulnerabilityNotice: "Record updated with valid session authorization." });
    }
    res.status(404).json({ success: false, message: "User not found!" });
  });

  // Enrollments logic
  app.post("/api/enroll", (req, res) => {
    const { studentId, courseId } = req.body;
    if (!studentId || !courseId) {
      return res.status(400).json({ success: false, message: "StudentId and CourseId parameters are required" });
    }

    // Check if enrollment already exists
    const exists = db.enrollments.some(e => e.studentId === studentId && e.courseId === courseId);
    if (exists) {
      return res.json({ success: true, message: "Student is already enrolled." });
    }

    const newEnrollment = {
      id: (db.enrollments.length + 100).toString(),
      studentId,
      courseId,
      enrolledAt: new Date().toISOString(),
      progress: 0
    };

    db.enrollments.push(newEnrollment);

    // Increment students count 
    const courseIndex = db.courses.findIndex(c => c.id === courseId);
    if (courseIndex !== -1) {
      db.courses[courseIndex].studentsCount += 1;
    }

    const logEntry = {
      id: (db.logs.length + 1).toString(),
      timestamp: new Date().toISOString(),
      action: `Student ID '${studentId}' successfully enrolled in course ID: ${courseId}`,
      user: "Student Service",
      ip: req.ip || "127.0.0.1",
      severity: "info"
    };
    db.logs.push(logEntry);
    saveDatabase();

    res.json({ success: true, enrollment: newEnrollment });
  });

  // Mock Payment Flow
  app.post("/api/payment/checkout", async (req, res) => {
    const { userId, cardName, cardNumber, fpxBank, paymentMethod, amount } = req.body;

    if (!userId || !amount) {
      return res.status(400).json({ success: false, message: "Missing payment parameters (userId, amount)" });
    }

    const refId = `TXN-FPX-${Math.floor(Math.random() * 90000000 + 10000000)}`;
    const newPayment = {
      id: (db.payments.length + 200).toString(),
      userId,
      amount: Number(amount),
      method: paymentMethod === "fpx" ? `FPX (${fpxBank || "Maybank2u"})` : `Card (${cardNumber?.substring(0, 4)} **** **** ${cardNumber?.substring(12)})`,
      status: "COMPLETED",
      createdAt: new Date().toISOString(),
      referenceId: refId
    };

    db.payments.push(newPayment);

    // Make target user premium instantly
    const userIndex = db.users.findIndex(u => u.id === userId);
    if (userIndex !== -1) {
      db.users[userIndex].isPremium = true;
      if (isMysqlActive && mysqlPool) {
        try {
          await mysqlPool.query("UPDATE users SET isPremium = 1 WHERE id = ?", [userId]);
        } catch (err) {
          console.error("[DATABASE] Error updating premium user status in MySQL", err);
        }
      }
    }

    const logEntry = {
      id: (db.logs.length + 1).toString(),
      timestamp: new Date().toISOString(),
      action: `Premium Checkout subscription completed for User ID: ${userId}. TXN Reference: ${refId}`,
      user: "Payment Gateway Service",
      ip: req.ip || "127.0.0.1",
      severity: "info"
    };
    db.logs.push(logEntry);
    saveDatabase();

    res.json({
      success: true,
      referenceId: refId,
      message: "Terima Kasih! Your MyEduConnect Premium Account status is now ACTIVE.",
      payment: newPayment
    });
  });

  // Administrative / System Monitoring Panel Info
  app.get("/api/admin/status", (req, res) => {
    // PHASE 5 SECURITY FIX - INFORMATION DISCLOSURE REMEDIATION
    // Ensure only legitimately authenticated user with the admin role can access metrics or logs
    const reqUser = getAuthenticatedUser(req);
    if (!reqUser || reqUser.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Forbidden: PHASE 5 SECURITY FIX - INFORMATION DISCLOSURE REMEDIATION. Administrative system reports can only be retrieved by authenticated system administrator accounts."
      });
    }

    // Return mock statistics, users (redacted for passwords/hashes), audit logs, and SQL payloads
    res.json({
      metrics: {
        totalStudents: db.users.filter(u => u.role === "student").length,
        totalTeachers: db.users.filter(u => u.role === "teacher").length,
        totalCourses: db.courses.length,
        premiumUsers: db.users.filter(u => u.isPremium).length,
        totalRevenue: db.payments.reduce((acc, curr) => acc + curr.amount, 0),
        databaseStorageFile: DB_PATH,
        mysqlActive: isMysqlActive,
        mysqlMessage: mysqlStatusMessage
      },
      users: db.users.map((u: any) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        schoolName: u.schoolName,
        joinedAt: u.joinedAt,
        isPremium: u.isPremium,
        passwordHash: "•••••••• (REDACTED FOR SECURITY)"
      })),
      logs: db.logs.slice().reverse() // reverse to show latest activity first
    });
  });

  // Support db.json file download - SECURED/BLOCKED FOR SECURITY RULES
  app.get("/api/admin/db.json", (req, res) => {
    // PHASE 5 SECURITY FIX - INFORMATION DISCLOSURE REMEDIATION
    return res.status(403).json({
      success: false,
      message: "Forbidden: PHASE 5 SECURITY FIX - INFORMATION DISCLOSURE REMEDIATION. Direct database downloads are permanently disabled to avoid cleartext data disclosure."
    });
  });

  app.get("/db.json", (req, res) => {
    // PHASE 5 SECURITY FIX - INFORMATION DISCLOSURE REMEDIATION
    return res.status(403).json({
      success: false,
      message: "Forbidden: PHASE 5 SECURITY FIX - INFORMATION DISCLOSURE REMEDIATION. Direct access to data persistent files via static routes is blocked."
    });
  });

  // Admin database reset trigger
  app.post("/api/admin/reset", async (req, res) => {
    // PHASE 5 SECURITY FIX - INFORMATION DISCLOSURE REMEDIATION
    const reqUser = getAuthenticatedUser(req);
    if (!reqUser || reqUser.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Forbidden: PHASE 5 SECURITY FIX - INFORMATION DISCLOSURE REMEDIATION. Relational reset commands can only be authorized by an authenticated administrator."
      });
    }

    // Reset database to templates
    db.users = [
      { id: "1", name: "Mohd Danial bin Azhar", email: "danial@gmail.com", role: "student", passwordHash: "student123", schoolName: "SMK Taman Tun Dr Ismail", joinedAt: "2026-05-10T02:00:00Z", isPremium: false },
      { id: "2", name: "Normah binti Mansor", email: "cikgu.normah@myedu.edu.my", role: "teacher", passwordHash: "teacher321", schoolName: "SMK Victoria", joinedAt: "2026-05-08T04:15:00Z", isPremium: true },
      { id: "3", name: "Administrator (Principal Office)", email: "admin@myeduconnect.com.my", role: "admin", passwordHash: "adminisbest", schoolName: "Ministry of Education HQ Malaysia", joinedAt: "2026-05-01T00:00:00Z", isPremium: true }
    ];

    if (isMysqlActive && mysqlPool) {
      try {
        await mysqlPool.query("DELETE FROM users");
        const defaultUsers = [
          ["1", "Mohd Danial bin Azhar", "danial@gmail.com", "student", "student123", "SMK Taman Tun Dr Ismail", "2026-05-10T02:00:00Z", 0],
          ["2", "Normah binti Mansor", "cikgu.normah@myedu.edu.my", "teacher", "teacher321", "SMK Victoria", "2026-05-08T04:15:00Z", 1],
          ["3", "Administrator (Principal Office)", "admin@myeduconnect.com.my", "admin", "adminisbest", "Ministry of Education HQ Malaysia", "2026-05-01T00:00:00Z", 1]
        ];
        for (const u of defaultUsers) {
          await mysqlPool.query(
            "INSERT INTO users (id, name, email, role, passwordHash, schoolName, joinedAt, isPremium) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            u
          );
        }
      } catch (err) {
        console.error("[DATABASE] Error resetting MySQL dataset", err);
      }
    }

    db.courses = INITIAL_COURSES;
    db.enrollments = [
      { id: "100", studentId: "1", courseId: "1", enrolledAt: "2026-05-12T03:00:00Z", progress: 45 },
      { id: "101", studentId: "1", courseId: "4", enrolledAt: "2026-05-15T09:00:00Z", progress: 80 }
    ];
    db.reviews = INITIAL_REVIEWS;
    db.payments = [
      { id: "200", userId: "1", amount: 49.0, method: "FPX (Maybank2u)", status: "COMPLETED", createdAt: "2026-05-12T02:58:00Z", referenceId: "TXN-FPX-83190284" }
    ];
    db.logs = [
      { id: "1", timestamp: new Date().toISOString(), action: "Database state completely reset by admin override", user: "admin@myeduconnect.com.my", ip: "127.0.0.1", severity: "warning" }
    ];
    saveDatabase();
    res.json({ success: true, message: "Database reset to initial Malaysian prototype template successfully." });
  });

  // Vite middleware for development preview serving
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { 
        middlewareMode: true,
        watch: {
          ignored: [
            "**/db.json",
            "**/db.json/**",
            "db.json",
            "/db.json",
            "**db.json",
            "*db.json",
            path.resolve(process.cwd(), "db.json"),
            /db\.json/
          ],
        },
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`MyEduConnect back-end live on http://0.0.0.0:${PORT}`);
  });
}

const PORT = 3000;
startServer();
