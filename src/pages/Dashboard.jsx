import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import TaskForm from '../components/TaskForm';
import { getTasks, getTaskStats, createTask } from '../services/api';
import './Dashboard.css';

const getStatusClass = (status) => {
  const normalized = (status || 'Pending').toLowerCase();
  if (normalized === 'completed') return 'completed';
  if (normalized === 'in progress') return 'in-progress';
  return 'pending';
};

const getPriorityClass = (priority) => {
  const normalized = (priority || 'Medium').toLowerCase();
  if (normalized === 'high') return 'high';
  if (normalized === 'low') return 'low';
  return 'medium';
};

export default function Dashboard() {
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
    highPriority: 0,
    mediumPriority: 0,
    lowPriority: 0,
    overdue: 0,
    completionRate: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);

  const savedUser = localStorage.getItem('user');
  const user = savedUser ? JSON.parse(savedUser) : { name: 'User' };

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError('');
      const [tasksData, statsData] = await Promise.all([
        getTasks(),
        getTaskStats()
      ]);
      setTasks(tasksData);
      setStats(statsData);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleQuickCreate = async (formData) => {
    try {
      await createTask(formData);
      setIsQuickAddOpen(false);
      await loadDashboard();
    } catch (err) {
      alert(err.message || 'Failed to create task.');
    }
  };

  const recentTasks = tasks.slice(0, 5);
  const totalForBars = Math.max(stats.total, 1);

  return (
    <div className="dashboard-page">
      <Navbar />

      <main className="page-container">
        <div className="dashboard-header-row">
          <div className="dashboard-welcome">
            <h1 className="welcome-title">Welcome, {user.name}</h1>
            <p className="welcome-subtitle">
              Track your progress, priorities, and upcoming deadlines at a glance.
            </p>
          </div>
          <button
            type="button"
            className="dashboard-add-btn"
            onClick={() => setIsQuickAddOpen(true)}
          >
            + New task
          </button>
        </div>

        {error && <div className="error-banner">{error}</div>}

        {loading ? (
          <div className="loading-indicator">Loading your dashboard...</div>
        ) : (
          <>
            {/* 4 Summary Cards */}
            <div className="summary-cards-grid">
              <div className="summary-card">
                <div className="card-top-row">
                  <span className="card-label">Total tasks</span>
                  <span className="card-dot dot-total" />
                </div>
                <span className="card-value">{stats.total}</span>
                <span className="card-meta">
                  {stats.overdue > 0 ? `${stats.overdue} overdue` : 'On track'}
                </span>
              </div>

              <div className="summary-card">
                <div className="card-top-row">
                  <span className="card-label">Pending</span>
                  <span className="card-dot dot-pending" />
                </div>
                <span className="card-value">{stats.pending}</span>
                <span className="card-meta">Queued to start</span>
              </div>

              <div className="summary-card">
                <div className="card-top-row">
                  <span className="card-label">In Progress</span>
                  <span className="card-dot dot-progress" />
                </div>
                <span className="card-value">{stats.inProgress}</span>
                <span className="card-meta">Actively in flight</span>
              </div>

              <div className="summary-card">
                <div className="card-top-row">
                  <span className="card-label">Completed</span>
                  <span className="card-dot dot-completed" />
                </div>
                <span className="card-value">{stats.completed}</span>
                <span className="card-meta">{stats.completionRate}% completion rate</span>
              </div>
            </div>

            {/* Progress & Priority Analytics Strip */}
            <div className="analytics-grid">
              <div className="analytics-card">
                <div className="analytics-header">
                  <h2 className="analytics-title">Completion progress</h2>
                  <span className="analytics-highlight">{stats.completionRate}%</span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${stats.completionRate}%` }}
                  />
                </div>
                <p className="analytics-caption">
                  {stats.completed} of {stats.total} tasks completed
                  {stats.inProgress > 0 ? ` · ${stats.inProgress} in progress` : ''}
                </p>
              </div>

              <div className="analytics-card">
                <div className="analytics-header">
                  <h2 className="analytics-title">Priority breakdown</h2>
                  <span className="analytics-sublabel">{stats.total} total</span>
                </div>
                <div className="priority-bars">
                  <div className="priority-bar-row">
                    <span className="priority-bar-label">High</span>
                    <div className="mini-bar-track">
                      <div
                        className="mini-bar-fill high"
                        style={{ width: `${Math.round((stats.highPriority * 100) / totalForBars)}%` }}
                      />
                    </div>
                    <span className="priority-bar-count">{stats.highPriority}</span>
                  </div>
                  <div className="priority-bar-row">
                    <span className="priority-bar-label">Medium</span>
                    <div className="mini-bar-track">
                      <div
                        className="mini-bar-fill medium"
                        style={{ width: `${Math.round((stats.mediumPriority * 100) / totalForBars)}%` }}
                      />
                    </div>
                    <span className="priority-bar-count">{stats.mediumPriority}</span>
                  </div>
                  <div className="priority-bar-row">
                    <span className="priority-bar-label">Low</span>
                    <div className="mini-bar-track">
                      <div
                        className="mini-bar-fill low"
                        style={{ width: `${Math.round((stats.lowPriority * 100) / totalForBars)}%` }}
                      />
                    </div>
                    <span className="priority-bar-count">{stats.lowPriority}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Tasks Section */}
            <div className="recent-tasks-section">
              <div className="recent-tasks-header">
                <h2 className="recent-tasks-title">Recent tasks</h2>
                <Link to="/tasks" className="view-all-link">
                  View & manage all tasks →
                </Link>
              </div>

              <div className="recent-tasks-card">
                {recentTasks.length === 0 ? (
                  <div className="empty-tasks-message">
                    No tasks yet.{' '}
                    <button
                      type="button"
                      className="inline-create-link"
                      onClick={() => setIsQuickAddOpen(true)}
                    >
                      Create your first task
                    </button>
                    .
                  </div>
                ) : (
                  <ul className="recent-tasks-list">
                    {recentTasks.map((task) => (
                      <li key={task.id} className="recent-task-item">
                        <div className="recent-task-main">
                          <span className="task-title-text">{task.title}</span>
                          <div className="recent-task-meta">
                            {task.category && (
                              <span className="category-pill">{task.category}</span>
                            )}
                            {task.dueDate && (
                              <span className="recent-due-text">Due {task.dueDate}</span>
                            )}
                          </div>
                        </div>

                        <div className="recent-task-badges">
                          <span className={`priority-badge ${getPriorityClass(task.priority)}`}>
                            {task.priority || 'Medium'}
                          </span>
                          <span className={`status-badge ${getStatusClass(task.status)}`}>
                            {task.status}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </>
        )}
      </main>

      <TaskForm
        isOpen={isQuickAddOpen}
        onClose={() => setIsQuickAddOpen(false)}
        onSubmit={handleQuickCreate}
        initialData={null}
      />
    </div>
  );
}
