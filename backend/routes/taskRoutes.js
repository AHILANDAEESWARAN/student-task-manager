const express = require('express');
const router = express.Router();
const {
  getTasks,
  getStats,
  getTaskById,
  createTask,
  updateTask,
  toggleTaskStatus,
  deleteTask
} = require('../controllers/taskController');
const { protect } = require('../middleware/authMiddleware');
const { validateObjectId } = require('../middleware/errorHandler');

// Apply JWT authentication protection to all task routes
router.use(protect);

// Task collection routes
router.get('/', getTasks);
router.get('/stats', getStats);
router.post('/', createTask);

// Individual task routes with ObjectId validation
router.get('/:id', validateObjectId('id'), getTaskById);
router.put('/:id', validateObjectId('id'), updateTask);
router.patch('/:id/status', validateObjectId('id'), toggleTaskStatus);
router.delete('/:id', validateObjectId('id'), deleteTask);

module.exports = router;
