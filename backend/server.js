// Import required modules
import { fileURLToPath } from 'url';
import express from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import mysql from 'mysql2';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import cookieParser from 'cookie-parser';
import sendEmail from './sendMail.js'

dotenv.config({ path: './programm.env' });

const app = express();
app.set('trust proxy', 1);

// Middlewares
app.use(cors({
  origin: 'http://localhost:5500',
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Global error handler middleware
app.use((err, req, res, next) => {
  console.error("Unexpected error:", err);
  res.status(500).send("حدث خطأ غير متوقع");
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const saltRounds = 10;

// JWT verification middleware
const jwtVerify = (req, res, next) => {
  const token = req.cookies.token;
  if (!token) {
    return res.status(301).json({
      redirect: '/login.html' 
    });
  }
  try {
    const decoded = jwt.verify(token, process.env.Secret_Key);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(301).redirect('/login.html');
  }
};
function getLocalTime(date) {
 const newDate = new Date(date);

const year = newDate.getFullYear();
const month = String(newDate.getMonth() + 1).padStart(2, '0');
const day = String(newDate.getDate()).padStart(2, '0');

const localDate = `${day}/${month}/${year}`;
return localDate;
}

// Create MySQL connection pool
const pool = mysql.createPool({
  host: 'machine Host',
  user: 'user',
  password: 'password',
  database: 'Al_Mutanabi',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Multer storage setup (memory storage)
const upload = multer({ storage: multer.memoryStorage() });

// Ensure upload directory exists
if (!fs.existsSync("./upload")) {
  fs.mkdirSync("./upload");
}

// Rate limiter for login attempts
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  keyGenerator: ipKeyGenerator,
  message: { message: 'محاولات تسجيل دخول كثيرة، يرجى المحاولة لاحقًا' }
});

// Route: Register new student
app.post("/register", upload.single('identifier'), (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name : null;
  const birthday = new Date(req.body.birthday);
  const grade = typeof req.body.grade === 'string' ? req.body.grade : null;
  const countrySelect = req.body.countrySelect;
  const telephone = String(countrySelect) + String(req.body.tel);
  const email = typeof req.body.email === 'string' ? req.body.email : null;
  const idNum = req.body['id-num'];
  const identifier = req.file;

  const maxSize = 5 * 1024 * 1024;
  const fileName = `${idNum}_${Date.now()}`;
  const allowedExtensions = ['.png', '.jpg', '.jpeg', '.pdf'];
  const ext = path.extname(identifier?.originalname || '').toLowerCase();

  res.set('Content-Type', 'text/plain');
  function convertGrade(input) {
  // Normalize input to lowercase and trim spaces for easier matching
  const normalized = input.toLowerCase().trim();

  // Map input to Arabic equivalent grades
  const map = {
    '1st secondary': 'أول متوسط',
    '4th preparotry': 'رابع إعدادي',
    '1st primary': 'أول ابتدائي',
  };

  // Return mapped value or undefined if not found
  return map[normalized] ?? undefined;
}

  if (!identifier) {
    return res.status(400).send("يرجى رفع ملف الهوية");
  }

  if (!name || !birthday || !convertGrade(grade) || !countrySelect || !telephone || !email || !idNum) {
    return res.status(400).send('جميع الحقول مطلوبة');
  }

  if (!allowedExtensions.includes(ext)) {
    return res.status(400).send('صيغة الملف غير مدعومة');
  }

  if (identifier.size > maxSize) {
    return res.status(400).send('حجم الملف أكبر من المسموح به');
  }

  const filePath = path.join(__dirname, 'upload', fileName + ext);

  // Save file to disk
  fs.writeFile(filePath, identifier.buffer, (error) => {
    if (error) {
      console.error(error);
      return res.status(500).send("فشل تحميل الملف، الرجاء المحاولة مجددًا");
    }

    // Insert data into database
    pool.execute(
      'INSERT INTO students(name, birthday, grade, telephone, email, ID) VALUES (?, ?, ?, ?, ?, ?)',
      [name, birthday, convertGrade(grade), telephone, email, fileName],
      (err) => {
        if (err) {
          console.error(err);
          fs.unlink(filePath, () => {});
          return res.status(500).send('حدث خطأ أثناء تسجيل البيانات');
        }
        res.status(200).send('تم إرسال طلبك بنجاح');
      }
    );
  });
});


// Route: Login
app.post('/login', loginLimiter, (req, res) => {
  const { username, password } = req.body;
  pool.execute('SELECT * FROM users WHERE username = ?', [username], (err, rows) => {
    if (err) {
      return res.status(500).json({ status: 'حدث خطأ أثناء التحقق من البيانات' });
    }

    if (rows.length === 0) {
      return res.status(401).json({ status: 'خطأ في اسم المستخدم أو كلمة المرور' });
    }

    const user = rows[0];
    bcrypt.compare(password, user.password_hash).then((result) => {
      if (result) {
        const token = jwt.sign({
          username: user.username,
          id: user.id,
          role: user.role
        }, process.env.Secret_Key, { expiresIn: '8h' });

        res.cookie('token', token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production', 
          sameSite: "strict",
          maxAge: 8 * 60 * 60 * 1000 // 8 hours
        });

        res.status(200).json({ redirectTo: '/main.html' });
      } else {
        res.status(401).json({ status: 'خطأ في اسم المستخدم أو كلمة المرور' });
      }
    });
  });
});


// Route: Create user (admin only)
app.post('/createUser', jwtVerify, (req, res) => {
  const user = req.user;
  if (user.role !== 'admin') {
    return res.status(403).json({ message: "أنت لا تملك الصلاحيات الكافية" });
  }

  const { role, username, name, password } = req.body;

  // Check if the username is already taken
  pool.execute('SELECT * FROM users WHERE username = ?', [username], (err, rows) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: "Internal server error" });
    }

    if (rows.length > 0) {
      return res.status(409).json({ message: "Username is already taken, please choose another" });
    }

    // If username is available, hash the password and create the user
    bcrypt.hash(password, saltRounds, (err, hash) => {
      if (err) {
        return res.status(500).json({ message: "Internal server error" });
      }

      pool.execute(
        "INSERT INTO users(name, username, password_hash, role) VALUES (?, ?, ?, ?)",
        [name, username, hash, role],
        (err) => {
          if (err) {
            console.error(err);
            return res.status(500).json({ message: "Internal server error" });
          }
          res.status(201).json({ message: "User created successfully" });
        }
      );
    });
  });
});


// Route: Delete user (admin only)
app.post('/deleteUser', jwtVerify, (req, res) => {
  const user = req.user;
  const { id } = req.body;

  if (user.role !== 'admin') {
    return res.status(403).json({ message: "أنت لا تملك الصلاحيات الكافية" });
  }

  pool.execute('DELETE FROM users WHERE id = ?', [id], (err) => {
    if (err) {
      return res.status(500).json({ message: 'حدث خطأ أثناء حذف المستخدم' });
    }
    res.status(200).json({ message: "تم حذف المستخدم بنجاح" });
  });
});

// Route: Update user (admin only)
app.post('/updateUser', jwtVerify, (req, res) => {
  const user = req.user;
  const { username, role, name, password, id } = req.body;

  if (user.role !== 'admin') {
    return res.status(403).json({ message: "أنت لا تملك الصلاحيات الكافية" });
  }

  bcrypt.hash(password, saltRounds, (err, hash) => {
    if (err) {
      return res.status(500).send("حدث خطأ في تشفير كلمة المرور");
    }

    pool.execute(
      'UPDATE users SET username = ?, name = ?, password_hash = ?, role = ? WHERE id = ?',
      [username, name, hash, role, id],
      (err) => {
        if (err) {
          return res.status(500).send("حدث خطأ أثناء تحديث البيانات");
        }
        res.status(200).send('تم تحديث البيانات بنجاح');
      }
    );
  });
});

    app.post('/readStudents', jwtVerify, (req, res) => {
      pool.query('Select * from students', (err ,rows, fields) => {
        if (err) {
          return res.status(500).send('حدث خطأ اثناء الاستعلام عن البيانات, الرجاء المحاولة مرة اخرى')
        }
        res.json(rows)
      })
    })
    app.post('/readUsers', jwtVerify, (req, res) => {
      pool.query('Select * from users', (err, rows, fields) => {
        if (err) {
          return res.status(500).json({
            "status": "حدث خطأ اثناء قراءة البيانات"
          })
        }
        res.status(200).json(rows)
      })
    })
    app.get('/file/:id', (req, res) => {
    const fileId = req.params.id;
    const uploadDir = path.join(__dirname, 'upload');

    fs.readdir(uploadDir, (err, files) => {
        if (err) {
          console.error(err);
          return res.status(500).send('حدث خطأ في السيرفر');
        }

        const matchedFile = files.find(f => f.startsWith(fileId) || f.includes(fileId));

        if (!matchedFile) {
          return res.status(404).send('الملف غير موجود');
        }

        const filePath = path.join(uploadDir, matchedFile);
        res.sendFile(filePath, (err) => {
          if (err) {
            console.error(err);
            res.status(500).send('فشل في إرسال الملف');
          }
        });
      });
    });


    app.post('/SetInterview', jwtVerify, async (req, res) => {
  let { intDate, studentName, studentEmail, ID } = req.body;
  intDate = new Date(intDate);
  try {
    await new Promise((resolve, reject) => {
      pool.execute(
        'UPDATE students SET interview = ?, status = ? WHERE ID = ?',
        [intDate, 'reviewed', ID],
        (err) => err ? reject(err) : resolve()
      );
    });
    console.log(intDate.toLocaleString('ar-IQ'))
    await sendEmail(studentEmail, getLocalTime(intDate), studentName);

    res.status(200).json({ message: 'تم تحديث موعد المقابلة وإرسال البريد بنجاح' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'حدث خطأ أثناء العملية', error: error.message });
  }
});


    app.post('/rejectStudent', jwtVerify,(req, res) => {
      const { id } = String(req.body);
      pool.execute('update students set status = ? where ID = ?', ['rejected', id], (err) => {
    if (err) {
      console.log(err)
      return res.status(500).json({ message: 'حدث خطأ' });
    }
    res.status(200).json({
      message: "تم تنفيذ العملية"
    })
  })
})
// Start server
app.listen(3000, '0.0.0.0', () => {
  console.log('Server is running on port 3000');
});