import { useState, useEffect, useRef, useMemo } from 'react';
import Navbar from '../components/Navbar';
import TaskItem from '../components/TaskItem';
import TaskForm from '../components/TaskForm';
import ConfirmModal from '../components/ConfirmModal';
import {
  getTasks,
  createTask,
  updateTask,
  updateTaskStatus,
  deleteTask
} from '../services/api';
import './Tasks.css';

const STATUS_TABS = ['All', 'Pending', 'In Progress', 'Completed'];
const PRIORITY_ORDER = { high: 1, medium: 2, low: 3 };

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filter & Search states
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const searchInputRef = useRef(null);

  // Modal states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingTask, setDeletingTask] = useState(null);

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getTasks();
      setTasks(data);
    } catch (err) {
      setError('Failed to fetch tasks. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const statusCounts = useMemo(() => {
    const counts = { All: tasks.length, Pending: 0, 'In Progress': 0, Completed: 0 };
    tasks.forEach((task) => {
      const normalized = (task.status || 'Pending').toLowerCase();
      if (normalized === 'completed') counts.Completed += 1;
      else if (normalized === 'in progress') counts['In Progress'] += 1;
      else counts.Pending += 1;
    });
    return counts;
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const matched = tasks.filter((task) => {
      const matchesStatus =
        statusFilter === 'All' ||
        (task.status || 'Pending').toLowerCase() === statusFilter.toLowerCase();

      const matchesPriority =
        priorityFilter === 'All' ||
        (task.priority || 'Medium').toLowerCase() === priorityFilter.toLowerCase();

      const matchesSearch =
        !query ||
        (task.title || '').toLowerCase().includes(query) ||
        (task.description || '').toLowerCase().includes(query) ||
        (task.category || '').toLowerCase().includes(query);

      return matchesStatus && matchesPriority && matchesSearch;
    });

    if (sortBy === 'priority') {
      return [...matched].sort(
        (a, b) =>
          (PRIORITY_ORDER[(a.priority || 'medium').toLowerCase()] || 2) -
          (PRIORITY_ORDER[(b.priority || 'medium').toLowerCase()] || 2)
      );
    }

    if (sortBy === 'dueDate') {
      return [...matched].sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
    }

    return matched;
  }, [tasks, statusFilter, priorityFilter, searchQuery, sortBy]);

  const handleOpenCreateModal = () => {
    setEditingTask(null);
    setIsFormOpen(true);
  };

  const handleOpenEditModal = (task) => {
    setEditingTask(task);
    setIsFormOpen(true);
  };

  const handleCloseFormModal = () => {
    setIsFormOpen(false);
    setEditingTask(null);
  };

  const handleFormSubmit = async (formData) => {
    try {
      if (editingTask) {
        const updated = await updateTask(editingTask.id, formData);
        setTasks((prevTasks) =>
          prevTasks.map((t) => (t.id === editingTask.id ? updated : t))
        );
      } else {
        const created = await createTask(formData);
        setTasks((prevTasks) => [created, ...prevTasks]);
      }
      handleCloseFormModal();
    } catch (err) {
      alert(err.message || 'Operation failed. Please try again.');
    }
  };

  const handleToggleStatus = async (task, nextStatus) => {
    try {
      const updated = await updateTaskStatus(task.id, nextStatus);
      setTasks((prevTasks) =>
        prevTasks.map((t) => (t.id === task.id ? updated : t))
      );
    } catch (err) {
      alert(err.message || 'Failed to update task status.');
    }
  };

  const handleOpenDeleteModal = (task) => {
    setDeletingTask(task);
    setIsDeleteModalOpen(true);
  };

  const handleCloseDeleteModal = () => {
    setIsDeleteModalOpen(false);
    setDeletingTask(null);
  };

  const handleConfirmDelete = async () => {
    if (!deletingTask) return;
    try {
      await deleteTask(deletingTask.id);
      setTasks((prevTasks) => prevTasks.filter((t) => t.id !== deletingTask.id));
      handleCloseDeleteModal();
    } catch (err) {
      alert(err.message || 'Failed to delete task.');
    }
  };

  const handleResetFilters = () => {
    setStatusFilter('All');
    setPriorityFilter('All');
    setSearchQuery('');
    setSortBy('newest');
    if (searchInputRef.current) searchInputRef.current.focus();
  };

  return (
    <div className="tasks-page">
      <Navbar />

      <main className="page-container">
        <div className="tasks-header">
          <div>
            <h1 className="tasks-title">Tasks</h1>
            <p className="tasks-subtitle">
              Click any status badge to cycle progress, or filter by priority and keyword.
            </p>
          </div>
          <button
            type="button"
            className="add-task-btn"
            onClick={handleOpenCreateModal}
          >
            + Add task
          </button>
        </div>

        {/* Status Filter Tabs & Search Controls */}
        <div className="tasks-toolbar">
          <div className="status-tabs" role="tablist" aria-label="Filter by status">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab}
                className={`status-tab-btn ${statusFilter === tab ? 'active' : ''}`}
                onClick={() => setStatusFilter(tab)}
              >
                <span>{tab}</span>
                <span className="tab-count">{statusCounts[tab]}</span>
              </button>
            ))}
          </div>

          <div className="toolbar-controls">
            <div className="search-input-wrap">
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, description, category..."
                className="toolbar-search-input"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="search-clear-btn"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                >
                  &times;
                </button>
              )}
            </div>

            <select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="toolbar-select"
            >
              <option value="All">All Priorities</option>
              <option value="High">High Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="Low">Low Priority</option>
            </select>

            <select
              aria-label="Sort tasks"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="toolbar-select"
            >
              <option value="newest">Sort: Newest</option>
              <option value="dueDate">Sort: Due Date</option>
              <option value="priority">Sort: Priority</option>
            </select>
          </div>
        </div>

        {error && <div className="error-banner">{error}</div>}

        <div className="tasks-card">
          {loading ? (
            <div className="loading-indicator">Loading tasks...</div>
          ) : tasks.length === 0 ? (
            <div className="empty-tasks-message">
              No tasks found. Click &ldquo;+ Add task&rdquo; to create your first task!
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="empty-tasks-message">
              No tasks match your current filters.{' '}
              <button
                type="button"
                className="reset-filters-link"
                onClick={handleResetFilters}
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="tasks-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Description</th>
                    <th>Priority</th>
                    <th>Due Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTasks.map((task) => (
                    <TaskItem
                      key={task.id}
                      task={task}
                      onEdit={handleOpenEditModal}
                      onDelete={handleOpenDeleteModal}
                      onToggleStatus={handleToggleStatus}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      <TaskForm
        isOpen={isFormOpen}
        onClose={handleCloseFormModal}
        onSubmit={handleFormSubmit}
        initialData={editingTask}
      />

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        title="Delete Task"
        message={
          deletingTask
            ? `Are you sure you want to delete "${deletingTask.title}"? This action cannot be undone.`
            : 'Are you sure you want to delete this task?'
        }
        onConfirm={handleConfirmDelete}
        onCancel={handleCloseDeleteModal}
      />
    </div>
  );
}
