# AI Research Platform

[![Java](https://img.shields.io/badge/Java-21-orange.svg)](https://www.oracle.com/java/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.1.2-brightgreen.svg)](https://spring.io/projects/spring-boot)
[![Spring AI](https://img.shields.io/badge/Spring%20AI-2.1.0-purple.svg)](https://spring.io/projects/spring-ai)
[![Spring Security](https://img.shields.io/badge/Spring%20Security-JWT%20%2B%20Bucket4j-green.svg)](https://spring.io/projects/spring-security)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16%20%2B%20pgvector-blue.svg)](https://github.com/pgvector/pgvector)
[![Docker](https://img.shields.io/badge/Docker-Enabled-blue.svg)](https://www.docker.com/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

An enterprise-grade backend platform and Retrieval-Augmented Generation (RAG) engine built with **Java 21**, **Spring Boot 4.1.2**, **Spring AI 2.1.0**, **Spring Security (Stateless JWT + Bucket4j Rate Limiting)**, **Backblaze B2 (AWS S3 SDK)**, and **PostgreSQL 16 with pgvector**. Supports user authentication, isolated multi-workspace management, secure PDF validation & cloud storage, automated text extraction, token-aware chunking, and vector embedding into `pgvector`.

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
        WorkspaceMod["Workspace Module\n- /api/v1/workspaces/**\n- Soft Delete & Quotas"]
        DocMod["Document & Ingestion Module\n- /api/v1/workspaces/*/documents\n- Tika + PDFBox + B2 Storage"]
        CommonMod["Common & Error Layer\n- ApiResponse / PageResponse\n- GlobalExceptionHandler / BaseEntity"]
    end

    subgraph AIPipeline["AI & RAG Pipeline"]
        Chunking["ai/chunk & ai/token\n- PdfChunker (TokenTextSplitter)\n- TokenCounter (JTokkit)"]
        Embedding["ai/embed\n- ChunkEmbeddingService\n- OpenAI EmbeddingModel"]
        Retrieval["ai/retrive, context & chat\n(Planned Vector RAG Q&A)"]
    end

    Controllers --> AuthMod
    Controllers --> WorkspaceMod
    Controllers --> DocMod
    DocMod --> Chunking
    Chunking --> Embedding
    AuthMod --> CommonMod
    WorkspaceMod --> CommonMod
    DocMod --> CommonMod

    B2[("Backblaze B2 Object Storage\n(AWS SDK S3 + Presigned URLs)")]
    Postgres[("PostgreSQL 16 + pgvector\n(Relational + VectorStore)")]

    DocMod --> B2
    CommonMod --> Postgres
    Embedding --> Postgres
    Retrieval --> Postgres
```

---

## 📐 Low-Level Design (LLD)

### 1. Complete Security & Authentication Flow

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'background': '#ffffff', 'actorBkg': '#ffffff', 'actorBorder': '#1e293b', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'signalTextColor': '#0f172a', 'noteBkgColor': '#f8fafc', 'noteBorderColor': '#94a3b8' }}}%%
sequenceDiagram
    autonumber
    participant C as Client
    participant CORS as CorsConfig
    participant RL as RateLimitFilter
    participant JWT as JwtAuthFilter
    participant SC as SecurityFilterChain
    participant AR as CurrentUserArgumentResolver
    participant CTRL as Controller / Service
    participant EX as GlobalExceptionHandler

    C->>CORS: HTTP Request (/api/v1/...)
    CORS->>RL: Validate Origin / Preflight (http://localhost:5173)
    RL->>RL: Parse Bearer JWT (optional) -> key user:id or ip:addr
    alt Bucket quota exhausted
        RL-->>C: 429 RATE_LIMITED (ApiResponse JSON)
    else Allowed
        RL->>JWT: Forward request
        JWT->>JWT: Extract Authorization Bearer token -> JwtService.parse()
        opt Signature & expiry valid
            JWT->>JWT: Set UsernamePasswordAuthenticationToken(AuthPrincipal, ROLE_*)
        end
        JWT->>SC: Evaluate route authorization
        alt Missing/invalid JWT on protected route
            SC-->>C: 401 UNAUTHORIZED (RestAuthEntryPoint)
        else Insufficient authority / AccessDeniedException
            SC-->>C: 403 FORBIDDEN (RestAccessDeniedHandler)
        else Authorized (permitAll or authenticated)
            SC->>AR: Resolve @CurrentUser UUID / AuthPrincipal
            AR->>CTRL: Invoke Controller -> @Transactional Service
            alt ApiException / BadCredentials / MethodArgumentNotValid
                CTRL->>EX: Throw exception
                EX-->>C: Mapped HTTP Status + ApiResponse.error(traceId)
            else Success
                CTRL-->>C: 200 / 201 + ApiResponse.ok(data)
            end
        end
    end
```

#### Step-by-Step Security Pipeline
1. **CORS (`CorsConfig` + `SecurityConfig`)**:
   - Registers `/api/**` with `app.cors.allowed-origins` (`http://localhost:5173`), methods `GET, POST, PATCH, DELETE, OPTIONS`, headers `Authorization, Content-Type`, `allowCredentials = true`, and `maxAge = 3600s`.
2. **Stateless Session & CSRF (`SecurityConfig`)**:
   - Configures `SessionCreationPolicy.STATELESS` and disables CSRF (pure Bearer JWT API).
   - Public endpoints (`permitAll`): `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `POST /api/v1/auth/google`, `/actuator/health/**`, `/v3/api-docs/**`, `/swagger-ui/**`, `/swagger-ui.html`.
   - Protected endpoints (`authenticated`): `/api/v1/auth/change-password`, `/api/v1/users/me`, `/api/v1/workspaces/**`, `/api/v1/documents/**`, and any other route.
3. **Bucket4j Rate Limiting (`RateLimitFilter`)**:
   - Executes before `UsernamePasswordAuthenticationFilter`.
   - Resolves bucket key: `user:<userId>` if a valid Bearer JWT is present, otherwise `ip:<clientIp>` (`X-Forwarded-For` first IP or `remoteAddr`).
   - Enforces per-route quotas:
     - `POST /api/v1/auth/login`: **5 requests / 1 minute** (`login`)
     - `POST /api/v1/auth/register`: **3 requests / 1 hour** (`register`)
     - `POST /api/v1/auth/google`: **10 requests / 1 minute** (`google_auth`)
     - `POST /api/v1/workspaces/*/documents`: **20 requests / 1 hour** (`upload`)
     - General `/api/v1/**`: **120 requests / 1 minute** (`general`)
   - Exceeding any quota immediately returns HTTP `429` (`ErrorCode.RATE_LIMITED`) with a JSON `ApiResponse`.
4. **Stateless JWT Verification (`JwtAuthFilter` + `JwtService` + `JwtProperties`)**:
   - Executes before `UsernamePasswordAuthenticationFilter`.
   - Reads `Authorization: Bearer <token>` and validates it via `JwtService.parse(token)` using HMAC-SHA (`app.jwt.secret`, Base64-decoded) and `app.jwt.access-ttl` (`15m`).
   - Valid tokens populate `SecurityContextHolder` with `AuthPrincipal(userId, email, role)` and `ROLE_<role>` authority with **zero database queries**.
   - Expired, malformed, or tampered tokens all return `Optional.empty()` uniformly so downstream authorization triggers `401 UNAUTHORIZED` on protected routes.
5. **Security Exception Handling (`RestAuthEntryPoint`, `RestAccessDeniedHandler`, `GlobalExceptionHandler`)**:
   - Filter-level auth failures return JSON via `RestAuthEntryPoint` (`401 UNAUTHORIZED`) and `RestAccessDeniedHandler` (`403 FORBIDDEN`).
   - Controller/service exceptions return JSON via `GlobalExceptionHandler` (`BadCredentialsException` -> `401 INVALID_CREDENTIALS`, `MethodArgumentNotValidException` -> `422 VALIDATION_FAILED`, `ApiException` -> `ErrorCode.status()`).
6. **Controller Principal Injection (`@CurrentUser` + `CurrentUserArgumentResolver` + `WebMvcConfig`)**:
   - Registered in `WebMvcConfig.addArgumentResolvers(...)`.
   - Extracts `AuthPrincipal` from `SecurityContextHolder` to inject either `@CurrentUser UUID` or `@CurrentUser AuthPrincipal` into controller methods (throwing `401 UNAUTHORIZED` if absent).
7. **Startup `UserDetailsService` (`CustomUserImplementation`)**:
   - Registered as a Spring Bean solely so Spring Boot does not auto-generate a default user and random startup password.
   - Safely handles Google-only users (`passwordHash == null` -> `""`) and maps `UserStatus.SUSPEND` to `disabled = true`.
8. **Authentication Flows (Local + Google Login & Signup)**:

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'background': '#ffffff', 'actorBkg': '#ffffff', 'actorBorder': '#1e293b', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'signalTextColor': '#0f172a', 'noteBkgColor': '#f8fafc', 'noteBorderColor': '#94a3b8' }}}%%
sequenceDiagram
    autonumber
    participant FE as Frontend (Google Sign-In)
    participant AC as AuthController (/api/v1/auth/google)
    participant AS as AuthService
    participant GV as GoogleIdTokenVerifierImpl
    participant JWKS as Google JWKS (oauth2/v3/certs)
    participant DB as UserRepository (PostgreSQL)
    participant JWT as JwtService

    FE->>AC: POST { "idToken": "<google_id_token>" }
    AC->>AS: authenticateWithGoogle(request)
    AS->>GV: verify(idToken)
    GV->>JWKS: Verify RSA signature (NimbusJwtDecoder)
    GV->>GV: Validate exp, iss (accounts.google.com) & aud (app.google.client-id)
    alt Invalid / expired token
        GV-->>AC: 401 TOKEN_INVALID
    else Valid claims
        GV-->>AS: GoogleIdTokenClaims(googleId, email, fullName, emailVerified)
        alt emailVerified == false
            AS-->>AC: 401 UNAUTHORIZED
        else Verified email
            AS->>DB: findByGoogleId(sub) orElse findByEmail(email)
            alt New user (Signup)
                AS->>DB: Save User.registerWithGoogle (provider=GOOGLE, emailVerified=true)
            else Existing user (Login / Link)
                opt status == SUSPEND
                    AS-->>AC: 403 FORBIDDEN
                end
                opt googleId == null (previously LOCAL)
                    AS->>DB: Link googleId & set emailVerified=true
                end
            end
            AS->>JWT: generateAccessToken(userId, email, role)
            JWT-->>FE: 200 OK ApiResponse(AuthResponse(accessToken, UserResponse))
        end
    end
```

- **Local Signup (`POST /api/v1/auth/register`)**: Normalizes email, checks duplicates (`409 ALREADY_EXISTS`), rejects weak passwords in `CommonPassword.LIST` (`422 VALIDATION_FAILED`), hashes with `BCryptPasswordEncoder(12)`, saves `AuthProvider.LOCAL` user (`emailVerified = false`), and returns an app JWT.
- **Local Login (`POST /api/v1/auth/login`)**: Rejects `passwordHash == null` (Google-only accounts) or mismatched passwords (`401 INVALID_CREDENTIALS`), blocks `UserStatus.SUSPEND` (`403 FORBIDDEN`), and returns an app JWT.
- **Google Login & Signup (`POST /api/v1/auth/google`)**: Verifies Google ID tokens cryptographically via `spring-security-oauth2-jose` (`NimbusJwtDecoder`), auto-provisions new users (`AuthProvider.GOOGLE`, `emailVerified = true`, nullable `passwordHash`), or links existing verified local accounts by email.
- **Change Password (`POST /api/v1/auth/change-password`)**: Protected by JWT; rejects Google-only accounts (`passwordHash == null` -> `422 VALIDATION_FAILED`), verifies `currentPassword`, and saves the newly BCrypt-hashed password.
- **Tenant & Ownership Isolation**: Every workspace and document query scopes strictly by `ownerId` (`WorkspaceRepository`, `DocumentRepository`), and every vector in `pgvector` enforces `workspaceId` metadata filtering.

---

### 2. Document Upload & Ingestion Pipeline

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'background': '#ffffff', 'actorBkg': '#ffffff', 'actorBorder': '#1e293b', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'signalTextColor': '#0f172a', 'noteBkgColor': '#f8fafc', 'noteBorderColor': '#94a3b8' }}}%%
sequenceDiagram
    autonumber
    participant C as Client
    participant DS as DocumentService
    participant VAL as DocumentValidator
    participant B2 as B2StorageService (S3)
    participant ING as DocumentIngestionService
    participant STEPS as DocumentIngestionSteps
    participant PG as PostgreSQL + pgvector

    C->>DS: POST /workspaces/{wsId}/documents (PDF)
    DS->>VAL: Validate size, .pdf ext, Tika MIME, PDFBox & SHA-256
    DS->>PG: Check SHA-256 deduplication & workspace quota
    DS->>B2: Upload original PDF (w/{wsId}/d/{docId}/original/...)
    DS->>PG: Save Document (UPLOADED) & increment workspace counters
    Note over DS,ING: Triggered via TransactionSynchronization.afterCommit()
    DS->>ING: ingest(documentId, workspaceId)
    ING->>STEPS: extract() -> PDFBox text + scan guard (>= 100 chars/page)
    STEPS->>B2: Store extracted.txt (status = CHUNKING)
    ING->>STEPS: chunk() -> PdfChunker (500 tokens) + TokenCounter (JTokkit)
    STEPS->>PG: Save DocumentChunk rows (status = EMBEDDING)
    ING->>STEPS: embed() -> ChunkEmbeddingService (non-transactional)
    STEPS->>PG: VectorStore.add(batches) into pgvector
    ING->>STEPS: markReady() -> status = READY
    opt Any stage fails
        ING->>STEPS: discardVectors() & markFailed(code, message)
    end
```

- **Transaction Boundary Isolation (`DocumentIngestionService` + `DocumentIngestionSteps`)**:
  - `DocumentIngestionSteps` lives in a separate Spring bean from `DocumentIngestionService` so `@Transactional` methods (`extract`, `chunk`, `markReady`, `markFailed`) always pass through a real Spring AOP proxy.
  - **`embed(...)` is intentionally non-transactional**: holding a JPA transaction open during OpenAI embedding API calls would pin a HikariCP connection unnecessarily; `VectorStore.add` operates independently in batches (`app.embedding.batch-size`).
  - **Partial-Failure Cleanup**: If any stage throws, `discardVectors(documentId)` deletes already-written vectors before flipping the document to `DocumentStatus.FAILED`.

---

### 3. Domain Hierarchy & Database Schema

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
        +AuthProvider provider
        +String googleId
        +boolean emailVerified
    }
    class Workspace {
        +UUID ownerId
        +String name
        +String description
        +String color
        +int docCount
        +int chatCount
        +long bytesUsed
    }
    class Document {
        +Workspace workspace
        +UUID uploadedBy
        +String displayName
        +SourceType sourceType
        +String checksumSha256
        +String storageKey
        +String extractedKey
        +DocumentStatus status
        +Integer pageCount
        +Integer charCount
    }
    class DocumentChunk {
        +UUID documentId
        +int chunkIndex
        +String content
        +int tokenCount
        +int charStart
        +int charEnd
        +Integer pageNumber
    }

    BaseEntity <|-- AuditableEntity
    AuditableEntity <|-- SoftDeletable
    AuditableEntity <|-- User
    BaseEntity <|-- DocumentChunk
    SoftDeletable <|-- Workspace
    SoftDeletable <|-- Document
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'background': '#ffffff', 'primaryColor': '#ffffff', 'primaryBorderColor': '#1e293b', 'primaryTextColor': '#0f172a', 'lineColor': '#334155', 'secondaryColor': '#f8fafc' }}}%%
erDiagram
    USERS ||--o{ WORKSPACES : owns
    WORKSPACES ||--o{ DOCUMENTS : contains
    DOCUMENTS ||--o{ DOCUMENT_CHUNKS : splits_into
    USERS {
        uuid id PK
        varchar email UK
        varchar password_hash "NULL for Google-only"
        varchar full_name
        varchar role
        varchar status
        varchar provider "LOCAL | GOOGLE"
        varchar google_id UK
        boolean email_verified
        timestamp created_at
        timestamp updated_at
    }
    WORKSPACES {
        uuid id PK
        uuid owner_id FK
        varchar name
        varchar description
        varchar color
        int doc_count
        int chat_count
        bigint bytes_used
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }
    DOCUMENTS {
        uuid id PK
        uuid workspace_id FK
        uuid uploaded_by
        varchar display_name
        varchar original_filename
        varchar source_type
        varchar mime_type
        bigint size_bytes
        varchar checksum_sha256
        varchar storage_bucket
        text storage_key
        text extracted_key
        varchar status
        int page_count
        int char_count
        varchar error_code
        text error_message
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }
    DOCUMENT_CHUNKS {
        uuid id PK
        uuid document_id FK
        int chunk_index
        text content
        int token_count
        int char_start
        int char_end
        int page_number
        timestamp created_at
    }
```

- **Entity Auditing (`JpaAuditingConfig`)**:
  - `@EnableJpaAuditing` is isolated in `JpaAuditingConfig`, while `@ConfigurationPropertiesScan` sits in `PropertiesEnableConfig` / `AiResearchApplication`.
  - All JDBC timestamps are normalized to `UTC` (`spring.jpa.properties.hibernate.jdbc.time_zone: UTC`) with `open-in-view: false`.

---

### 4. Module-by-Module Component Breakdown

- **User & Auth (`com.noir.research.user`)**:
  - `AuthService`: `register` (email normalization, duplicate check, `CommonPassword` blocklist, BCrypt strength 12, JWT issuance), `login` (password match + Google-only guard + `UserStatus.SUSPEND` guard), `authenticateWithGoogle` (JWKS ID-token verification, auto-signup & local account linking), and `changePassword`.
  - `UserService` (`@Transactional(readOnly = true)`): `getById` and `workspaceCount`.
- **Workspace (`com.noir.research.workspace`)**:
  - `WorkspaceService`: `create` (case-insensitive per-owner uniqueness), `listForOwner`, `get` (owner + `deletedAt IS NULL`), `update`, `delete` (soft delete), `adjustCounters`, and `adjustChatCount`.
- **Document & Storage (`com.noir.research.document`)**:
  - `DocumentValidator`: enforces non-empty check, `maxFileBytes`, `.pdf` extension, Tika magic-byte MIME check (`application/pdf`), PDFBox encryption & `maxPdfPages` checks, and `SHA-256` checksum.
  - `B2StorageService` & `StorageKeyFactory`: S3-compatible Backblaze B2 operations (`put`, `get`, `getAsString`, `presignGet`, `delete`, `deleteByPrefix`, `exists`) with sanitized keys (`<prefix>/w/<wsId>/d/<docId>/original/<filename>` and `extracted.txt`).
  - `PdfTextExtractor`: extracts page-by-page text separated by `\f` via PDFBox `PDFTextStripper`.
  - `DocumentService`: handles SHA-256 deduplication per workspace, workspace byte quota validation, paginated search, presigned download URLs, paginated extracted text (`offset`/`limit`), failed document retries, and soft deletion + vector cleanup.
- **AI Chunking, Token Counting & Embedding (`com.noir.research.ai`)**:
  - `PdfChunker`: splits extracted text per page using Spring AI `TokenTextSplitter` (target `500` tokens, min `200` chars) and tracks exact `charStart`, `charEnd`, and `pageNumber`.
  - `TokenCounter`: counts exact LLM tokens using JTokkit (`ChatModelProperties.encoding()`).
  - `ChunkEmbeddingService` & `ChunkVectorMetadata`: maps chunks to Spring AI `Document` objects with deterministic UUID v3 IDs (`vectorId(documentId, chunkIndex)`) and metadata (`documentId`, `workspaceId`, `chunkIndex`, `pageNumber`, `charStart`, `charEnd`), writing batches to `VectorStore` (`pgvector`).
- **Common Envelope & Error Handling (`com.noir.research.common`)**:
  - `ApiResponse<T>` (`{ success, data, error, traceId, timeStamp }`), `PageResponse<T>` (`items, page, size, totalElements, totalPages, last`), and `GlobalExceptionHandler` (`@RestControllerAdvice`).

---

### 5. REST API Endpoints

| Method | Endpoint | Auth | Rate Limit | Request / Params | Response (`ApiResponse<T>`) |
|---|---|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | 3 / hr | `RegisterRequest` | `200 OK` -> `AuthResponse(accessToken, UserResponse)` |
| `POST` | `/api/v1/auth/login` | Public | 5 / min | `LoginRequest` | `200 OK` -> `AuthResponse(accessToken, UserResponse)` |
| `POST` | `/api/v1/auth/google` | Public | 10 / min | `GoogleAuthRequest` | `200 OK` -> `AuthResponse(accessToken, UserResponse)` |
| `POST` | `/api/v1/auth/change-password` | Bearer JWT | 120 / min | `ChangePasswordRequest` | `200 OK` -> `Void` |
| `GET` | `/api/v1/users/me` | Bearer JWT | 120 / min | — | `200 OK` -> `MeResponse(UserResponse, workspaceCount)` |
| `POST` | `/api/v1/workspaces` | Bearer JWT | 120 / min | `CreateWorkspaceRequest` | `201 Created` -> `WorkspaceResponse` |
| `GET` | `/api/v1/workspaces` | Bearer JWT | 120 / min | — | `200 OK` -> `List<WorkspaceResponse>` |
| `GET` | `/api/v1/workspaces/{wsId}` | Bearer JWT | 120 / min | — | `200 OK` -> `WorkspaceResponse` |
| `PATCH` | `/api/v1/workspaces/{wsId}` | Bearer JWT | 120 / min | `UpdateWorkspaceRequest` | `200 OK` -> `WorkspaceResponse` |
| `DELETE` | `/api/v1/workspaces/{wsId}` | Bearer JWT | 120 / min | — | `200 OK` -> `Void` (Soft Delete) |
| `POST` | `/api/v1/workspaces/{wsId}/documents` | Bearer JWT | 20 / hr | Multipart `file`, optional `displayName` | `201 Created` -> `DocumentResponse` |
| `GET` | `/api/v1/workspaces/{wsId}/documents` | Bearer JWT | 120 / min | `status`, `sourceType`, `q`, `Pageable` | `200 OK` -> `PageResponse<DocumentResponse>` |
| `GET` | `/api/v1/documents/{docId}` | Bearer JWT | 120 / min | — | `200 OK` -> `DocumentResponse` |
| `GET` | `/api/v1/documents/{docId}/download` | Bearer JWT | 120 / min | — | `200 OK` -> `PresignedUrlResponse` |
| `GET` | `/api/v1/documents/{docId}/content` | Bearer JWT | 120 / min | `offset` (0), `limit` (20000) | `200 OK` -> `DocumentContentResponse` |
| `POST` | `/api/v1/documents/{docId}/retry` | Bearer JWT | 120 / min | — | `200 OK` -> `DocumentResponse` |
| `DELETE` | `/api/v1/documents/{docId}` | Bearer JWT | 120 / min | — | `200 OK` -> `Void` (Soft Delete + Vector Cleanup) |

---

### 6. Standardized `ErrorCode` Catalog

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
| **AI & Vector Store** | Spring AI `2.1.0` (`spring-ai-commons`, `openai`, `pgvector`) |
| **Token Counting** | JTokkit `1.1.0` |
| **Authentication** | JJWT `0.12.6` + BCrypt (`12`) + `spring-security-oauth2-jose` (Google JWKS) |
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
- **Why We Use It**: Native Java token-bucket algorithm with lock-free thread safety, exact `Bandwidth` / `Refill` control per endpoint, zero external infrastructure required in single-node mode, and seamless migration to Redis/Hazelcast distributed buckets.
- **Alternatives**: **Resilience4j RateLimiter**, **Redis + Lua / Spring Cloud Gateway**, or **Nginx / Cloudflare** edge throttling.

### 2. Apache PDFBox (`pdfbox:3.0.8`) — PDF Validation & Text Extraction
- **Where & How Used**: `DocumentValidator` checks encryption and page limits (`800`); `PdfTextExtractor` extracts page-delimited (`\f`) text via `PDFTextStripper`.
- **Why We Use It**: Permissive **Apache 2.0 license**, pure Java (no native OS binaries), actively maintained v3.x API, and handles both structural PDF checks and text extraction.
- **Alternatives**: **iText (7/8)** (AGPL / commercial license), **OpenPDF** (LGPL/MPL), or a Python **PyMuPDF** microservice.

### 3. Apache Tika (`tika-core:4.3.0`) — Magic-Byte MIME Detection
- **Where & How Used**: `DocumentValidator.detectMime(...)` inspects binary headers + filenames before accepting uploads, rejecting disguised files with `415 CONTENT_MISMATCH`.
- **Why We Use It**: Prevents extension spoofing by checking actual file magic bytes (`%PDF-`) with minimal footprint (`tika-core`).
- **Alternatives**: `Files.probeContentType` / Servlet `getContentType()` (header/extension-based, easily spoofed) or `jMimeMagic`.

### 4. Spring AI (`2.1.0`) + JTokkit (`1.1.0`) — Chunking, Token Counting & `pgvector` Store
- **Where & How Used**: `PdfChunker` uses Spring AI's `TokenTextSplitter`; `TokenCounter` uses JTokkit (`EncodingType`); `ChunkEmbeddingService` batches chunks into Spring AI's `VectorStore` (`PgVectorStore` + OpenAI `text-embedding-3-small`).
- **Why We Use It**: Native Spring Boot 4 integration (`spring-ai-bom:2.1.0`), provider-agnostic `VectorStore` & `EmbeddingModel` abstractions, and exact client-side token budgeting with JTokkit before calling LLM APIs.
- **Alternatives**: **LangChain4j**, direct OpenAI HTTP clients + custom JDBC `pgvector` SQL, or **LlamaIndex / LangChain** Python services.

### 5. AWS SDK S3 (`s3:2.60.4`) + Backblaze B2 — Object Storage
- **Where & How Used**: `S3Config` wires `S3Client` and `S3Presigner` against Backblaze B2; `B2StorageService` handles uploads (`put`), downloads (`get`, `getAsString`), deletions, and time-limited `presignGet` URLs.
- **Why We Use It**: Keeps raw PDFs and extracted text out of PostgreSQL; **Backblaze B2** is S3-compatible at lower storage/egress cost while keeping the code portable across any S3 provider.
- **Alternatives**: **Amazon S3**, **Cloudflare R2**, **MinIO** (self-hosted Docker S3), or local disk / PostgreSQL `bytea`.

### 6. JJWT (`0.12.6`) + BCrypt (Strength `12`) + `spring-security-oauth2-jose` — Auth, Google OAuth & Password Security
- **Where & How Used**: `JwtService` + `JwtAuthFilter` issue and verify stateless HMAC-SHA access tokens; `SecurityConfig` configures `BCryptPasswordEncoder(12)`; `GoogleIdTokenVerifierImpl` uses `NimbusJwtDecoder` (`spring-security-oauth2-jose`) to verify Google ID tokens against Google's JWKS endpoint.
- **Why We Use It**: Stateless JWT avoids session lookups per request while embedding `userId`, `email`, and `role` (`AuthPrincipal`). Using `NimbusJwtDecoder` directly verifies Google ID tokens cryptographically without heavy Google API client dependencies. BCrypt adds built-in salting and configurable work factor (`12`).
- **Alternatives**: **Spring Security OAuth2 Client (`oauth2Login`)** (server-side redirect flow with HTTP sessions), **`com.google.api-client:google-api-client` (`GoogleIdTokenVerifier`)**, **Spring Session + Redis**, and **Argon2id / scrypt** for password hashing.

### 7. PostgreSQL 16 + `pgvector` — Relational & Vector Store
- **Where & How Used**: Containerized via `docker-compose.yml` (port `5442:5432`) storing `users`, `workspaces`, `documents`, `document_chunks`, and pgvector HNSW cosine-distance embeddings.
- **Why We Use It**: Keeps ACID relational data and vector similarity search in **one database**, eliminating dual-write sync issues and separate backup pipelines.
- **Alternatives**: **Qdrant**, **Pinecone**, **Milvus**, **Weaviate**, or **Elasticsearch / OpenSearch**.

### 8. Spring Data JPA / Hibernate (`open-in-view: false`, UTC) & SHA-256 Checksums
- **Where & How Used**: `BaseEntity`, `AuditableEntity`, `SoftDeletable`, repositories, and `DocumentValidator.sha256(...)`.
- **Why We Use It**: Rapid CRUD and `@EntityListeners` auditing without OSIV connection holding; SHA-256 (`DigestInputStream`) deduplicates identical PDFs per workspace.
- **Alternatives**: **jOOQ** or **Spring Data JDBC**; **BLAKE3** or **MD5/SHA-1** (weaker).

---

## 📁 Project Structure

```text
ai-research/
├── docker-compose.yml                              # PostgreSQL 16 + pgvector container
├── pom.xml                                         # Maven dependencies & Spring AI BOM
├── README.md                                       # Architecture & LLD documentation
└── src/
    ├── main/
    │   ├── java/com/noir/research/
    │   │   ├── AiResearchApplication.java
    │   │   ├── ai/                                 # AI & RAG pipeline
    │   │   │   ├── chunk/
    │   │   │   │   ├── Chunk.java
    │   │   │   │   ├── Chunker.java
    │   │   │   │   ├── DocumentChunk.java
    │   │   │   │   ├── DocumentChunkRepository.java
    │   │   │   │   └── PdfChunker.java
    │   │   │   ├── embed/
    │   │   │   │   ├── ChunkEmbeddingService.java
    │   │   │   │   └── ChunkVectorMetadata.java
    │   │   │   ├── token/
    │   │   │   │   └── TokenCounter.java
    │   │   │   ├── chat/                           # Planned RAG chat endpoints
    │   │   │   ├── context/                        # Planned prompt context assembly
    │   │   │   └── retrive/                        # Planned vector similarity retrieval
    │   │   ├── common/                             # Entities, ApiResponse, PageResponse & GlobalExceptionHandler
    │   │   │   ├── ApiError.java
    │   │   │   ├── ApiException.java
    │   │   │   ├── ApiResponse.java
    │   │   │   ├── AuditableEntity.java
    │   │   │   ├── BaseEntity.java
    │   │   │   ├── ErrorCode.java
    │   │   │   ├── GlobalExceptionHandler.java
    │   │   │   ├── PageResponse.java
    │   │   │   └── SoftDeletable.java
    │   │   ├── config/                             # Auditing, CORS, S3 & typed properties
    │   │   │   ├── ChatModelProperties.java
    │   │   │   ├── CorsConfig.java
    │   │   │   ├── EmbeddingProperties.java
    │   │   │   ├── GoogleProperties.java
    │   │   │   ├── JpaAuditingConfig.java
    │   │   │   ├── JwtProperties.java
    │   │   │   ├── LimitsProperties.java
    │   │   │   ├── PropertiesEnableConfig.java
    │   │   │   ├── S3Config.java
    │   │   │   └── StorageProperties.java
    │   │   ├── document/                           # Document upload, extraction, ingestion & B2 storage
    │   │   │   ├── Document.java
    │   │   │   ├── DocumentController.java
    │   │   │   ├── DocumentIngestionService.java
    │   │   │   ├── DocumentIngestionSteps.java
    │   │   │   ├── DocumentRepository.java
    │   │   │   ├── DocumentService.java
    │   │   │   ├── DocumentStatus.java
    │   │   │   ├── DocumentValidator.java
    │   │   │   ├── SourceType.java
    │   │   │   ├── dto/
    │   │   │   │   ├── DocumentContentResponse.java
    │   │   │   │   ├── DocumentResponse.java
    │   │   │   │   └── PresignedUrlResponse.java
    │   │   │   ├── extract/
    │   │   │   │   ├── ExtractionResult.java
    │   │   │   │   └── PdfTextExtractor.java
    │   │   │   └── storage/
    │   │   │       ├── B2StorageService.java
    │   │   │       ├── PresignedUrl.java
    │   │   │       ├── StorageKeyFactory.java
    │   │   │       └── StorageService.java
    │   │   ├── security/                           # Security filter chain, JWT, Google verifier & rate limiting
    │   │   │   ├── AuthPrincipal.java
    │   │   │   ├── CurrentUser.java
    │   │   │   ├── CurrentUserArgumentResolver.java
    │   │   │   ├── CustomUserImplementation.java
    │   │   │   ├── GoogleIdTokenClaims.java
    │   │   │   ├── GoogleIdTokenVerifierImpl.java
    │   │   │   ├── GoogleTokenVerifier.java
    │   │   │   ├── JwtAuthFilter.java
    │   │   │   ├── JwtService.java
    │   │   │   ├── RateLimitFilter.java
    │   │   │   ├── RestAccessDeniedHandler.java
    │   │   │   ├── RestAuthEntryPoint.java
    │   │   │   ├── SecurityConfig.java
    │   │   │   └── WebMvcConfig.java
    │   │   ├── user/                               # Auth & user profile module
    │   │   │   ├── AuthController.java
    │   │   │   ├── AuthProvider.java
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
    │   │   │       ├── GoogleAuthRequest.java
    │   │   │       ├── LoginRequest.java
    │   │   │       ├── MeResponse.java
    │   │   │       ├── RegisterRequest.java
    │   │   │       └── UserResponse.java
    │   │   └── workspace/                          # Workspace CRUD & usage counters
    │   │       ├── Workspace.java
    │   │       ├── WorkspaceController.java
    │   │       ├── WorkspaceRepository.java
    │   │       ├── WorkspaceService.java
    │   │       └── dto/
    │   │           ├── CreateWorkspaceRequest.java
    │   │           ├── UpdateWorkspaceRequest.java
    │   │           └── WorkspaceResponse.java
    │   └── resources/
    │       └── application.yaml
    └── test/
        └── java/com/noir/research/
            ├── AiResearchApplicationTests.java
            ├── security/SecurityLogicTest.java
            └── user/
                ├── AuthEndpointsIntegrationTest.java
                └── GoogleAuthUnitTest.java
```

---

## ⚙️ Getting Started & Testing

### Prerequisites
- **JDK 21+**
- **Docker & Docker Compose**
- **OpenAI API key** (`OPEN_API_KEY` env var for live embeddings/chat; local fallback `test-key` is configured for offline tests)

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
Runs on port **`5000`**.

### 3. Run Tests
```bash
# Run security & Google auth unit/MockMvc tests (no Docker/DB required)
.\mvnw.cmd test -Dtest=GoogleAuthUnitTest,SecurityLogicTest

# Run full test suite including PostgreSQL integration tests (requires Docker PostgreSQL)
.\mvnw.cmd test
```
- `SecurityLogicTest`: verifies `JwtService`, `JwtAuthFilter`, `RateLimitFilter` (`login` + `google_auth` quotas), `CurrentUserArgumentResolver`, `RestAuthEntryPoint`, `RestAccessDeniedHandler`, `CorsConfig`, `BCryptPasswordEncoder(12)`, `CustomUserImplementation`, and `GoogleIdTokenVerifierImpl`.
- `GoogleAuthUnitTest`: verifies Google signup, local-account linking, suspended/unverified-email rejection, and Google-only password guards.
- `AuthEndpointsIntegrationTest`: runs against PostgreSQL and verifies registration, login, Google auth/linking, `/users/me`, password change, duplicate/common-password rejections, DTO validation, and Bucket4j rate limiting.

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

3. **Google Login / Signup** (`POST /api/v1/auth/google`):
```bash
curl -X POST http://localhost:5000/api/v1/auth/google \
  -H "Content-Type: application/json" \
  -d '{
    "idToken": "<GOOGLE_ID_TOKEN>"
  }'
```

4. **Fetch Authenticated Profile** (`GET /api/v1/users/me`):
```bash
curl http://localhost:5000/api/v1/users/me \
  -H "Authorization: Bearer <ACCESS_TOKEN>"
```

5. **Create a Workspace** (`POST /api/v1/workspaces`):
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

6. **Upload a PDF Document** (`POST /api/v1/workspaces/{wsId}/documents`):
```bash
curl -X POST http://localhost:5000/api/v1/workspaces/<WORKSPACE_ID>/documents \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -F "file=@./paper.pdf" \
  -F "displayName=Attention Is All You Need"
```

7. **Standardized Error Response Envelope (`ApiResponse`)**:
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
| `spring.ai.openai.api-key` | `${OPEN_API_KEY:test-key}` | OpenAI API key for chat & embeddings |
| `spring.ai.openai.chat.options.model` | `gpt-4o-mini` | Chat model (`temperature: 0.1`) |
| `spring.ai.openai.embedding.model` | `text-embedding-3-small` | Embedding model (`1536` dimensions) |
| `spring.ai.vectorstore.pgvector.*` | `hnsw`, `cosine-distance`, `1536` | pgvector index & schema auto-initialization |
| `app.jwt.secret` | `${JWT_SECRET:...}` | Base64-encoded HMAC secret for JJWT signing |
| `app.jwt.access-ttl` | `15m` | Access token expiration duration |
| `app.cors.allowed-origins` | `http://localhost:5173` | Allowed frontend origins for `/api/**` |
| `app.google.client-id` | `${GOOGLE_CLIENT_ID:}` | Google OAuth Client ID (`aud` check for Google ID tokens) |
| `app.storage.*` | Backblaze B2 (`us-east-005`) | S3-compatible endpoint, bucket, prefix & credentials |
| `app.limits.*` | `25 MB` file / `500 MB` ws / `800` pages | Upload size, workspace quota & PDF page limits |
| `app.embedding.batch-size` | `100` | Vector batch size per `VectorStore.add` call |
| `app.chat.*` | `128k` ctx / `CL100K_BASE` | Token budget, evidence threshold & JTokkit encoding |

### Inspecting PostgreSQL & `pgvector` in Docker
```bash
docker exec -it ai-research-postgres-1 psql -U vikas -d ai_research
# Inside psql:
\dt          # List tables (users, workspaces, documents, document_chunks, vector_store)
\dx          # Verify installed extensions (vector)
```

---

## 🗺️ Roadmap

- [x] Domain hierarchy (`BaseEntity`, `AuditableEntity`, `SoftDeletable`) & `GlobalExceptionHandler`.
- [x] Stateless JWT authentication (`JwtService`, `JwtAuthFilter`, `@CurrentUser`) & Bucket4j `RateLimitFilter`.
- [x] Auth & user endpoints (`/register`, `/login`, `/google`, `/change-password`, `/users/me`) + unit, security & integration tests.
- [x] Workspace CRUD module (`/api/v1/workspaces`) with soft delete & storage/chat counters.
- [x] Document upload, validation (Tika + PDFBox + SHA-256), and Backblaze B2 S3 storage (`/api/v1/workspaces/*/documents`, `/api/v1/documents/*`).
- [x] PDF text extraction (`PdfTextExtractor`), token-aware chunking (`PdfChunker` + `TokenCounter`), and `pgvector` embedding pipeline (`DocumentIngestionService`, `ChunkEmbeddingService`).
- [ ] Workspace & document integration tests (`WorkspaceEndpointsIntegrationTest`, `DocumentEndpointsIntegrationTest`).
- [ ] Vector similarity retrieval (`ai/retrive`) & RAG context builder (`ai/context`).
- [ ] Conversational RAG chat module (`ai/chat`) + `ChatDocumentRepository` cleanup wiring in `DocumentService.delete`.
- [ ] OpenAPI / Swagger UI configuration.

---

## 📄 License
This project is licensed under the MIT License - see the LICENSE file for details.
