const mongoose = require('mongoose');
const Task = require('../models/Task');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getUtcDayBounds = () => {
  const now = new Date();
  const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const endOfToday = new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000 - 1);
  const endOfWeek = new Date(startOfToday.getTime() + 7 * 24 * 60 * 60 * 1000 - 1);
  return { startOfToday, endOfToday, endOfWeek };
};

const sanitizeSubtasks = (rawSubtasks) => {
  if (!Array.isArray(rawSubtasks)) return [];
  return rawSubtasks
    .map((item) => {
      if (typeof item === 'string') {
        const title = item.trim().slice(0, 140);
        return title ? { title, completed: false } : null;
      }
      if (!item || typeof item.title !== 'string') return null;
      const title = item.title.trim().slice(0, 140);
      if (!title) return null;
      const subtask = { title, completed: Boolean(item.completed) };
      if (item._id && mongoose.Types.ObjectId.isValid(item._id)) {
        subtask._id = item._id;
      }
      return subtask;
    })
    .filter(Boolean)
    .slice(0, 30);
};

/**
 * @desc    Get all tasks for the logged-in student (with search, subject, view & filters)
 * @route   GET /api/tasks
 * @access  Private
 */
const getTasks = async (req, res, next) => {
  try {
    const { status, priority, subject, view, search, sortBy } = req.query;

    // Base query scoped strictly to authenticated user
    const query = { userId: req.user._id };

    // Upcoming view tabs
    const { startOfToday, endOfToday, endOfWeek } = getUtcDayBounds();
    if (view && view !== 'all') {
      if (view === 'pending') {
        query.status = 'Pending';
      } else if (view === 'completed') {
        query.status = 'Completed';
      } else if (view === 'overdue') {
        query.status = 'Pending';
        query.dueDate = { $ne: null, $lt: startOfToday };
      } else if (view === 'today') {
        query.status = 'Pending';
        query.dueDate = { $gte: startOfToday, $lte: endOfToday };
      } else if (view === 'week') {
        query.status = 'Pending';
        query.dueDate = { $gte: startOfToday, $lte: endOfWeek };
      }
    } else if (status && status !== 'All') {
      query.status = status;
    }

    // Filter by priority if provided
    if (priority && priority !== 'All') {
      query.priority = priority;
    }

    // Filter by subject if provided
    if (subject && subject !== 'All') {
      query.subject = subject;
    }

    // Search in title, description, and subject if provided
    if (search && search.trim() !== '') {
      const searchRegex = new RegExp(escapeRegex(search.trim()), 'i');
      query.$or = [
        { title: searchRegex },
        { description: searchRegex },
        { subject: searchRegex }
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
    } else if (sortBy === 'dueDate') {
      // Keep tasks without due dates at the bottom instead of sorting null first
      tasks.sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return new Date(b.createdAt) - new Date(a.createdAt);
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate) - new Date(b.dueDate);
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
 * @desc    Get dashboard statistics, tab counts, subjects & 7-day completion summary
 * @route   GET /api/tasks/stats
 * @access  Private
 */
const getStats = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { startOfToday, endOfToday, endOfWeek } = getUtcDayBounds();
    const sevenDaysAgo = new Date(startOfToday.getTime() - 6 * 24 * 60 * 60 * 1000);

    const [
      total,
      completed,
      pending,
      highPriority,
      overdue,
      dueToday,
      dueThisWeek,
      rawSubjects,
      weeklyCompletedDocs
    ] = await Promise.all([
      Task.countDocuments({ userId }),
      Task.countDocuments({ userId, status: 'Completed' }),
      Task.countDocuments({ userId, status: 'Pending' }),
      Task.countDocuments({ userId, priority: 'High', status: 'Pending' }),
      Task.countDocuments({ userId, status: 'Pending', dueDate: { $ne: null, $lt: startOfToday } }),
      Task.countDocuments({ userId, status: 'Pending', dueDate: { $gte: startOfToday, $lte: endOfToday } }),
      Task.countDocuments({ userId, status: 'Pending', dueDate: { $gte: startOfToday, $lte: endOfWeek } }),
      Task.distinct('subject', { userId, subject: { $ne: '' } }),
      Task.find({
        userId,
        status: 'Completed',
        completedAt: { $gte: sevenDaysAgo }
      }).select('completedAt')
    ]);

    const subjects = rawSubjects
      .filter((s) => typeof s === 'string' && s.trim() !== '')
      .sort((a, b) => a.localeCompare(b));

    // Build 7-day completion bucket array
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const buckets = new Map();
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(startOfToday.getTime() - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().slice(0, 10);
      const entry = {
        date: key,
        label: dayNames[d.getUTCDay()],
        count: 0
      };
      buckets.set(key, entry);
      days.push(entry);
    }

    let completedThisWeek = 0;
    weeklyCompletedDocs.forEach((doc) => {
      if (!doc.completedAt) return;
      const key = new Date(doc.completedAt).toISOString().slice(0, 10);
      const bucket = buckets.get(key);
      if (bucket) {
        bucket.count += 1;
        completedThisWeek += 1;
      }
    });

    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    res.status(200).json({
      success: true,
      stats: {
        total,
        completed,
        pending,
        highPriority,
        completionRate,
        counts: {
          all: total,
          pending,
          overdue,
          today: dueToday,
          week: dueThisWeek,
          completed
        },
        subjects,
        weekly: {
          completedThisWeek,
          days
        }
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
    const { title, description, subject, priority, status, dueDate, subtasks } = req.body;

    if (!title || title.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Task title is required.'
      });
    }

    const initialStatus = status || 'Pending';

    const task = await Task.create({
      userId: req.user._id,
      title: title.trim(),
      description: description ? description.trim() : '',
      subject: subject ? subject.trim().slice(0, 60) : '',
      priority: priority || 'Medium',
      status: initialStatus,
      dueDate: dueDate ? new Date(dueDate) : null,
      subtasks: sanitizeSubtasks(subtasks),
      completedAt: initialStatus === 'Completed' ? new Date() : null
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
    const { title, description, subject, priority, status, dueDate, subtasks } = req.body;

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
    if (subject !== undefined) task.subject = subject ? subject.trim().slice(0, 60) : '';
    if (priority !== undefined) task.priority = priority;
    if (dueDate !== undefined) task.dueDate = dueDate ? new Date(dueDate) : null;
    if (subtasks !== undefined) task.subtasks = sanitizeSubtasks(subtasks);

    if (status !== undefined && status !== task.status) {
      task.status = status;
      task.completedAt = status === 'Completed' ? new Date() : null;
    }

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

    const nextStatus = status || (task.status === 'Completed' ? 'Pending' : 'Completed');
    if (nextStatus !== task.status) {
      task.status = nextStatus;
      task.completedAt = nextStatus === 'Completed' ? new Date() : null;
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
 * @desc    Toggle a subtask's completed state
 * @route   PATCH /api/tasks/:id/subtasks/:subtaskId
 * @access  Private
 */
const toggleSubtask = async (req, res, next) => {
  try {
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

    const subtask = task.subtasks.id(req.params.subtaskId);
    if (!subtask) {
      return res.status(404).json({
        success: false,
        message: 'Subtask not found.'
      });
    }

    subtask.completed = !subtask.completed;
    await task.save();

    res.status(200).json({
      success: true,
      task
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Perform bulk action (complete, pending, delete) on selected tasks
 * @route   POST /api/tasks/bulk
 * @access  Private
 */
const bulkAction = async (req, res, next) => {
  try {
    const { ids, action } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please select at least one task.'
      });
    }

    const validIds = ids.filter((id) => mongoose.Types.ObjectId.isValid(id));
    if (validIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid task IDs provided.'
      });
    }

    const filter = {
      _id: { $in: validIds },
      userId: req.user._id
    };

    if (action === 'complete') {
      const result = await Task.updateMany(filter, {
        $set: { status: 'Completed', completedAt: new Date() }
      });
      return res.status(200).json({
        success: true,
        message: `${result.modifiedCount} task(s) marked as completed.`,
        affected: result.modifiedCount
      });
    }

    if (action === 'pending') {
      const result = await Task.updateMany(filter, {
        $set: { status: 'Pending', completedAt: null }
      });
      return res.status(200).json({
        success: true,
        message: `${result.modifiedCount} task(s) marked as pending.`,
        affected: result.modifiedCount
      });
    }

    if (action === 'delete') {
      const result = await Task.deleteMany(filter);
      return res.status(200).json({
        success: true,
        message: `${result.deletedCount} task(s) deleted.`,
        affected: result.deletedCount
      });
    }

    return res.status(400).json({
      success: false,
      message: 'Invalid bulk action. Use complete, pending, or delete.'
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
  toggleSubtask,
  bulkAction,
  deleteTask
};
