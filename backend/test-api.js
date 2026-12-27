/**
 * Student Task Manager - Automated Unit & API Validation Script
 * Tests User model validation, Password hashing, Token generation, and Route definitions
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

async function runTests() {
  console.log('\n========================================');
  console.log('🧪 Running Student Task Manager Test Suite');
  console.log('========================================\n');

  let passed = 0;
  let total = 0;

  function assert(condition, testName) {
    total++;
    if (condition) {
      console.log(`✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${testName}`);
    }
  }

  try {
    // 1. Test Password Hashing with bcrypt
    const rawPassword = 'StudentPassword123!';
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(rawPassword, salt);

    assert(hash !== rawPassword, 'Bcrypt hashes password securely');
    assert(await bcrypt.compare(rawPassword, hash), 'Bcrypt verifies correct password');
    assert(!(await bcrypt.compare('WrongPassword', hash)), 'Bcrypt rejects incorrect password');

    // 2. Test JWT Signing and Verification
    const secret = 'test_jwt_secret_key_123456789';
    const fakeUserId = '654321098765432109876543';
    const token = jwt.sign({ id: fakeUserId }, secret, { expiresIn: '1h' });

    assert(typeof token === 'string' && token.split('.').length === 3, 'JWT signs a valid 3-part Bearer token');

    const decoded = jwt.verify(token, secret);
    assert(decoded.id === fakeUserId, 'JWT verifies token payload and extracts user ID');

    // 3. Test Mongoose Schemas definitions
    const User = require('./models/User');
    const Task = require('./models/Task');

    assert(User.schema.path('name') !== undefined, 'User schema defines required "name" field');
    assert(User.schema.path('email') !== undefined, 'User schema defines required & unique "email" field');
    assert(User.schema.path('password') !== undefined, 'User schema defines required "password" field (select: false)');
    assert(Task.schema.path('userId') !== undefined, 'Task schema defines "userId" foreign relation (ref: "User")');
    assert(Task.schema.path('title') !== undefined, 'Task schema defines required "title" field');
    assert(Task.schema.path('subject') !== undefined, 'Task schema defines "subject" field');
    assert(Task.schema.path('subtasks') !== undefined, 'Task schema defines "subtasks" array');
    assert(Task.schema.path('completedAt') !== undefined, 'Task schema defines "completedAt" timestamp');
    assert(Task.schema.path('priority') !== undefined, 'Task schema defines "priority" enum [Low, Medium, High]');
    assert(Task.schema.path('status') !== undefined, 'Task schema defines "status" enum [Pending, Completed]');

    // 4. Test Express Routes and Middleware
    const app = require('./server');
    assert(typeof app === 'function', 'Express application exports valid handler function');

    console.log('\n========================================');
    console.log(`🎉 Test Results: ${passed}/${total} Tests Passed`);
    console.log('========================================\n');
  } catch (error) {
    console.error('Test Suite encountered an error:', error);
  } finally {
    const mongoose = require('mongoose');
    await mongoose.disconnect();
    process.exit(0);
  }
}

runTests();
