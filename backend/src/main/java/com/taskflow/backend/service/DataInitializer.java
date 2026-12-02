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

import java.time.LocalDate;

/**
 * DataInitializer executes on application startup.
 * Seeds initial demo user and tasks in the database with priorities,
 * categories, and due dates.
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

            User user = new User();
            user.setName("Priya");
            user.setEmail("priya@virtusa.com");
            user.setPassword(passwordEncoder.encode("password123"));
            user.setRole("ROLE_USER");
            User savedUser = userRepository.save(user);

            LocalDate today = LocalDate.now();
            taskRepository.save(new Task(
                    "Finish login page UI",
                    "Form validation and JWT session persistence",
                    "Completed",
                    "High",
                    "Work",
                    today.minusDays(1),
                    savedUser
            ));
            taskRepository.save(new Task(
                    "Connect tasks page to API",
                    "Integrate Spring Boot REST endpoints with Bearer auth",
                    "In Progress",
                    "High",
                    "Work",
                    today.plusDays(1),
                    savedUser
            ));
            taskRepository.save(new Task(
                    "Set up React project",
                    "Configure Vite, React Router, and modular CSS",
                    "Completed",
                    "Medium",
                    "Study",
                    today.minusDays(2),
                    savedUser
            ));
            taskRepository.save(new Task(
                    "Prepare team presentation",
                    "Architecture slides, H2 console walkthrough, and live demo",
                    "Pending",
                    "High",
                    "Study",
                    today.plusDays(3),
                    savedUser
            ));
            taskRepository.save(new Task(
                    "Review JPA entity mappings",
                    "Verify @ManyToOne relationship and Hibernate DDL logs",
                    "In Progress",
                    "Medium",
                    "Study",
                    today.plusDays(2),
                    savedUser
            ));
            taskRepository.save(new Task(
                    "Update project documentation",
                    "Verify README setup steps and API payload examples",
                    "Pending",
                    "Low",
                    "General",
                    today.plusDays(5),
                    savedUser
            ));

            logger.info("Demo data successfully seeded. Demo user: priya@virtusa.com / password123");
        } else {
            logger.info("Database already contains data. Skipping seeding.");
        }
    }
}
