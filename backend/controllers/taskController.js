const Task = require('../models/Task');

/**
 * @desc    Get all tasks for the logged-in student (with search & filters)
 * @route   GET /api/tasks
 * @access  Private
 */
const getTasks = async (req, res, next) => {
  try {
    const { status, priority, search, sortBy } = req.query;

    // Base query scoped strictly to authenticated user
    const query = { userId: req.user._id };

    // Filter by status if provided
    if (status && status !== 'All') {
      query.status = status;
    }

    // Filter by priority if provided
    if (priority && priority !== 'All') {
      query.priority = priority;
    }

    // Search in title and description if provided
    if (search && search.trim() !== '') {
      const searchRegex = new RegExp(search.trim(), 'i');
      query.$or = [
        { title: searchRegex },
        { description: searchRegex }
      ];
    }

    // Sorting configuration
    let sortOptions = { createdAt: -1 }; // Default: newest first
    if (sortBy === 'dueDate') {
      sortOptions = { dueDate: 1, createdAt: -1 };
    } else if (sortBy === 'oldest') {
      sortOptions = { createdAt: 1 };
    }

    const tasks = await Task.find(query).sort(sortOptions);

    // Sort by severity (High -> Medium -> Low) rather than alphabetically
    if (sortBy === 'priority') {
      const priorityRank = { High: 0, Medium: 1, Low: 2 };
      tasks.sort((a, b) => {
        const rankDiff = (priorityRank[a.priority] ?? 3) - (priorityRank[b.priority] ?? 3);
        if (rankDiff !== 0) return rankDiff;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
    }

    res.status(200).json({
      success: true,
      count: tasks.length,
      tasks
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get dashboard statistics for the logged-in student
 * @route   GET /api/tasks/stats
 * @access  Private
 */
const getStats = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const [total, completed, pending, highPriority] = await Promise.all([
      Task.countDocuments({ userId }),
      Task.countDocuments({ userId, status: 'Completed' }),
      Task.countDocuments({ userId, status: 'Pending' }),
      Task.countDocuments({ userId, priority: 'High', status: 'Pending' })
    ]);

    res.status(200).json({
      success: true,
      stats: {
        total,
        completed,
        pending,
        highPriority
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single task by ID
 * @route   GET /api/tasks/:id
 * @access  Private
 */
const getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found or you do not have permission to view it.'
      });
    }

    res.status(200).json({
      success: true,
      task
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new task
 * @route   POST /api/tasks
 * @access  Private
 */
const createTask = async (req, res, next) => {
  try {
    const { title, description, priority, status, dueDate } = req.body;

    if (!title || title.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Task title is required.'
      });
    }

    const task = await Task.create({
      userId: req.user._id,
      title: title.trim(),
      description: description ? description.trim() : '',
      priority: priority || 'Medium',
      status: status || 'Pending',
      dueDate: dueDate ? new Date(dueDate) : null
    });

    res.status(201).json({
      success: true,
      message: 'Task created successfully!',
      task
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update an existing task
 * @route   PUT /api/tasks/:id
 * @access  Private
 */
const updateTask = async (req, res, next) => {
  try {
    const { title, description, priority, status, dueDate } = req.body;

    const task = await Task.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found or you do not have permission to edit it.'
      });
    }

    if (title !== undefined) {
      if (title.trim() === '') {
        return res.status(400).json({
          success: false,
          message: 'Task title cannot be empty.'
        });
      }
      task.title = title.trim();
    }

    if (description !== undefined) task.description = description.trim();
    if (priority !== undefined) task.priority = priority;
    if (status !== undefined) task.status = status;
    if (dueDate !== undefined) task.dueDate = dueDate ? new Date(dueDate) : null;

    await task.save();

    res.status(200).json({
      success: true,
      message: 'Task updated successfully!',
      task
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Toggle or update status of a task (Pending <-> Completed)
 * @route   PATCH /api/tasks/:id/status
 * @access  Private
 */
const toggleTaskStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    const task = await Task.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found or you do not have permission to update it.'
      });
    }

    if (status) {
      task.status = status;
    } else {
      task.status = task.status === 'Completed' ? 'Pending' : 'Completed';
    }

    await task.save();

    res.status(200).json({
      success: true,
      message: `Task marked as ${task.status}!`,
      task
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a task
 * @route   DELETE /api/tasks/:id
 * @access  Private
 */
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found or you do not have permission to delete it.'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Task deleted successfully!'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTasks,
  getStats,
  getTaskById,
  createTask,
  updateTask,
  toggleTaskStatus,
  deleteTask
};
