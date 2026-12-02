# TaskFlow Backend — Spring Boot with JWT & Database Integration

### Virtusa M.Tech Internship Program: Sairam Engineering College
**Parallel Learning (Capstone 2) — Team SEC - Team 1**

---

## 📌 Features & Core Concepts Covered

This backend implementation fulfills all required concepts outlined in the internship capstone curriculum:

### 1. Database Integration
- **Relational Database**: Configured with an embedded **H2 Database** (in-memory & file-compatible) for zero-setup execution.
- **H2 Web Console**: Enabled at `http://localhost:8080/h2-console` (`JDBC URL: jdbc:h2:mem:taskflowdb`, `User: sa`, `Password: ` blank) for live inspection of tables and records during presentations.
- **Production/MySQL Ready**: Pre-configured MySQL properties included in `application.properties` (simply uncomment to use MySQL if requested by evaluators).

### 2. JPA / Hibernate & Entity Mapping
- **Entity Definitions**:
  - `User` (`@Entity`, `@Table(name = "users")`): Manages user accounts with hashed passwords (`BCrypt`), unique email constraints, and timestamp audit hooks.
  - `Task` (`@Entity`, `@Table(name = "tasks")`): Manages task items with title, description, status, and audit timestamps.
- **Relational Mapping**: `@ManyToOne` association linking each `Task` to a `User` with `@JoinColumn(name = "user_id")`.
- **Spring Data Repositories**: `UserRepository` and `TaskRepository` extending `JpaRepository` providing out-of-the-box CRUD, custom derived query methods (`findByEmail`, `existsByEmail`, `findByUserOrderByIdDesc`).

### 3. JWT Authentication (JSON Web Tokens)
- **Stateless Security**: Implemented with Spring Security 6 and JJWT (`io.jsonwebtoken:jjwt-api:0.11.5`).
- **Token Generation**: High-entropy HMAC-SHA256 signature generated upon successful login or signup with 24-hour expiration.
- **JWT Authentication Filter**: `OncePerRequestFilter` intercepts requests, parses `Authorization: Bearer <token>`, validates token authenticity and expiry, and populates the `SecurityContextHolder`.
- **Protected Endpoints**: All task CRUD endpoints (`/api/tasks/**`) strictly require valid JWT authorization.
- **CORS Configuration**: Fully allows requests from the React development server (`http://localhost:3000`).

### 4. Store & Retrieve Database Records via RESTful APIs
- Complete RESTful endpoints implemented with Spring `@RestController`:
  - `POST /api/auth/signup` — Registers new users and returns JWT.
  - `POST /api/auth/login` — Authenticates credentials and returns JWT.
  - `GET /api/tasks` — Retrieves tasks from the database (protected by JWT).
  - `POST /api/tasks` — Stores new tasks in the database (protected by JWT).
  - `PUT /api/tasks/{id}` — Updates existing task records in the database (protected by JWT).
  - `DELETE /api/tasks/{id}` — Deletes tasks from the database (protected by JWT).

### 5. Automated Data Seeding
- `DataInitializer` (`CommandLineRunner`) runs on application startup:
  - Automatically seeds default demo user: `priya@virtusa.com` / `password123`.
  - Automatically seeds the 4 initial demo tasks matching the frontend design.

---

## 🚀 How to Run the Backend

### Prerequisites
- **Java 17** or higher (`java -version`)
- **Maven 3.8+** (`mvn -version`)

### Steps to Run
1. Open a terminal in the `backend/` folder:
   ```bash
   cd backend
   ```
2. Build and run the Spring Boot application:
   ```bash
   mvn spring-boot:run
   ```
   *Or build the JAR:*
   ```bash
   mvn clean package
   java -jar target/taskflow-backend-0.0.1-SNAPSHOT.jar
   ```
3. The server will start on **`http://localhost:8080`**.

---

## 🧪 Testing the API

Run the automated integration test suite:
```bash
mvn test
```
The test suite validates:
- Spring context and seed data initialization
- User registration and database insertion
- User login with valid credentials (JWT returned)
- 401 Unauthorized handling on invalid credentials
- Route guarding on protected endpoints without JWT
- Complete Task CRUD lifecycle using JWT authentication

---

## 📋 API Endpoints Reference

| Method | Endpoint | Authorization | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/signup` | Public | Register new user account and get JWT |
| `POST` | `/api/auth/login` | Public | Log in with credentials and get JWT |
| `GET` | `/api/tasks` | Bearer `<token>` | Retrieve task records |
| `POST` | `/api/tasks` | Bearer `<token>` | Create new task record |
| `PUT` | `/api/tasks/{id}` | Bearer `<token>` | Update task record by ID |
| `DELETE` | `/api/tasks/{id}` | Bearer `<token>` | Delete task record by ID |

