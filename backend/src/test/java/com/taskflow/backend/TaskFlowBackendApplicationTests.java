package com.taskflow.backend;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.taskflow.backend.dto.AuthRequest;
import com.taskflow.backend.dto.SignupRequest;
import com.taskflow.backend.dto.TaskRequest;
import com.taskflow.backend.model.User;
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

    @Test
    @DisplayName("Context loads and initial seed data is present in database")
    void contextLoadsAndSeedDataExists() {
        assertThat(userRepository.findByEmail("priya@virtusa.com")).isPresent();
        assertThat(taskRepository.count()).isGreaterThanOrEqualTo(4);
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

        // Verify entity persistence in database
        assertThat(userRepository.findByEmail("john.doe@example.com")).isPresent();
    }

    @Test
    @DisplayName("2. User Login with valid credentials returns JWT")
    void testUserLoginSuccess() throws Exception {
        AuthRequest loginRequest = new AuthRequest("priya@virtusa.com", "password123");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.token").isString())
                .andExpect(jsonPath("$.user.name").value("Priya"));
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
    @DisplayName("4. Protected endpoint returns 401 Unauthorized when no JWT is provided")
    void testProtectedEndpointWithoutToken() throws Exception {
        mockMvc.perform(get("/api/tasks"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("5. Complete CRUD task workflow with JWT token")
    void testTaskCrudWithJwt() throws Exception {
        // Step A: Login as Priya to obtain JWT
        AuthRequest loginRequest = new AuthRequest("priya@virtusa.com", "password123");
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andReturn();

        String responseJson = loginResult.getResponse().getContentAsString();
        String token = objectMapper.readTree(responseJson).get("token").asText();
        assertThat(token).isNotBlank();

        // Step B: Get all tasks using JWT
        mockMvc.perform(get("/api/tasks")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());

        // Step C: Create a new task
        TaskRequest newTask = new TaskRequest("Test Task", "Integration testing description", "Pending");
        MvcResult createResult = mockMvc.perform(post("/api/tasks")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(newTask)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Test Task"))
                .andExpect(jsonPath("$.status").value("Pending"))
                .andReturn();

        Long createdId = objectMapper.readTree(createResult.getResponse().getContentAsString()).get("id").asLong();

        // Step D: Update the created task
        TaskRequest updateReq = new TaskRequest("Updated Task", "Updated description", "Completed");
        mockMvc.perform(put("/api/tasks/" + createdId)
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Updated Task"))
                .andExpect(jsonPath("$.status").value("Completed"));

        // Step E: Delete the task
        mockMvc.perform(delete("/api/tasks/" + createdId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }
}
