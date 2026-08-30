# 🎓 Student Task Manager

A full-stack web application designed for students to organize academic tasks, homework assignments, exams, and projects with real-time statistics, priority tagging, filtering, and secure JWT authentication.

Built with **HTML5**, **Vanilla CSS3**, **Vanilla JavaScript**, **Node.js**, **Express.js**, **Mongoose**, and **MongoDB Atlas**.

---

## 🌟 Key Features

* **Authentication & Security**:
  * Student registration and login with input validation.
  * Password hashing using **bcryptjs** (10 salt rounds).
  * Stateless **JSON Web Token (JWT)** authentication.
  * Passwords are automatically excluded from all query results (`select: false`).
  * Strict user data isolation — students can only access and modify their own tasks.
* **Student Dashboard**:
  * Personalized greeting with the student's name and avatar.
  * 4 dynamic stat counters: **Total Tasks**, **Completed Tasks**, **Pending Tasks**, and **High Priority Tasks**.
  * Real-time search by task title or description.
  * Filters for **Status** (*All*, *Pending*, *Completed*) and **Priority** (*All*, *High*, *Medium*, *Low*).
  * Task sorting by *Newest*, *Oldest*, or *Due Date*.
* **Task Management**:
  * Quick status toggle (check / uncheck) with visual completion states.
  * Priority badges (🔥 High, ⚡ Medium, 🌱 Low) and overdue date alerts.
  * Interactive modal dialogs for adding, editing, and deleting tasks.
  * Smooth toast notifications for real-time user feedback.

---

## 🏗️ Architecture & How It Works

```text
┌────────────────────────────────────────────────────────┐
│             FRONTEND (Client Browser)                 │
│  HTML5 + Modern Glassmorphic CSS3 + Vanilla JavaScript │
│  • index.html (Login)                                  │
│  • register.html (Registration)                        │
│  • dashboard.html (Task Dashboard)                     │
└───────────────────────────┬────────────────────────────┘
                            │ HTTP Requests (JSON + Bearer JWT)
                            ▼
┌────────────────────────────────────────────────────────┐
│             BACKEND (Node.js + Express.js)             │
│  • REST API Controllers (authController, taskController│
│  • JWT Auth Middleware (protects endpoints)            │
│  • Error Handler & ObjectId Validator                  │
└───────────────────────────┬────────────────────────────┘
                            │ Mongoose Queries & Schema Validation
                            ▼
┌────────────────────────────────────────────────────────┐
│          DATABASE (MongoDB Atlas Cloud Cluster)        │
│  • users Collection (name, email, hashed password)     │
│  • tasks Collection (userId ref, title, priority, etc) │
└────────────────────────────────────────────────────────┘
```

1. **Frontend**: Sends asynchronous `fetch` requests via `api.js` to the backend REST API. If the user is logged in, the JWT token stored in `localStorage` is attached in the `Authorization: Bearer <token>` header.
2. **Backend**: Express routes requests to the appropriate controllers. The `authMiddleware` verifies the JWT signature and attaches the authenticated student's MongoDB document to `req.user`.
3. **Database**: Mongoose models (`User`, `Task`) interact with MongoDB Atlas to perform CRUD operations, strictly filtering every task operation by `userId: req.user._id`.

---

## 📁 Project Structure

```text
stm/
├── backend/
│   ├── config/
│   │   └── db.js               # MongoDB connection configuration (Mongoose)
│   ├── controllers/
│   │   ├── authController.js   # User registration, login & profile logic
│   │   └── taskController.js   # Task CRUD, filters, search, status & stats
│   ├── middleware/
│   │   ├── authMiddleware.js   # JWT verification & route protection
│   │   └── errorHandler.js     # Centralized error handler & ObjectId validation
│   ├── models/
│   │   ├── User.js             # User Mongoose schema & bcrypt hooks
│   │   └── Task.js             # Task Mongoose schema & indexes
│   ├── routes/
│   │   ├── authRoutes.js       # /api/auth endpoints
│   │   └── taskRoutes.js       # /api/tasks endpoints
│   ├── .env                    # Environment variables (secret credentials)
│   ├── .env.example            # Template for environment variables
│   ├── server.js               # Express server entry point & static file hosting
│   ├── test-api.js             # Automated unit & schema test suite
│   └── package.json            # Backend dependencies & npm scripts
├── frontend/
│   ├── css/
│   │   └── styles.css          # Glassmorphism design system & animations
│   ├── js/
│   │   ├── api.js              # Fetch client wrapper with JWT handling & toasts
│   │   ├── auth.js             # Login and Registration form logic
│   │   └── dashboard.js        # Task state management, modals, and filters
│   ├── index.html              # Login page
│   ├── register.html           # Student registration page
│   └── dashboard.html          # Student task manager dashboard
├── .gitignore
└── README.md
```

---

## 🚀 Step-by-Step Setup Guide

### 1. Prerequisites
* [Node.js](https://nodejs.org/) (v16 or higher)
* A free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) account

---

### 2. MongoDB Atlas Configuration (Step-by-Step)

Follow these steps to set up your free MongoDB cloud database:

#### Step A: Create an Account & Cluster
1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) and sign up for a free account.
2. Click **Create** to build a new database.
3. Select the **M0 Free** shared cluster (Free tier).
4. Choose your nearest cloud provider and region, then click **Create Deployment**.

#### Step B: Create a Database User
1. Under **Security** in the left sidebar, click **Database Access**.
2. Click **Add New Database User**.
3. Choose **Password** Authentication:
   * **Username**: `admin` (or any username you prefer)
   * **Password**: Click *Autogenerate Secure Password* or create one (e.g. `StudentPass123!`).
   * *⚠️ Remember or copy this password!*
4. Under **Database User Privileges**, select **Read and write to any database**.
5. Click **Add User**.

#### Step C: Configure Network Access
1. Under **Security** in the left sidebar, click **Network Access**.
2. Click **Add IP Address**.
3. Click **Allow Access from Anywhere** (adds `0.0.0.0/0`).
4. Click **Confirm**. *(This ensures your backend can connect from your computer without IP blocking).*

#### Step D: Get Your Connection String
1. In the left sidebar, click **Database** (or Clusters).
2. Click the **Connect** button on your cluster.
3. Select **Drivers** (under *Connect to your application*).
4. Select **Node.js** as driver and version **5.5 or later**.
5. Copy the connection string. It will look like:
   ```text
   mongodb+srv://admin:<password>@cluster0.abcde.mongodb.net/?retryWrites=true&w=majority
   ```
6. Replace `<password>` with your database user password and specify the database name `student_task_manager`:
   ```text
   mongodb+srv://admin:StudentPass123!@cluster0.abcde.mongodb.net/student_task_manager?retryWrites=true&w=majority
   ```

---

### 3. Install Backend Dependencies

Open your terminal, navigate to the `backend` folder, and install packages:

```bash
cd backend
npm install
```

---

### 4. Configure `.env` File

Inside the `backend/` directory, create or edit the `.env` file:

```env
PORT=5000
NODE_ENV=development

# Paste your MongoDB Atlas connection string here:
MONGODB_URI=mongodb+srv://admin:StudentPass123!@cluster0.abcde.mongodb.net/student_task_manager?retryWrites=true&w=majority

# Secret key for JWT signing (use any long random string):
JWT_SECRET=super_secret_jwt_key_student_task_manager_2026
JWT_EXPIRE=30d
```

---

### 5. Start the Application

To start the server in development mode:

```bash
# Inside the backend folder:
npm run dev
# OR
npm start
```

You will see output in the terminal:
```text
🚀 Student Task Manager Server running on http://localhost:5000
✅ MongoDB Connected: cluster0-shard-00-00.abcde.mongodb.net (Database: student_task_manager)
```

---

### 6. Open the Application in Your Browser

Open your browser and navigate to:
👉 **[http://localhost:5000](http://localhost:5000)**

* **Register**: Go to [http://localhost:5000/register.html](http://localhost:5000/register.html) to create a new student account.
* **Login**: Sign in with your registered email and password on [http://localhost:5000/index.html](http://localhost:5000/index.html).
* **Dashboard**: Enjoy managing your tasks on [http://localhost:5000/dashboard.html](http://localhost:5000/dashboard.html).

---

## 📡 REST API Reference

All `/api/tasks` routes require an `Authorization: Bearer <token>` header.

### 1. Authentication Endpoints

#### Register Student
* **Method**: `POST`
* **URL**: `/api/auth/register`
* **Body**:
  ```json
  {
    "name": "Alex Johnson",
    "email": "alex@student.edu",
    "password": "Password123"
  }
  ```
* **Response (201 Created)**:
  ```json
  {
    "success": true,
    "message": "Registration successful!",
    "token": "eyJhbGciOiJIUzI1NiIsIn...",
    "user": {
      "_id": "66cefc1234567890abcdef01",
      "name": "Alex Johnson",
      "email": "alex@student.edu",
      "createdAt": "2026-08-29T16:00:00.000Z"
    }
  }
  ```

#### Login Student
* **Method**: `POST`
* **URL**: `/api/auth/login`
* **Body**:
  ```json
  {
    "email": "alex@student.edu",
    "password": "Password123"
  }
  ```
* **Response (200 OK)**: Returns JWT token and student profile.

#### Get Current Student Profile
* **Method**: `GET`
* **URL**: `/api/auth/me`
* **Headers**: `Authorization: Bearer <token>`
* **Response (200 OK)**: Returns current logged-in user object.

---

### 2. Task Endpoints

#### Get Tasks (with Search & Filters)
* **Method**: `GET`
* **URL**: `/api/tasks?status=Pending&priority=High&search=Calculus&sortBy=dueDate`
* **Response (200 OK)**:
  ```json
  {
    "success": true,
    "count": 1,
    "tasks": [
      {
        "_id": "66cefc1234567890abcdef02",
        "userId": "66cefc1234567890abcdef01",
        "title": "Calculus Assignment #4",
        "description": "Problems 12-28",
        "priority": "High",
        "status": "Pending",
        "dueDate": "2026-09-05T00:00:00.000Z",
        "createdAt": "2026-08-29T16:00:00.000Z"
      }
    ]
  }
  ```

#### Get Dashboard Statistics
* **Method**: `GET`
* **URL**: `/api/tasks/stats`
* **Response (200 OK)**:
  ```json
  {
    "success": true,
    "stats": {
      "total": 6,
      "completed": 2,
      "pending": 4,
      "highPriority": 1
    }
  }
  ```

#### Create Task
* **Method**: `POST`
* **URL**: `/api/tasks`
* **Body**:
  ```json
  {
    "title": "Physics Lab Report",
    "description": "Complete data analysis section",
    "priority": "Medium",
    "dueDate": "2026-09-03"
  }
  ```
* **Response (201 Created)**: Returns created task object.

#### Update Task
* **Method**: `PUT`
* **URL**: `/api/tasks/:id`
* **Body**: Any updated task fields (`title`, `description`, `priority`, `status`, `dueDate`).

#### Toggle Task Status
* **Method**: `PATCH`
* **URL**: `/api/tasks/:id/status`
* **Body (Optional)**: `{ "status": "Completed" }` (or omit to toggle).

#### Delete Task
* **Method**: `DELETE`
* **URL**: `/api/tasks/:id`
* **Response (200 OK)**: `{ "success": true, "message": "Task deleted successfully!" }`

---

## 🧪 Running Automated Tests

Run the built-in test suite to verify password hashing, JWT validation, Mongoose schemas, and server routing:

```bash
cd backend
npm test
```

---

## 🔒 Security Best Practices Implemented

1. **Password Hashing**: Passwords are never stored as plain text. The Mongoose `pre('save')` hook applies `bcryptjs` hashing with a work factor of 10.
2. **Password Redaction**: User schema sets `select: false` on the password field so passwords are never included in query results or responses.
3. **Stateless JWT Tokens**: Tokens expire in 30 days and are cryptographically signed using `JWT_SECRET`.
4. **Ownership Verification**: All task queries explicitly filter by `{ _id: taskId, userId: req.user._id }` preventing unauthorized access across accounts.
5. **MongoDB ObjectId Sanitization**: Every URL `:id` parameter is validated with `mongoose.Types.ObjectId.isValid` before querying.
6. **Environment Separation**: Sensitive credentials (`MONGODB_URI`, `JWT_SECRET`) are stored in `.env` and kept out of version control via `.gitignore`.
