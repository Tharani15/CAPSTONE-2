package com.taskflow.backend.service;

import com.taskflow.backend.dto.AuthRequest;
import com.taskflow.backend.dto.AuthResponse;
import com.taskflow.backend.dto.SignupRequest;
import com.taskflow.backend.dto.UserDto;
import com.taskflow.backend.model.User;
import com.taskflow.backend.repository.UserRepository;
import com.taskflow.backend.security.JwtUtils;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Service for handling User Signup and Login business logic with JWT.
 */
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtUtils jwtUtils;

    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager,
                       JwtUtils jwtUtils) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtUtils = jwtUtils;
    }

    /**
     * Register a new user in the database and return a JWT token.
     */
    @Transactional
    public AuthResponse signup(SignupRequest request) {
        if (userRepository.existsByEmail(request.getEmail().trim().toLowerCase())) {
            throw new IllegalArgumentException("An account with this email already exists.");
        }

        // Entity Mapping & Persistence
        User user = new User();
        user.setName(request.getName().trim());
        user.setEmail(request.getEmail().trim().toLowerCase());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole("ROLE_USER");

        User savedUser = userRepository.save(user);

        // Generate JWT Token
        String token = jwtUtils.generateToken(savedUser.getEmail());

        UserDto userDto = new UserDto(savedUser.getId(), savedUser.getName(), savedUser.getEmail());
        return new AuthResponse(true, "User registered successfully", token, userDto);
    }

    /**
     * Authenticate an existing user and return a JWT token.
     */
    public AuthResponse login(AuthRequest request) {
        String email = request.getEmail().trim().toLowerCase();

        // Authenticate with Spring Security
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(email, request.getPassword())
        );

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        // Generate JWT Token
        String token = jwtUtils.generateToken(user.getEmail());

        UserDto userDto = new UserDto(user.getId(), user.getName(), user.getEmail());
        return new AuthResponse(true, "Login successful", token, userDto);
    }
}

