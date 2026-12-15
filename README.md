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
    RL->>RL: Resolve bucket key (user:id or ip:addr)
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
  - Protected routes: `/api/v1/auth/change-password`, `/api/v1/users/me`, `/api/v1/workspaces/**`, `/api/v1/documents/**`, and all other paths.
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
        varchar password_hash
        varchar full_name
        varchar role
        varchar status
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
  - `AuthService`: `register` (email normalization, duplicate check, `CommonPassword` blocklist, BCrypt strength 12, JWT issuance), `login` (password match + `UserStatus.SUSPEND` guard), and `changePassword`.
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

### 6. JJWT (`0.12.6`) + BCrypt (Strength `12`) — Auth & Password Security
- **Where & How Used**: `JwtService` + `JwtAuthFilter` issue and verify stateless HMAC-SHA access tokens; `SecurityConfig` configures `BCryptPasswordEncoder(12)`.
- **Why We Use It**: Stateless JWT avoids session lookups per request while embedding `userId`, `email`, and `role` (`AuthPrincipal`). BCrypt adds built-in salting and configurable work factor (`12`).
- **Alternatives**: **Spring Security OAuth2 Resource Server + Nimbus JOSE+JWT**, **Auth0 `java-jwt`**, **Spring Session + Redis**, and **Argon2id / scrypt**.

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
            └── user/AuthEndpointsIntegrationTest.java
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

5. **Upload a PDF Document** (`POST /api/v1/workspaces/{wsId}/documents`):
```bash
curl -X POST http://localhost:5000/api/v1/workspaces/<WORKSPACE_ID>/documents \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -F "file=@./paper.pdf" \
  -F "displayName=Attention Is All You Need"
```

6. **Standardized Error Response Envelope (`ApiResponse`)**:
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
- [x] Auth & user endpoints (`/register`, `/login`, `/change-password`, `/users/me`) + integration tests.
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
