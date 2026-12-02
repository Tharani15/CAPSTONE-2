package com.taskflow.backend.controller;

import com.taskflow.backend.dto.ApiResponse;
import com.taskflow.backend.dto.StatusUpdateRequest;
import com.taskflow.backend.dto.TaskRequest;
import com.taskflow.backend.dto.TaskResponse;
import com.taskflow.backend.dto.TaskStatsDto;
import com.taskflow.backend.service.TaskService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

/**
 * REST Controller for Task CRUD, Filtering, Status Updates, and Analytics.
 * All endpoints are secured with JWT authentication.
 */
@RestController
@RequestMapping("/api/tasks")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    /**
     * GET /api/tasks
     * Retrieve tasks from the database with optional status, priority, and search filters.
     */
    @GetMapping
    public ResponseEntity<List<TaskResponse>> getAllTasks(
            Principal principal,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String priority,
            @RequestParam(required = false) String search) {
        String email = principal != null ? principal.getName() : null;
        return ResponseEntity.ok(taskService.getTasks(email, status, priority, search));
    }

    /**
     * GET /api/tasks/stats
     * Retrieve computed task analytics summary for the Dashboard.
     */
    @GetMapping("/stats")
    public ResponseEntity<TaskStatsDto> getTaskStats(Principal principal) {
        String email = principal != null ? principal.getName() : null;
        return ResponseEntity.ok(taskService.getTaskStats(email));
    }

    /**
     * POST /api/tasks
     * Create and store a new task record in the database.
     */
    @PostMapping
    public ResponseEntity<?> createTask(@Valid @RequestBody TaskRequest request, Principal principal) {
        try {
            String email = principal != null ? principal.getName() : null;
            TaskResponse createdTask = taskService.createTask(request, email);
            return ResponseEntity.status(HttpStatus.CREATED).body(createdTask);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ApiResponse(false, e.getMessage()));
        }
    }

    /**
     * PUT /api/tasks/{id}
     * Update an existing task record in the database.
     */
    @PutMapping("/{id}")
    public ResponseEntity<?> updateTask(@PathVariable Long id, @RequestBody TaskRequest request) {
        try {
            TaskResponse updatedTask = taskService.updateTask(id, request);
            return ResponseEntity.ok(updatedTask);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new ApiResponse(false, e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ApiResponse(false, e.getMessage()));
        }
    }

    /**
     * PATCH /api/tasks/{id}/status
     * Toggle or update a task's status directly.
     */
    @PatchMapping("/{id}/status")
    public ResponseEntity<?> updateTaskStatus(@PathVariable Long id, @Valid @RequestBody StatusUpdateRequest request) {
        try {
            TaskResponse updatedTask = taskService.updateTaskStatus(id, request.getStatus());
            return ResponseEntity.ok(updatedTask);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new ApiResponse(false, e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ApiResponse(false, e.getMessage()));
        }
    }

    /**
     * DELETE /api/tasks/{id}
     * Delete a task record from the database.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse> deleteTask(@PathVariable Long id) {
        try {
            taskService.deleteTask(id);
            return ResponseEntity.ok(new ApiResponse(true, "Task deleted successfully"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new ApiResponse(false, e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ApiResponse(false, e.getMessage()));
        }
    }
}
