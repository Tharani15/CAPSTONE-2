import './TaskItem.css';

const NEXT_STATUS = {
  pending: 'In Progress',
  'in progress': 'Completed',
  completed: 'Pending'
};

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

const formatDueDate = (dueDate) => {
  if (!dueDate) return '—';
  const parsed = new Date(`${dueDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dueDate;
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

export default function TaskItem({ task, onEdit, onDelete, onToggleStatus }) {
  const statusClass = getStatusClass(task.status);
  const priorityClass = getPriorityClass(task.priority);
  const today = new Date().toISOString().split('T')[0];
  const isOverdue = Boolean(task.dueDate && task.dueDate < today && statusClass !== 'completed');

  const handleStatusClick = () => {
    if (!onToggleStatus) return;
    const nextStatus = NEXT_STATUS[(task.status || 'Pending').toLowerCase()] || 'Pending';
    onToggleStatus(task, nextStatus);
  };

  return (
    <tr className="task-row">
      <td className="task-cell title-cell">
        <div className="task-title-wrap">
          <span className={statusClass === 'completed' ? 'task-title-done' : ''}>
            {task.title}
          </span>
          {task.category && (
            <span className="category-pill">{task.category}</span>
          )}
        </div>
      </td>

      <td className="task-cell desc-cell">{task.description || '—'}</td>

      <td className="task-cell priority-cell">
        <span className={`priority-badge ${priorityClass}`}>
          {task.priority || 'Medium'}
        </span>
      </td>

      <td className="task-cell due-cell">
        <span className={`due-date-text ${isOverdue ? 'overdue' : ''}`}>
          {formatDueDate(task.dueDate)}
          {isOverdue && <span className="overdue-tag">Overdue</span>}
        </span>
      </td>

      <td className="task-cell status-cell">
        <button
          type="button"
          className={`status-badge status-toggle-btn ${statusClass}`}
          onClick={handleStatusClick}
          title="Click to cycle status"
        >
          {task.status}
        </button>
      </td>

      <td className="task-cell actions-cell">
        <button
          type="button"
          className="action-link edit-link"
          onClick={() => onEdit(task)}
        >
          Edit
        </button>
        <button
          type="button"
          className="action-link delete-link"
          onClick={() => onDelete(task)}
        >
          Delete
        </button>
      </td>
    </tr>
  );
}
