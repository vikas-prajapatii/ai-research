# AI Research Platform

[![Java](https://img.shields.io/badge/Java-21-orange.svg)](https://www.oracle.com/java/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.x-brightgreen.svg)](https://spring.io/projects/spring-boot)
[![Spring Security](https://img.shields.io/badge/Spring%20Security-JWT%20%2B%20Bucket4j-green.svg)](https://spring.io/projects/spring-security)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16%20%2B%20pgvector-blue.svg)](https://github.com/pgvector/pgvector)
[![Docker](https://img.shields.io/badge/Docker-Enabled-blue.svg)](https://www.docker.com/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

An intelligent backend platform and Retrieval-Augmented Generation (RAG) engine built with **Java 21**, **Spring Boot**, **Spring Security (JWT + Rate Limiting)**, and **PostgreSQL with pgvector**. Designed to support deep document analysis, semantic search, vector embeddings, and contextual AI chat interactions.

---

## 📌 Architecture Overview

```mermaid
flowchart TD
    Client["Client / Frontend"] --> Security["Security & Rate Limit Chain\n- RateLimitFilter (Bucket4j)\n- JwtAuthFilter (JJWT)\n- CORS & JSON Error Handlers"]
    Security --> API["Spring Boot REST API (Port 5000)"]

    subgraph Core Modules
        UserModule["User & Auth Module\n- POST /api/v1/auth/register\n- CommonPassword & BCrypt\n- User Entity, Roles & Statuses"]
        CommonModule["Common Domain & API Layer\n- BaseEntity / AuditableEntity / SoftDeletable\n- ApiResponse / ApiError / ApiException / ErrorCode"]
    end

    subgraph AI Pipeline (In-Progress)
        Chunking["Document Chunking\n(/ai/chunk)"]
        Embedding["Vector Embeddings\n(/ai/embedding)"]
        Retrieval["Vector Search & RAG\n(/ai/retrive)"]
        Context["Context Builder\n(/ai/context)"]
        Chat["LLM Chat Interaction\n(/ai/chat)"]
    end

    API --> UserModule
    API --> AI Pipeline
    UserModule --> CommonModule

    subgraph Storage Infrastructure
        Postgres[("PostgreSQL 16 + pgvector\n(Port 5442:5432)")]
    end

    CommonModule --> Postgres
    Retrieval --> Postgres
```

---

## 🚀 Key Features & Implementation Status

### 1. Security, JWT & Rate Limiting
- **Stateless Security Chain (`SecurityConfig`)**: Configured with stateless session management, CSRF disabled for REST APIs, `BCryptPasswordEncoder` (strength `12`), and public access for `/api/v1/auth/**`, `/actuator/health/**`, and Swagger/OpenAPI routes.
- **JWT Authentication (`JwtService`, `JwtAuthFilter`, `AuthPrincipal`, `JwtProperties`)**:
  - Uses JJWT (`0.12.6`) with HMAC-SHA signing configured via `app.jwt.secret` and `app.jwt.access-ttl`.
  - Parses `Authorization: Bearer <token>` headers and populates Spring's `SecurityContextHolder` with `AuthPrincipal` and role authorities.
- **API Rate Limiting (`RateLimitFilter`)**:
  - Built with **Bucket4j** token buckets keyed by authenticated user ID (when JWT is present) or client IP (`X-Forwarded-For` / `remoteAddr`).
  - Route-specific quotas: login (`5/min`), register (`3/hr`), document upload (`20/hr`), and general `/api/v1/**` (`120/min`).
- **CORS & JSON Security Handlers (`CorsConfig`, `RestAuthEntryPoint`, `RestAccessDeniedHandler`)**:
  - Configurable allowed origins via `app.cors.allowed-origins` (`http://localhost:5173` by default).
  - Consistent JSON `ApiResponse` error payloads for HTTP `401 Unauthorized`, `403 Forbidden`, and `429 Too Many Requests`.

### 2. User & Registration Module
- **Registration Endpoint (`AuthController`, `AuthService`)**:
  - `POST /api/v1/auth/register` validates `RegisterRequest`, normalizes email, prevents duplicate registrations (`ALREADY_EXISTS`), blocks weak/common passwords via `CommonPassword`, hashes passwords with BCrypt, and persists users transactionally.
- **Domain Entity (`User`)**: Includes unique email, password hash, full name, role (`USER`, `ADMIN`), status (`ACTIVE`, `SUSPEND`), and `emailVerified` flag.
- **DTOs & Repository**: Java 21 Records (`RegisterRequest`, `UserResponse`, `AuthResponse`) and Spring Data JPA `UserRepository`.

### 3. Common Domain & API Layer
- **Entity Hierarchy**:
  - **`BaseEntity`**: UUID primary keys (`GenerationType.UUID`) and `@CreatedDate`.
  - **`AuditableEntity`**: Adds `@LastModifiedDate`.
  - **`SoftDeletable`**: Adds `deletedAt`, `isDeleted()`, and `softDelete()`.
  - **`JpaAuditingConfig`**: Enables JPA auditing cleanly outside the main application class.
- **Unified API Envelope & Errors**: `ApiResponse<T>`, `ApiError`, `ApiException`, and `ErrorCode` mapping domain errors (validation, auth, tokens, quotas, PDF/RAG errors) to HTTP status codes.

### 4. Persistence & Database Layer
- **pgvector Vector Database**: Dockerized PostgreSQL 16 equipped with the `pgvector` extension on host port `5442` (container `5432`).
- **Enterprise JPA Configuration**: `open-in-view: false` to prevent OSIV connection pool exhaustion and UTC timezone normalization at the JDBC level.

### 5. AI & RAG Pipeline (Planned / Skeleton)
Modular directory structure established under `com.noir.research.ai`:
- **`chunk/`**: Text splitting and chunking strategies.
- **`embedding/`**: Embedding generation model integrations (OpenAI / HuggingFace / Ollama).
- **`retrive/`**: Vector similarity retrieval (Cosine distance / L2 distance with HNSW indexes).
- **`context/`**: Prompt augmentations and context window management.
- **`chat/`**: Conversational LLM endpoints and streaming responses.

---

## 🛠️ Tech Stack

| Component | Technology |
|---|---|
| **Language** | Java 21 (Records, Modern Syntax) |
| **Framework** | Spring Boot 4.x & Spring Security |
| **Authentication** | JJWT (`0.12.6`) + BCrypt |
| **Rate Limiting** | Bucket4j (`8.10.1`) |
| **ORM / Data** | Spring Data JPA / Hibernate |
| **Database** | PostgreSQL 16 with `pgvector` extension |
| **Validation** | Jakarta Bean Validation (`hibernate-validator`) |
| **Boilerplate** | Lombok |
| **Containerization** | Docker & Docker Compose |
| **Build Tool** | Maven Wrapper (`mvnw`) |

---

## 📁 Project Structure

```text
ai-research/
├── docker-compose.yml                      # PostgreSQL + pgvector container definition
├── pom.xml                                 # Maven dependencies & build configuration
├── README.md                               # Project documentation
└── src/
    ├── main/
    │   ├── java/com/noir/research/
    │   │   ├── AiResearchApplication.java
    │   │   ├── common/                     # Base entities, ApiResponse & ErrorCode
    │   │   │   ├── ApiError.java
    │   │   │   ├── ApiException.java
    │   │   │   ├── ApiResponse.java
    │   │   │   ├── AuditableEntity.java
    │   │   │   ├── BaseEntity.java
    │   │   │   ├── ErrorCode.java
    │   │   │   └── SoftDeletable.java
    │   │   ├── config/                     # Auditing, CORS & JWT properties
    │   │   │   ├── CorsConfig.java
    │   │   │   ├── JpaAuditingConfig.java
    │   │   │   └── JwtProperties.java
    │   │   ├── security/                   # Security filter chain, JWT & rate limiting
    │   │   │   ├── AuthPrincipal.java
    │   │   │   ├── JwtAuthFilter.java
    │   │   │   ├── JwtService.java
    │   │   │   ├── RateLimitFilter.java
    │   │   │   ├── RestAccessDeniedHandler.java
    │   │   │   ├── RestAuthEntryPoint.java
    │   │   │   └── SecurityConfig.java
    │   │   ├── user/                       # User management & auth endpoints
    │   │   │   ├── AuthController.java
    │   │   │   ├── AuthService.java
    │   │   │   ├── CommonPassword.java
    │   │   │   ├── User.java
    │   │   │   ├── UserRepository.java
    │   │   │   ├── UserRole.java
    │   │   │   ├── UserService.java
    │   │   │   ├── UserStatus.java
    │   │   │   └── dto/
    │   │   │       ├── AuthResponse.java
    │   │   │       ├── RegisterRequest.java
    │   │   │       └── UserResponse.java
    │   │   └── ai/                         # AI and RAG pipeline packages
    │   │       ├── chat/
    │   │       ├── chunk/
    │   │       ├── context/
    │   │       ├── embedding/
    │   │       └── retrive/
    │   └── resources/
    │       └── application.yaml            # Datasource, JPA, JWT & CORS config
    └── test/                               # Unit & integration tests
```

---

## ⚙️ Getting Started

### Prerequisites
- **JDK 21** or later installed
- **Docker** and **Docker Compose**

### 1. Clone the Repository
```bash
git clone https://github.com/vikas-prajapatii/ai-research.git
cd ai-research
```

### 2. Start PostgreSQL with pgvector
```bash
docker-compose up -d
```
Verify the container is healthy:
```bash
docker-compose ps
```

### 3. Configure Environment (Optional for Local Dev)
`src/main/resources/application.yaml` includes local development defaults:
- `JWT_SECRET`: Base64-encoded 256-bit secret key (override in production via environment variable).
- `app.jwt.access-ttl`: `15m`
- `app.cors.allowed-origins`: `http://localhost:5173`

### 4. Run the Spring Boot Application
```bash
# Windows
.\mvnw.cmd spring-boot:run

# Linux / macOS
./mvnw spring-boot:run
```

The application runs on port **`5000`** by default.

---

## 🗺️ Roadmap & Next Steps

- [x] Implement user registration endpoint (`POST /api/v1/auth/register`) with BCrypt hashing & common-password checks.
- [x] Add Spring Security filter chain, JWT filter (`JwtAuthFilter`), CORS config, and Bucket4j rate limiting (`RateLimitFilter`).
- [ ] Wire `JwtService` token generation into `AuthService` and implement `/api/v1/auth/login`.
- [ ] Add `@RestControllerAdvice` global exception handler for `ApiException` and validation errors.
- [ ] Implement Spring AI or LangChain4j vector store integration with `pgvector`.
- [ ] Build document upload & chunking pipeline (PDF, Markdown, TXT).
- [ ] Implement RAG query endpoint with cosine similarity search (`<=>`).
- [ ] Add OpenAPI / Swagger UI documentation.

---

## 📄 License
This project is licensed under the MIT License - see the LICENSE file for details.
