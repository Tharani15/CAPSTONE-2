package com.taskflow.backend;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.taskflow.backend.dto.AuthRequest;
import com.taskflow.backend.dto.SignupRequest;
import com.taskflow.backend.dto.StatusUpdateRequest;
import com.taskflow.backend.dto.TaskRequest;
import com.taskflow.backend.repository.TaskRepository;
import com.taskflow.backend.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class TaskFlowBackendApplicationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TaskRepository taskRepository;

    private String loginAndGetToken(String email, String password) throws Exception {
        AuthRequest loginRequest = new AuthRequest(email, password);
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andReturn();

        return objectMapper.readTree(loginResult.getResponse().getContentAsString())
                .get("token")
                .asText();
    }

    @Test
    @DisplayName("Context loads and initial seed data is present in database")
    void contextLoadsAndSeedDataExists() {
        assertThat(userRepository.findByEmail("priya@virtusa.com")).isPresent();
        assertThat(taskRepository.count()).isGreaterThanOrEqualTo(6);
    }

    @Test
    @DisplayName("1. User Signup with JWT generation and database persistence")
    void testUserSignup() throws Exception {
        SignupRequest signupRequest = new SignupRequest("John Doe", "john.doe@example.com", "secure123");

        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(signupRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.token").isString())
                .andExpect(jsonPath("$.user.email").value("john.doe@example.com"))
                .andExpect(jsonPath("$.user.name").value("John Doe"));

        assertThat(userRepository.findByEmail("john.doe@example.com")).isPresent();
    }

    @Test
    @DisplayName("2. User Login with valid credentials returns JWT and /api/auth/me returns profile")
    void testUserLoginAndProfileSuccess() throws Exception {
        String token = loginAndGetToken("priya@virtusa.com", "password123");
        assertThat(token).isNotBlank();

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("priya@virtusa.com"))
                .andExpect(jsonPath("$.name").value("Priya"))
                .andExpect(jsonPath("$.role").value("ROLE_USER"));
    }

    @Test
    @DisplayName("3. User Login with invalid credentials returns 401 Unauthorized")
    void testUserLoginInvalidCredentials() throws Exception {
        AuthRequest loginRequest = new AuthRequest("priya@virtusa.com", "wrongpassword");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    @DisplayName("4. Protected endpoints return 401 Unauthorized when no JWT is provided")
    void testProtectedEndpointsWithoutToken() throws Exception {
        mockMvc.perform(get("/api/tasks"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/tasks/stats"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("5. Complete CRUD, status patch, filtering, and stats workflow with JWT token")
    void testTaskCrudStatsAndFilteringWithJwt() throws Exception {
        String token = loginAndGetToken("priya@virtusa.com", "password123");

        // Create a new task with priority, category, and dueDate
        TaskRequest newTask = new TaskRequest(
                "Deploy JWT Backend",
                "Verify production config and tests",
                "Pending",
                "High",
                "Work",
                LocalDate.now().plusDays(4)
        );
        MvcResult createResult = mockMvc.perform(post("/api/tasks")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(newTask)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Deploy JWT Backend"))
                .andExpect(jsonPath("$.priority").value("High"))
                .andExpect(jsonPath("$.category").value("Work"))
                .andReturn();

        Long createdId = objectMapper.readTree(createResult.getResponse().getContentAsString()).get("id").asLong();

        // Filter tasks by priority and search query
        mockMvc.perform(get("/api/tasks")
                        .param("priority", "High")
                        .param("search", "Deploy")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(createdId));

        // Patch task status
        mockMvc.perform(patch("/api/tasks/" + createdId + "/status")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new StatusUpdateRequest("In Progress"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("In Progress"));

        // Fetch dashboard stats
        mockMvc.perform(get("/api/tasks/stats")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").isNumber())
                .andExpect(jsonPath("$.completionRate").isNumber())
                .andExpect(jsonPath("$.highPriority").isNumber());

        // Update the task
        TaskRequest updateReq = new TaskRequest(
                "Updated Task",
                "Updated description",
                "Completed",
                "Low",
                "Personal",
                LocalDate.now().plusDays(7)
        );
        mockMvc.perform(put("/api/tasks/" + createdId)
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Updated Task"))
                .andExpect(jsonPath("$.status").value("Completed"))
                .andExpect(jsonPath("$.priority").value("Low"))
                .andExpect(jsonPath("$.category").value("Personal"));

        // Delete the task
        mockMvc.perform(delete("/api/tasks/" + createdId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }
}
