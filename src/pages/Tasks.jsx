import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import TaskItem from '../components/TaskItem';
import TaskForm from '../components/TaskForm';
import ConfirmModal from '../components/ConfirmModal';
import { getTasks, createTask, updateTask, deleteTask } from '../services/api';
import './Tasks.css';


export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');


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

  return (
    <div className="tasks-page">
      <Navbar />

      <main className="page-container">
        {/* Page Header */}
        <div className="tasks-header">
          <h1 className="tasks-title">Tasks</h1>
          <button
            type="button"
            className="add-task-btn"
            onClick={handleOpenCreateModal}
          >
            Add task
          </button>
        </div>

        {error && <div className="error-banner">{error}</div>}

        {/* Tasks Table */}
        <div className="tasks-card">
          {loading ? (
            <div className="loading-indicator">Loading tasks...</div>
          ) : tasks.length === 0 ? (
            <div className="empty-tasks-message">
              No tasks found. Click "Add task" to create your first task!
            </div>
          ) : (
            <div className="table-responsive">
              <table className="tasks-table">
                <thead>
                  <tr>
                    <th className="th-title">Title</th>
                    <th className="th-desc">Description</th>
                    <th className="th-status">Status</th>
                    <th className="th-actions">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map((task) => (
                    <TaskItem
                      key={task.id}
                      task={task}
                      onEdit={handleOpenEditModal}
                      onDelete={handleOpenDeleteModal}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Modal for Create / Edit */}
      <TaskForm
        isOpen={isFormOpen}
        onClose={handleCloseFormModal}
        onSubmit={handleFormSubmit}
        initialData={editingTask}
      />

      {/* Confirmation Modal for Delete */}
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

