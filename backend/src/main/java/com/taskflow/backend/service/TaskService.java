package com.taskflow.backend.service;

import com.taskflow.backend.dto.TaskRequest;
import com.taskflow.backend.dto.TaskResponse;
import com.taskflow.backend.dto.TaskStatsDto;
import com.taskflow.backend.model.Task;
import com.taskflow.backend.model.User;
import com.taskflow.backend.repository.TaskRepository;
import com.taskflow.backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

/**
 * Service for Task CRUD, filtering, status updates, and analytics statistics
 * via Spring Data JPA.
 */
@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final UserRepository userRepository;

    public TaskService(TaskRepository taskRepository, UserRepository userRepository) {
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
    }

    /**
     * Retrieve tasks for the authenticated user with optional status, priority, and search filters.
     */
    @Transactional(readOnly = true)
    public List<TaskResponse> getTasks(String email, String status, String priority, String search) {
        List<Task> baseTasks = loadUserTasks(email);

        return baseTasks.stream()
                .filter(task -> matchesFilter(task.getStatus(), status))
                .filter(task -> matchesFilter(task.getPriority(), priority))
                .filter(task -> matchesSearch(task, search))
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Compute aggregate task statistics from database records for the dashboard.
     */
    @Transactional(readOnly = true)
    public TaskStatsDto getTaskStats(String email) {
        List<Task> tasks = loadUserTasks(email);
        LocalDate today = LocalDate.now();

        long total = tasks.size();
        long pending = tasks.stream().filter(t -> "pending".equalsIgnoreCase(t.getStatus())).count();
        long inProgress = tasks.stream().filter(t -> "in progress".equalsIgnoreCase(t.getStatus())).count();
        long completed = tasks.stream().filter(t -> "completed".equalsIgnoreCase(t.getStatus())).count();
        long highPriority = tasks.stream().filter(t -> "high".equalsIgnoreCase(t.getPriority())).count();
        long mediumPriority = tasks.stream().filter(t -> "medium".equalsIgnoreCase(t.getPriority())).count();
        long lowPriority = tasks.stream().filter(t -> "low".equalsIgnoreCase(t.getPriority())).count();
        long overdue = tasks.stream()
                .filter(t -> t.getDueDate() != null
                        && t.getDueDate().isBefore(today)
                        && !"completed".equalsIgnoreCase(t.getStatus()))
                .count();

        int completionRate = total > 0 ? (int) Math.round((completed * 100.0) / total) : 0;

        return new TaskStatsDto(
                total, pending, inProgress, completed,
                highPriority, mediumPriority, lowPriority,
                overdue, completionRate
        );
    }

    /**
     * Create and store a new task record in the database.
     */
    @Transactional
    public TaskResponse createTask(TaskRequest request, String email) {
        User user = userRepository.findByEmail(email).orElse(null);

        Task task = new Task();
        task.setTitle(request.getTitle().trim());
        task.setDescription(request.getDescription() != null ? request.getDescription().trim() : "");
        task.setStatus(defaultIfBlank(request.getStatus(), "Pending"));
        task.setPriority(defaultIfBlank(request.getPriority(), "Medium"));
        task.setCategory(defaultIfBlank(request.getCategory(), "General"));
        task.setDueDate(request.getDueDate());
        task.setUser(user);

        Task savedTask = taskRepository.save(task);
        return mapToResponse(savedTask);
    }

    /**
     * Update an existing task record by ID.
     */
    @Transactional
    public TaskResponse updateTask(Long id, TaskRequest request) {
        Task task = taskRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Task not found with ID: " + id));

        if (request.getTitle() != null && !request.getTitle().isBlank()) {
            task.setTitle(request.getTitle().trim());
        }
        if (request.getDescription() != null) {
            task.setDescription(request.getDescription().trim());
        }
        if (request.getStatus() != null && !request.getStatus().isBlank()) {
            task.setStatus(request.getStatus().trim());
        }
        if (request.getPriority() != null && !request.getPriority().isBlank()) {
            task.setPriority(request.getPriority().trim());
        }
        if (request.getCategory() != null && !request.getCategory().isBlank()) {
            task.setCategory(request.getCategory().trim());
        }
        task.setDueDate(request.getDueDate());

        Task updatedTask = taskRepository.save(task);
        return mapToResponse(updatedTask);
    }

    /**
     * Quickly update only the status of an existing task.
     */
    @Transactional
    public TaskResponse updateTaskStatus(Long id, String status) {
        Task task = taskRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Task not found with ID: " + id));
        task.setStatus(status.trim());
        Task updatedTask = taskRepository.save(task);
        return mapToResponse(updatedTask);
    }

    /**
     * Delete a task record by ID.
     */
    @Transactional
    public void deleteTask(Long id) {
        if (!taskRepository.existsById(id)) {
            throw new IllegalArgumentException("Task not found with ID: " + id);
        }
        taskRepository.deleteById(id);
    }

    private List<Task> loadUserTasks(String email) {
        if (email != null) {
            User user = userRepository.findByEmail(email).orElse(null);
            if (user != null) {
                return taskRepository.findByUserOrderByIdDesc(user);
            }
        }
        return taskRepository.findAllByOrderByIdDesc();
    }

    private boolean matchesFilter(String actualValue, String filterValue) {
        if (filterValue == null || filterValue.isBlank() || "all".equalsIgnoreCase(filterValue)) {
            return true;
        }
        return actualValue != null && actualValue.equalsIgnoreCase(filterValue.trim());
    }

    private boolean matchesSearch(Task task, String search) {
        if (search == null || search.isBlank()) {
            return true;
        }
        String query = search.trim().toLowerCase(Locale.ROOT);
        boolean inTitle = task.getTitle() != null && task.getTitle().toLowerCase(Locale.ROOT).contains(query);
        boolean inDesc = task.getDescription() != null && task.getDescription().toLowerCase(Locale.ROOT).contains(query);
        boolean inCategory = task.getCategory() != null && task.getCategory().toLowerCase(Locale.ROOT).contains(query);
        return inTitle || inDesc || inCategory;
    }

    private String defaultIfBlank(String value, String fallback) {
        return (value != null && !value.isBlank()) ? value.trim() : fallback;
    }

    private TaskResponse mapToResponse(Task task) {
        return new TaskResponse(
                task.getId(),
                task.getTitle(),
                task.getDescription(),
                task.getStatus(),
                task.getPriority(),
                task.getCategory(),
                task.getDueDate(),
                task.getCreatedAt(),
                task.getUpdatedAt()
        );
    }
}
