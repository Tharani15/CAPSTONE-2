package com.taskflow.backend.service;

import com.taskflow.backend.model.Task;
import com.taskflow.backend.model.User;
import com.taskflow.backend.repository.TaskRepository;
import com.taskflow.backend.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * DataInitializer executes on application startup.
 * Seeds initial demo user and tasks in the database to match the TaskFlow
 * frontend mock data.
 */
@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger logger = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;
    private final TaskRepository taskRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(UserRepository userRepository,
            TaskRepository taskRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.taskRepository = taskRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) throws Exception {
        if (userRepository.count() == 0) {
            logger.info("Database is empty. Seeding initial demo data...");

            // 1. Seed demo user (matches frontend mock user)
            User user = new User();
            user.setName("Priya");
            user.setEmail("priya@virtusa.com");
            user.setPassword(passwordEncoder.encode("password123"));
            user.setRole("ROLE_USER");
            User savedUser = userRepository.save(user);

            taskRepository.save(new Task("Finish login page UI", "Form and validation", "Pending", savedUser));
            taskRepository.save(new Task("Connect tasks page to API", "Replace mock data", "Pending", savedUser));
            taskRepository.save(new Task("Set up React project", "Vite and router", "Completed", savedUser));
            taskRepository.save(new Task("Prepare team presentation", "Slides and demo", "Pending", savedUser));

            logger.info("Demo data successfully seeded. Demo user: priya@virtusa.com / password123");
        } else {
            logger.info("Database already contains data. Skipping seeding.");
        }
    }
}
