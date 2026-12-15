# AI Research Platform

[![Java](https://img.shields.io/badge/Java-21-orange.svg)](https://www.oracle.com/java/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.1.2-brightgreen.svg)](https://spring.io/projects/spring-boot)
[![Spring Security](https://img.shields.io/badge/Spring%20Security-JWT%20%2B%20Bucket4j-green.svg)](https://spring.io/projects/spring-security)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16%20%2B%20pgvector-blue.svg)](https://github.com/pgvector/pgvector)
[![Docker](https://img.shields.io/badge/Docker-Enabled-blue.svg)](https://www.docker.com/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

An enterprise-grade backend platform and Retrieval-Augmented Generation (RAG) engine built with **Java 21**, **Spring Boot 4.1.2**, **Spring Security (Stateless JWT + Bucket4j Rate Limiting)**, and **PostgreSQL 16 with pgvector**. Supports user authentication, isolated multi-workspace management with soft deletes and usage counters, and a modular AI/RAG pipeline.

---

## 📌 High-Level Architecture

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'background': '#ffffff', 'primaryColor': '#ffffff', 'primaryBorderColor': '#1e293b', 'primaryTextColor': '#0f172a', 'lineColor': '#334155', 'secondaryColor': '#f8fafc', 'tertiaryColor': '#ffffff', 'clusterBkg': '#f8fafc', 'clusterBorder': '#94a3b8' }}}%%
flowchart TD
    Client["Client / Frontend (localhost:5173)"] --> Security["Security Filter Chain\n1. RateLimitFilter (Bucket4j)\n2. JwtAuthFilter (JJWT 0.12.6)\n3. CORS & Stateless Session"]
    Security --> Resolver["CurrentUserArgumentResolver\n(@CurrentUser UUID / AuthPrincipal)"]
    Resolver --> Controllers["REST Controllers (Port 5000)"]

    subgraph CoreModules["Core Modules"]
        AuthMod["Auth & User Module\n- /api/v1/auth/**\n- /api/v1/users/me"]
        WorkspaceMod["Workspace Module\n- /api/v1/workspaces/**\n- Soft Delete & Counters"]
        CommonMod["Common & Error Layer\n- ApiResponse / GlobalExceptionHandler\n- BaseEntity / AuditableEntity / SoftDeletable"]
    end

    subgraph AIPipeline["AI Pipeline (Planned AI / RAG Packages)"]
        Chunking["chunk/"]
        Embedding["embedding/"]
        Retrieval["retrive/"]
        Context["context/"]
        Chat["chat/"]
    end

    Controllers --> AuthMod
    Controllers --> WorkspaceMod
    Controllers --> AIPipeline
    AuthMod --> CommonMod
    WorkspaceMod --> CommonMod

    Postgres[("PostgreSQL 16 + pgvector\nHost 5442 -> Container 5432")]
    CommonMod --> Postgres
    Retrieval --> Postgres
```

---

## 📐 Low-Level Design (LLD)

### 1. Request Lifecycle & Security Pipeline

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'background': '#ffffff', 'actorBkg': '#ffffff', 'actorBorder': '#1e293b', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'signalTextColor': '#0f172a', 'noteBkgColor': '#f8fafc', 'noteBorderColor': '#94a3b8' }}}%%
sequenceDiagram
    autonumber
    participant C as Client
    participant RL as RateLimitFilter
    participant JWT as JwtAuthFilter
    participant SC as SecurityFilterChain
    participant AR as CurrentUserArgumentResolver
    participant CTRL as Controller / Service
    participant EX as GlobalExceptionHandler

    C->>RL: HTTP Request (/api/v1/...)
    RL->>RL: Resolve bucket key (user:<id> or ip:<addr>)
    alt Quota exceeded
        RL-->>C: 429 RATE_LIMITED (ApiResponse JSON)
    else Allowed
        RL->>JWT: Forward request
        JWT->>JWT: Extract & verify Bearer token via JwtService
        opt Valid token
            JWT->>JWT: Set AuthPrincipal in SecurityContextHolder
        end
        JWT->>SC: Authorize route
        alt Unauthenticated on protected route
            SC-->>C: 401 UNAUTHORIZED (RestAuthEntryPoint)
        else Forbidden
            SC-->>C: 403 FORBIDDEN (RestAccessDeniedHandler)
        else Authorized
            SC->>AR: Resolve @CurrentUser parameter
            AR->>CTRL: Invoke controller & @Transactional service
            alt ApiException / BadCredentials / Validation error
                CTRL->>EX: Throw exception
                EX-->>C: Mapped HTTP status + ApiResponse.error(traceId)
            else Success
                CTRL-->>C: 200 / 201 + ApiResponse.ok(data)
            end
        end
    end
```

- **Stateless Filter Order (`SecurityConfig`)**:
  - CSRF disabled; `SessionCreationPolicy.STATELESS`.
  - CORS enabled via `CorsConfig` (`app.cors.allowed-origins`, allowing `GET, POST, PATCH, DELETE, OPTIONS`).
  - Public routes: `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `/actuator/health/**`, `/v3/api-docs/**`, `/swagger-ui/**`.
  - Protected routes: `/api/v1/auth/change-password`, `/api/v1/users/me`, `/api/v1/workspaces/**`, and all other paths.
  - `RateLimitFilter` and `JwtAuthFilter` execute before `UsernamePasswordAuthenticationFilter`.
- **Rate Limiting (`RateLimitFilter` + Bucket4j)**:
  - `POST /api/v1/auth/login`: **5 requests / 1 minute**.
  - `POST /api/v1/auth/register`: **3 requests / 1 hour**.
  - `POST /api/v1/workspaces/*/documents`: **20 requests / 1 hour**.
  - General `/api/v1/**`: **120 requests / 1 minute**.
  - Key resolution: `user:<userId>` when a valid `Bearer` JWT is supplied; otherwise `ip:<clientIp>` (`X-Forwarded-For` first hop or `remoteAddr`).
- **JWT & Principal Resolution (`JwtService`, `JwtProperties`, `CurrentUserArgumentResolver`)**:
  - `JwtService` signs HMAC-SHA tokens using Base64 `app.jwt.secret` and `app.jwt.access-ttl` (`15m` default) with claims `sub` (`userId`), `email`, `role`, `jti`, `iat`, `exp`.
  - `JwtAuthFilter` parses tokens statelessly without database hits and stores `AuthPrincipal(userId, email, role)` with `ROLE_<role>`.
  - `CurrentUserArgumentResolver` (registered in `WebMvcConfig`) injects `@CurrentUser UUID` or `@CurrentUser AuthPrincipal` into controller methods.
  - `CustomUserImplementation` provides a `UserDetailsService` bean (checking `UserStatus.SUSPEND`) so Spring Boot skips default random password generation at startup.

---

### 2. Domain Hierarchy & Database Schema

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'background': '#ffffff', 'primaryColor': '#ffffff', 'primaryBorderColor': '#1e293b', 'primaryTextColor': '#0f172a', 'lineColor': '#334155', 'secondaryColor': '#f8fafc' }}}%%
classDiagram
    class BaseEntity {
        +UUID id
        +Instant createdAt
    }
    class AuditableEntity {
        +Instant updatedAt
    }
    class SoftDeletable {
        +Instant deletedAt
        +isDeleted() boolean
        +softDelete() void
    }
    class User {
        +String email
        +String passwordHash
        +String fullName
        +UserRole role
        +UserStatus status
        +boolean emailVerified
        +register(email, passwordHash, fullName)$ User
    }
    class Workspace {
        +UUID ownerId
        +String name
        +String description
        +String color
        +int docCount
        +int chatCount
        +long bytesUsed
        +create(ownerId, name, description)$ Workspace
    }

    BaseEntity <|-- AuditableEntity
    AuditableEntity <|-- SoftDeletable
    AuditableEntity <|-- User
    SoftDeletable <|-- Workspace
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'background': '#ffffff', 'primaryColor': '#ffffff', 'primaryBorderColor': '#1e293b', 'primaryTextColor': '#0f172a', 'lineColor': '#334155', 'secondaryColor': '#f8fafc' }}}%%
erDiagram
    USERS ||--o{ WORKSPACES : owns
    USERS {
        uuid id PK
        varchar email UK "NOT NULL"
        varchar password_hash "NOT NULL (BCrypt 12)"
        varchar full_name "MAX 120"
        varchar role "USER | ADMIN"
        varchar status "ACTIVE | SUSPEND"
        boolean email_verified "DEFAULT false"
        timestamp created_at
        timestamp updated_at
    }
    WORKSPACES {
        uuid id PK
        uuid owner_id FK "NOT NULL"
        varchar name "MAX 120"
        varchar description "MAX 500"
        varchar color "DEFAULT #166A76"
        int doc_count "DEFAULT 0"
        int chat_count "DEFAULT 0"
        bigint bytes_used "DEFAULT 0"
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at "Soft delete timestamp"
    }
```

- **Entity Auditing (`JpaAuditingConfig`)**:
  - `@EnableJpaAuditing` is isolated in `JpaAuditingConfig` rather than `AiResearchApplication` (`@ConfigurationPropertiesScan` sits on `AiResearchApplication`).
  - All JDBC timestamps are normalized to `UTC` (`spring.jpa.properties.hibernate.jdbc.time_zone: UTC`) with `open-in-view: false`.

---

### 3. Module-by-Module Component Breakdown

- **User & Auth (`com.noir.research.user`)**:
  - `AuthService`:
    - `register(RegisterRequest)`: normalizes email (`trim().toLowerCase()`), checks `existsByEmail`, rejects weak passwords via `CommonPassword.LIST` (`20` common passwords), hashes with `BCryptPasswordEncoder(12)`, saves user, and issues JWT via `issueAccessToken`.
    - `login(LoginRequest)`: verifies email and BCrypt hash (throws `BadCredentialsException`), blocks `UserStatus.SUSPEND` (`403 FORBIDDEN`), and issues JWT.
    - `changePassword(UUID, ChangePasswordRequest)`: verifies `currentPassword` against stored hash and persists encoded `newPassword`.
  - `UserService` (`@Transactional(readOnly = true)`):
    - `getById(UUID)`: fetches user or throws `404 NOT_FOUND`.
    - `workspaceCount(UUID)`: counts active workspaces (`deletedAt IS NULL`).
- **Workspace (`com.noir.research.workspace`)**:
  - `WorkspaceService`:
    - `create(ownerId, CreateWorkspaceRequest)`: enforces case-insensitive uniqueness per owner among non-deleted workspaces (`existsByOwnerAndName`), applies optional hex `color` (default `#166A76`).
    - `listForOwner(ownerId)`: returns active workspaces ordered by `createdAt DESC`.
    - `get(workspaceId, ownerId)`: enforces ownership + `deletedAt IS NULL` (throws `404 NOT_FOUND` otherwise).
    - `update(workspaceId, ownerId, UpdateWorkspaceRequest)`: validates duplicate name on rename and patches `name`, `description`, `color`.
    - `delete(workspaceId, ownerId)`: performs soft delete via `ws.softDelete()`.
    - `adjustCounters(workspaceId, docDelta, bytesDelta)` & `adjustChatCount(workspaceId, delta)`: thread-safe transactional counter adjustments clamped at `>= 0` for upcoming `DocumentService` and `ChatService`.
- **Common Envelope & Error Handling (`com.noir.research.common`)**:
  - `ApiResponse<T>` (`@JsonInclude(NON_NULL)`): `{ success, data, error, traceId, timeStamp }`.
  - `GlobalExceptionHandler` (`@RestControllerAdvice`):
    - `ApiException` -> `ErrorCode.status()` + `ApiError`.
    - `BadCredentialsException` -> `401 UNAUTHORIZED` (`INVALID_CREDENTIALS`).
    - `MethodArgumentNotValidException` -> `422 UNPROCESSABLE_ENTITY` (`VALIDATION_FAILED` + offending `field`).
    - Unhandled `Exception` -> `500 INTERNAL_SERVER_ERROR` (`INTERNAL`).

---

### 4. REST API Endpoints

| Method | Endpoint | Auth | Rate Limit | Request DTO | Response (`ApiResponse<T>`) |
|---|---|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | 3 / hr | `RegisterRequest` | `200 OK` -> `AuthResponse(accessToken, UserResponse)` |
| `POST` | `/api/v1/auth/login` | Public | 5 / min | `LoginRequest` | `200 OK` -> `AuthResponse(accessToken, UserResponse)` |
| `POST` | `/api/v1/auth/change-password` | Bearer JWT | 120 / min | `ChangePasswordRequest` | `200 OK` -> `Void` |
| `GET` | `/api/v1/users/me` | Bearer JWT | 120 / min | — | `200 OK` -> `MeResponse(UserResponse, workspaceCount)` |
| `POST` | `/api/v1/workspaces` | Bearer JWT | 120 / min | `CreateWorkspaceRequest` | `201 Created` -> `WorkspaceResponse` |
| `GET` | `/api/v1/workspaces` | Bearer JWT | 120 / min | — | `200 OK` -> `List<WorkspaceResponse>` |
| `GET` | `/api/v1/workspaces/{wsId}` | Bearer JWT | 120 / min | — | `200 OK` -> `WorkspaceResponse` |
| `PATCH` | `/api/v1/workspaces/{wsId}` | Bearer JWT | 120 / min | `UpdateWorkspaceRequest` | `200 OK` -> `WorkspaceResponse` |
| `DELETE` | `/api/v1/workspaces/{wsId}` | Bearer JWT | 120 / min | — | `200 OK` -> `Void` (Soft Delete) |

---

### 5. Standardized `ErrorCode` Catalog

| Category | Error Codes | HTTP Status |
|---|---|---|
| **Validation & Input** | `VALIDATION_FAILED`, `UNREADABLE_PDF`, `NO_TEXT_LAYER`, `CONTEXT_TOO_LARGE` | `422 Unprocessable Entity` |
| **Authentication** | `UNAUTHORIZED`, `INVALID_CREDENTIALS`, `TOKEN_EXPIRED`, `TOKEN_INVALID`, `TOKEN_REUSED` | `401 Unauthorized` |
| **Authorization** | `FORBIDDEN` | `403 Forbidden` |
| **Resources & State** | `NOT_FOUND` | `404 Not Found` |
| **Conflicts & Quotas** | `ALREADY_EXISTS`, `QUOTA_EXCEEDED`, `DOCUMENT_NOT_READY`, `CROSS_WORKSPACE` | `409 Conflict` |
| **Media & Payload** | `FILE_TOO_LARGE` (`413`), `UNSUPPORTED_TYPE` (`415`), `CONTENT_MISMATCH` (`415`) | `413` / `415` |
| **Throttling & Server** | `RATE_LIMITED` (`429`), `INTERNAL` (`500`) | `429` / `500` |

---

## 🛠️ Tech Stack

| Component | Technology |
|---|---|
| **Language** | Java 21 (Records, Pattern Matching) |
| **Framework** | Spring Boot `4.1.2` & Spring Security |
| **Authentication** | JJWT `0.12.6` + BCrypt (Strength `12`) |
| **Rate Limiting** | Bucket4j `8.19.0` (`bucket4j_jdk17-core`) |
| **Document Parsing & MIME** | Apache PDFBox `3.0.8` + Apache Tika `4.3.0` |
| **Object Storage** | AWS SDK S3 `2.60.4` (Backblaze B2 S3-compatible) |
| **ORM / Data** | Spring Data JPA / Hibernate (`7.4.x`) |
| **Database** | PostgreSQL 16 with `pgvector` extension |
| **Validation** | Jakarta Bean Validation (`hibernate-validator`) |
| **Testing** | JUnit 5, Spring Boot Test, MockMvc |
| **Containerization** | Docker & Docker Compose |

---

## 🧠 Technology Choices: Use, Rationale & Alternatives

### 1. Bucket4j (`bucket4j_jdk17-core:8.19.0`) — Rate Limiting
- **Where & How Used**: `RateLimitFilter` creates per-user (`user:<id>`) or per-IP (`ip:<addr>`) token buckets to throttle `/auth/login` (`5/min`), `/auth/register` (`3/hr`), `/workspaces/*/documents` (`20/hr`), and `/api/v1/**` (`120/min`).
- **Why We Use It**: Native Java token-bucket algorithm with lock-free thread safety, exact `Bandwidth` / `Refill` control per endpoint, zero external infrastructure required in single-node mode, and seamless future migration to Redis/Hazelcast distributed buckets.
- **Alternatives**:
  - **Resilience4j RateLimiter**: Good for service-to-service calls, but less suited for dynamic per-IP/per-user HTTP bucket keys out of the box.
  - **Redis + Lua / Spring Cloud Gateway**: Ideal for multi-instance horizontal scaling, at the cost of extra Redis/gateway infrastructure.
  - **Nginx / Cloudflare Rate Limiting**: Edge-level protection, but lacks awareness of JWT `userId` claims inside application routes.

### 2. Apache PDFBox (`pdfbox:3.0.8`) — PDF Validation & Text Extraction
- **Where & How Used**: `DocumentValidator.assertReadablePdf(...)` opens uploaded bytes via `Loader.loadPDF(...)` to reject corrupted files, password-protected/encrypted PDFs (`UNREADABLE_PDF`), and PDFs exceeding `app.limits.max-pdf-pages` (`800`). Also forms the base for upcoming text extraction in the RAG chunking pipeline.
- **Why We Use It**: Permissive **Apache 2.0 license** (safe for commercial and portfolio projects), pure Java (no native OS binaries), actively maintained v3.x API, and handles both structural PDF checks and text extraction.
- **Alternatives**:
  - **iText (7/8)**: Feature-rich PDF engine, but AGPL-licensed (requires open-sourcing your app or buying a commercial license).
  - **OpenPDF**: LGPL/MPL fork of older iText, primarily geared toward PDF generation rather than modern extraction/inspection.
  - **Tika AutoDetectParser / Python PyMuPDF sidecar**: Tika internally wraps PDFBox anyway; a Python microservice adds cross-service deployment overhead.

### 3. Apache Tika (`tika-core:4.3.0`) — Magic-Byte MIME Detection
- **Where & How Used**: `DocumentValidator.detectMime(...)` inspects the file's binary header + filename before trusting the upload, rejecting disguised files (e.g., an `.exe` renamed to `.pdf`) with `415 CONTENT_MISMATCH`.
- **Why We Use It**: Prevents extension spoofing by reading actual file magic bytes (`%PDF-`) with minimal footprint (`tika-core` alone avoids pulling heavy parser bundles).
- **Alternatives**:
  - **`Files.probeContentType` / Servlet `getContentType()`**: Relies purely on OS file associations or client-supplied HTTP headers, both easily spoofed.
  - **Apache Commons Imaging / jMimeMagic**: Smaller scope or unmaintained compared to Tika's actively updated magic signature database.

### 4. AWS SDK S3 (`s3:2.60.4`) + Backblaze B2 — Object Storage
- **Where & How Used**: `S3Config` wires `S3Client` and `S3Presigner` against Backblaze B2's S3-compatible endpoint (`app.storage.*`), and `B2StorageService` handles object uploads (`put`), streaming downloads (`get`), deletions, and time-limited `presignGet` URLs.
- **Why We Use It**: Storing raw PDFs in object storage keeps PostgreSQL lean and fast; **Backblaze B2** is S3-API compatible at a fraction of AWS S3 storage/egress pricing, and programming against the standard `S3Client` interface lets us swap providers via config only.
- **Alternatives**:
  - **Amazon S3 / Cloudflare R2 / Google Cloud Storage**: Production standards (R2 offers zero egress; AWS S3 offers deepest ecosystem) — all S3-compatible options work with the exact same `S3Config` code.
  - **MinIO (Self-Hosted)**: Great for fully offline local S3 emulation via Docker, though it requires managing another container.
  - **Local Filesystem / Postgres `bytea` BLOBs**: Simplest for demos, but breaks horizontal scaling (local disk) or bloats DB backups and memory (`bytea`).

### 5. JJWT (`0.12.6`) + BCrypt (Strength `12`) — Auth & Password Security
- **Where & How Used**: `JwtService` + `JwtAuthFilter` sign and verify stateless HMAC-SHA access tokens; `SecurityConfig` configures `BCryptPasswordEncoder(12)` for `AuthService`.
- **Why We Use It**: Stateless JWT avoids session table lookups on every request while embedding `userId`, `email`, and `role` (`AuthPrincipal`). BCrypt includes built-in salting and configurable work factor (`12`) to resist brute-force/GPU cracking.
- **Alternatives**:
  - **JWT Alternatives**: **Spring Security OAuth2 Resource Server + Nimbus JOSE+JWT** (preferred for RS256/JWKS asymmetric key rotation across microservices) or **Auth0 `java-jwt`**.
  - **Session/Cookie Auth (Spring Session + Redis)**: Instant server-side session revocation, at the cost of stateful Redis lookups per request.
  - **Password Hashing Alternatives**: **Argon2id** (memory-hard, winner of the Password Hashing Competition) or **scrypt** — stronger against ASIC/GPU attacks, though BCrypt `12` remains widely supported with zero native library quirks.

### 6. PostgreSQL 16 + `pgvector` — Relational & Vector Store
- **Where & How Used**: Containerized via `docker-compose.yml` (port `5442:5432`) storing `users`, `workspaces`, `documents`, and upcoming chunk embeddings.
- **Why We Use It**: Keeps transactional relational data (ACID foreign keys, user/workspace ownership, soft deletes) and vector similarity search in **one database**, eliminating dual-write sync issues, extra network hops, and separate backup pipelines.
- **Alternatives**:
  - **Dedicated Vector DBs (Qdrant, Pinecone, Milvus, Weaviate)**: Better suited for billion-scale vector workloads or managed SaaS vector pipelines, but introduce eventual consistency and extra infrastructure for relational metadata.
  - **Elasticsearch / OpenSearch**: Strong full-text BM25 + k-NN hybrid search, heavier JVM memory footprint.

### 7. Spring Data JPA / Hibernate (`open-in-view: false`, UTC) & SHA-256 Checksums
- **Where & How Used**: `BaseEntity`, `AuditableEntity`, `SoftDeletable`, repositories (`UserRepository`, `WorkspaceRepository`, `DocumentRepository`), and `DocumentValidator.sha256(...)`.
- **Why We Use It**:
  - **JPA/Hibernate**: Rapid CRUD, derived queries, and `@EntityListeners` auditing (`createdAt`, `updatedAt`); disabling OSIV (`open-in-view: false`) prevents holding DB connections during JSON serialization.
  - **SHA-256 (`DigestInputStream`)**: Computes deterministic content hashes to detect and deduplicate identical PDF uploads per workspace without re-storing/re-embedding duplicates.
- **Alternatives**:
  - **JPA Alternatives**: **jOOQ** (type-safe SQL with full control over complex `pgvector` native queries) or **Spring Data JDBC** (simpler, no dirty-checking magic, lighter weight).
  - **Checksum Alternatives**: **MD5 / SHA-1** (faster, but vulnerable to collisions) or **BLAKE3** (faster modern hash, requires an external library unlike JDK's built-in `MessageDigest` SHA-256).

---

## 📁 Project Structure

```text
ai-research/
├── docker-compose.yml                              # PostgreSQL 16 + pgvector container
├── pom.xml                                         # Maven dependencies & build config
├── README.md                                       # Architecture & LLD documentation
└── src/
    ├── main/
    │   ├── java/com/noir/research/
    │   │   ├── AiResearchApplication.java
    │   │   ├── common/                             # Entities, ApiResponse & GlobalExceptionHandler
    │   │   │   ├── ApiError.java
    │   │   │   ├── ApiException.java
    │   │   │   ├── ApiResponse.java
    │   │   │   ├── AuditableEntity.java
    │   │   │   ├── BaseEntity.java
    │   │   │   ├── ErrorCode.java
    │   │   │   ├── GlobalExceptionHandler.java
    │   │   │   └── SoftDeletable.java
    │   │   ├── config/                             # Auditing, CORS, S3 & typed properties
    │   │   │   ├── CorsConfig.java
    │   │   │   ├── JpaAuditingConfig.java
    │   │   │   ├── JwtProperties.java
    │   │   │   ├── LimitsProperties.java
    │   │   │   ├── PropertiesEnableConfig.java
    │   │   │   ├── S3Config.java
    │   │   │   └── StorageProperties.java
    │   │   ├── document/                           # Document entity, validator & B2/S3 storage
    │   │   │   ├── Document.java
    │   │   │   ├── DocumentRepository.java
    │   │   │   ├── DocumentStatus.java
    │   │   │   ├── DocumentValidator.java
    │   │   │   ├── SourceType.java
    │   │   │   └── storage/
    │   │   │       ├── B2StorageService.java
    │   │   │       ├── PresignedUrl.java
    │   │   │       ├── StorageKeyFactory.java
    │   │   │       └── StorageService.java
    │   │   ├── security/                           # Security filter chain, JWT & rate limiting
    │   │   │   ├── AuthPrincipal.java
    │   │   │   ├── CurrentUser.java
    │   │   │   ├── CurrentUserArgumentResolver.java
    │   │   │   ├── CustomUserImplementation.java
    │   │   │   ├── JwtAuthFilter.java
    │   │   │   ├── JwtService.java
    │   │   │   ├── RateLimitFilter.java
    │   │   │   ├── RestAccessDeniedHandler.java
    │   │   │   ├── RestAuthEntryPoint.java
    │   │   │   ├── SecurityConfig.java
    │   │   │   └── WebMvcConfig.java
    │   │   ├── user/                               # Auth & user profile module
    │   │   │   ├── AuthController.java
    │   │   │   ├── AuthService.java
    │   │   │   ├── CommonPassword.java
    │   │   │   ├── User.java
    │   │   │   ├── UserController.java
    │   │   │   ├── UserRepository.java
    │   │   │   ├── UserRole.java
    │   │   │   ├── UserService.java
    │   │   │   ├── UserStatus.java
    │   │   │   └── dto/
    │   │   │       ├── AuthResponse.java
    │   │   │       ├── ChangePasswordRequest.java
    │   │   │       ├── LoginRequest.java
    │   │   │       ├── MeResponse.java
    │   │   │       ├── RegisterRequest.java
    │   │   │       └── UserResponse.java
    │   │   ├── workspace/                          # Workspace CRUD & usage counters
    │   │   │   ├── Workspace.java
    │   │   │   ├── WorkspaceController.java
    │   │   │   ├── WorkspaceRepository.java
    │   │   │   ├── WorkspaceService.java
    │   │   │   └── dto/
    │   │   │       ├── CreateWorkspaceRequest.java
    │   │   │       ├── UpdateWorkspaceRequest.java
    │   │   │       └── WorkspaceResponse.java
    │   │   └── ai/                                 # Planned AI / RAG packages
    │   │       ├── chat/
    │   │       ├── chunk/
    │   │       ├── context/
    │   │       ├── embedding/
    │   │       └── retrive/
    │   └── resources/
    │       └── application.yaml
    └── test/
        └── java/com/noir/research/
            ├── AiResearchApplicationTests.java
            └── user/AuthEndpointsIntegrationTest.java
```

---

## ⚙️ Getting Started & Testing

### Prerequisites
- **JDK 21+**
- **Docker & Docker Compose**

### 1. Start PostgreSQL with pgvector
```bash
docker-compose up -d
docker-compose ps
```

### 2. Run the Application
```bash
# Windows
.\mvnw.cmd spring-boot:run

# Linux / macOS
./mvnw spring-boot:run
```
Runs on port **`5000`** with local defaults for `JWT_SECRET`, `app.jwt.access-ttl` (`15m`), and `app.cors.allowed-origins` (`http://localhost:5173`).

### 3. Run Integration Tests
```bash
# Windows
.\mvnw.cmd test

# Linux / macOS
./mvnw test
```
`AuthEndpointsIntegrationTest` runs against PostgreSQL and verifies registration, login, `/users/me`, password change, duplicate/common-password rejections, DTO validation, and Bucket4j rate limiting.

---

## 🧪 Practical API Examples & Configuration

### Quick `curl` Walkthrough

1. **Register a User** (`POST /api/v1/auth/register`):
```bash
curl -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "alice@example.com",
    "password": "StrongPass1!",
    "fullName": "Alice Researcher"
  }'
```

2. **Login & Extract Token** (`POST /api/v1/auth/login`):
```bash
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "alice@example.com",
    "password": "StrongPass1!"
  }'
```

3. **Fetch Authenticated Profile** (`GET /api/v1/users/me`):
```bash
curl http://localhost:5000/api/v1/users/me \
  -H "Authorization: Bearer <ACCESS_TOKEN>"
```

4. **Create a Workspace** (`POST /api/v1/workspaces`):
```bash
curl -X POST http://localhost:5000/api/v1/workspaces \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "LLM Research Notes",
    "description": "Papers and vector embeddings for RAG",
    "color": "#166A76"
  }'
```

5. **Standardized Error Response Envelope (`ApiResponse`)**:
```json
{
  "success": false,
  "error": {
    "code": "ALREADY_EXISTS",
    "message": "A workspace with this name already exists"
  },
  "traceId": "8f2a9c40-6e31-4c2b-9d11-2c1e6e7a1f02",
  "timeStamp": "2026-12-10T13:10:00Z"
}
```

### Configuration Reference (`application.yaml`)

| Property | Default / Value | Purpose |
|---|---|---|
| `server.port` | `5000` | HTTP server port |
| `spring.datasource.url` | `jdbc:postgresql://localhost:5442/ai_research` | Docker PostgreSQL + pgvector JDBC URL |
| `spring.jpa.hibernate.ddl-auto` | `update` | Automatic schema synchronization |
| `spring.jpa.open-in-view` | `false` | Disables OSIV to prevent connection pool holding |
| `spring.jpa.properties.hibernate.jdbc.time_zone` | `UTC` | Enforces UTC timestamps at JDBC layer |
| `app.jwt.secret` | `${JWT_SECRET:...}` | Base64-encoded HMAC secret for JJWT signing |
| `app.jwt.access-ttl` | `15m` | Access token expiration duration |
| `app.cors.allowed-origins` | `http://localhost:5173` | Allowed frontend origins for `/api/**` |

### Inspecting PostgreSQL & `pgvector` in Docker
```bash
docker exec -it ai-research-postgres-1 psql -U vikas -d ai_research
# Inside psql:
\dt          # List tables (users, workspaces)
\dx          # Verify installed extensions (vector)
```

---

## 🗺️ Roadmap

- [x] Domain hierarchy (`BaseEntity`, `AuditableEntity`, `SoftDeletable`) & `GlobalExceptionHandler`.
- [x] Stateless JWT authentication (`JwtService`, `JwtAuthFilter`, `@CurrentUser`) & Bucket4j `RateLimitFilter`.
- [x] Auth & user endpoints (`/register`, `/login`, `/change-password`, `/users/me`) + integration tests.
- [x] Workspace CRUD module (`/api/v1/workspaces`) with soft delete & storage/chat counters.
- [ ] Workspace integration tests (`WorkspaceEndpointsIntegrationTest`).
- [ ] Document ingestion, PDF text extraction, and chunking pipeline (`ai/chunk`).
- [ ] Vector embeddings & `pgvector` similarity search (`ai/embedding`, `ai/retrive`).
- [ ] RAG context builder & conversational chat endpoints (`ai/context`, `ai/chat`).
- [ ] OpenAPI / Swagger UI configuration.

---

## 📄 License
This project is licensed under the MIT License - see the LICENSE file for details.
