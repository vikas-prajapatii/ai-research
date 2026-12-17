# Noir Ask — AI Research Platform

[![Java](https://img.shields.io/badge/Java-21-orange.svg)](https://www.oracle.com/java/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.1.2-brightgreen.svg)](https://spring.io/projects/spring-boot)
[![Spring AI](https://img.shields.io/badge/Spring%20AI-2.1.0-purple.svg)](https://spring.io/projects/spring-ai)
[![Spring Security](https://img.shields.io/badge/Spring%20Security-JWT%20%2B%20Bucket4j%20%2B%20OAuth2-green.svg)](https://spring.io/projects/spring-security)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16%20%2B%20pgvector-blue.svg)](https://github.com/pgvector/pgvector)
[![React](https://img.shields.io/badge/React-19%20%2B%20Vite%208-61DAFB.svg)](https://react.dev/)
[![Docker](https://img.shields.io/badge/Docker-Enabled-blue.svg)](https://www.docker.com/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**Noir Ask** is a full-stack Retrieval-Augmented Generation (RAG) research assistant built with **Java 21**, **Spring Boot 4.1.2**, **Spring AI 2.1.0**, **PostgreSQL 16 + pgvector**, **Backblaze B2 (AWS S3 SDK)**, and a **React 19 + Vite 8 + Tailwind CSS v4** frontend. Users can sign up with email OTP verification or Google OAuth, reset forgotten passwords via HTML emails, organize isolated research workspaces, upload PDFs into cloud object storage, semantically search document passages, and ask follow-up questions answered strictly from cited sources.

---

## 📌 High-Level Architecture

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'background': '#ffffff', 'primaryColor': '#ffffff', 'primaryBorderColor': '#1e293b', 'primaryTextColor': '#0f172a', 'lineColor': '#334155', 'secondaryColor': '#f8fafc', 'tertiaryColor': '#ffffff', 'clusterBkg': '#f8fafc', 'clusterBorder': '#94a3b8' }}}%%
flowchart TD
    Frontend["Noir Ask Frontend (React 19 + Vite 8, localhost:5173)\n- Auth, OTP Verify, Password Strength, Reset & Google Sign-In\n- Workspaces, PDF Library, Grounded Chat & Citation Viewer"] --> Security["Security Filter Chain\n1. CorsConfig (http://localhost:5173)\n2. RateLimitFilter (Bucket4j)\n3. JwtAuthFilter (JJWT 0.12.6)\n4. Stateless Session & RestAuthEntryPoint"]
    Security --> Resolver["CurrentUserArgumentResolver\n(@CurrentUser UUID / AuthPrincipal)"]
    Resolver --> Controllers["REST Controllers (Port 5000 + OpenAPI /swagger-ui.html)"]

    subgraph CoreModules["Backend Core Modules"]
        AuthMod["Auth & User Module\n- /api/v1/auth/** (JWT, Google, OTP, Reset)\n- /api/v1/users/me & EmailService (HTML SMTP)"]
        WorkspaceMod["Workspace Module\n- /api/v1/workspaces/**\n- Soft Delete & Storage/Chat Counters"]
        DocMod["Document & Async Ingestion Module\n- /api/v1/workspaces/*/documents & /documents/*\n- Tika + PDFBox + B2 Storage + @Async Virtual Threads"]
        ChatMod["Chat & Message Module\n- /api/v1/workspaces/*/chats & /chats/*/messages\n- Document Scoping & Cursor Pagination"]
        CommonMod["Common & Error Layer\n- ApiResponse / PageResponse / CursorPage\n- GlobalExceptionHandler / BaseEntity"]
    end

    subgraph AIPipeline["AI & RAG Pipeline"]
        Chunking["ai/chunk & ai/token\n- PdfChunker (TokenTextSplitter)\n- TokenCounter (JTokkit)"]
        Embedding["ai/embed\n- ChunkEmbeddingService\n- Batch pgvector Upsert/Delete"]
        Retrieval["ai/retrieve\n- ChunkRetrievalService & ChunkSearchService\n- /api/v1/workspaces/*/search"]
        RAGChat["ai/context & ai/chat\n- ContextAssembler (Token Budget + Citations)\n- RagAnswerService -> AnswerGenerator -> ChatTurnService"]
    end

    Controllers --> AuthMod
    Controllers --> WorkspaceMod
    Controllers --> DocMod
    Controllers --> ChatMod
    Controllers --> Retrieval
    DocMod --> Chunking
    Chunking --> Embedding
    ChatMod --> RAGChat
    RAGChat --> Retrieval
    AuthMod --> CommonMod
    WorkspaceMod --> CommonMod
    DocMod --> CommonMod
    ChatMod --> CommonMod

    B2[("Backblaze B2 Object Storage\n(AWS SDK S3 + Presigned URLs)")]
    Postgres[("PostgreSQL 16 + pgvector\n(Relational + vector_store HNSW)")]
    OpenAI[("OpenAI API\n(text-embedding-3-small + gpt-4o-mini)")]
    SMTP[("Gmail / SMTP Server\n(HTML OTP & Password Reset)")]

    DocMod --> B2
    AuthMod --> SMTP
    CommonMod --> Postgres
    Embedding --> Postgres
    Retrieval --> Postgres
    Embedding --> OpenAI
    Retrieval --> OpenAI
    RAGChat --> OpenAI
```

---

## 📐 Low-Level Design (LLD)

### 1. Security, Rate Limiting, Email OTP & Password Reset Flow

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'background': '#ffffff', 'actorBkg': '#ffffff', 'actorBorder': '#1e293b', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'signalTextColor': '#0f172a', 'noteBkgColor': '#f8fafc', 'noteBorderColor': '#94a3b8' }}}%%
sequenceDiagram
    autonumber
    participant C as Client (Noir Ask)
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
            AR->>CTRL: Invoke Controller -> Service
            alt ApiException / BadCredentials / MethodArgumentNotValid / MVC client error
                CTRL->>EX: Handle exception
                EX-->>C: Mapped HTTP Status + ApiResponse.error(traceId)
            else Success
                CTRL-->>C: 200 / 201 + ApiResponse.ok(data)
            end
        end
    end
```

#### Security & Auth Pipeline Details
1. **CORS (`CorsConfig`)**:
   - Registers `/api/**` with `app.cors.allowed-origins` (`http://localhost:5173`), methods `GET, POST, PATCH, DELETE, OPTIONS`, headers `Authorization, Content-Type`, `allowCredentials = true`, and `maxAge = 3600s`.
2. **Stateless Security Filter Chain (`SecurityConfig`)**:
   - Configures `SessionCreationPolicy.STATELESS`, disables CSRF, and registers `FilterRegistrationBean` with `setEnabled(false)` for both `JwtAuthFilter` and `RateLimitFilter` so Spring Boot never runs them outside `SecurityFilterChain`.
   - Public endpoints (`permitAll`): `/api/v1/auth/register`, `/api/v1/auth/login`, `/api/v1/auth/google`, `/api/v1/auth/verify-email`, `/api/v1/auth/resend-otp`, `/api/v1/auth/forgot-password`, `/api/v1/auth/reset-password`, `/actuator/health/**`, `/v3/api-docs/**`, `/swagger-ui/**`, `/swagger-ui.html`.
   - Protected endpoints (`authenticated`): `/api/v1/auth/change-password`, `/api/v1/users/me`, `/api/v1/workspaces/**`, `/api/v1/documents/**`, `/api/v1/chats/**`.
3. **Bucket4j Rate Limiting (`RateLimitFilter`)**:
   - Keys by `user:<userId>` (when valid Bearer JWT is present) or `ip:<clientIp>`.
   - Quotas:
     - `POST /api/v1/auth/login`: **5 / min**
     - `POST /api/v1/auth/register`: **3 / hr**
     - `POST /api/v1/auth/google`: **10 / min**
     - `POST /api/v1/auth/verify-email`: **10 / min**
     - `POST /api/v1/auth/resend-otp`: **3 / min**
     - `POST /api/v1/auth/forgot-password`: **5 / min**
     - `POST /api/v1/auth/reset-password`: **5 / min**
     - `POST /api/v1/workspaces/*/documents`: **20 / hr**
     - General `/api/v1/**`: **120 / min**
4. **Signup Email OTP Verification (`EmailOtp`, `AuthService`, `EmailService`)**:
   - `POST /api/v1/auth/register` generates a 6-digit OTP via `SecureRandom`, stores its **SHA-256 hash** in `email_otps` (`10m` TTL, invalidating previous active OTPs), emails a styled HTML OTP card via `EmailService`, and creates the user with `emailVerified = false`.
   - `POST /api/v1/auth/verify-email` verifies the code in constant time (`MessageDigest.isEqual`), tracks failed attempts (locks after `5` wrong tries), marks `emailVerified = true`, and issues a fresh JWT (`AuthResponse`).
   - `POST /api/v1/auth/resend-otp` invalidates prior OTPs and sends a fresh 6-digit code.
5. **Forgot & Reset Password (`PasswordResetToken`, `AuthService`, `EmailService`)**:
   - `POST /api/v1/auth/forgot-password` generates a 32-byte URL-safe random token, stores its **SHA-256 hash** in `password_reset_tokens` (`15m` TTL), and sends an HTML reset button linking to `${FRONTEND_BASE_URL}/reset-password?token=<rawToken>`. Always returns `200 OK` with a generic message to prevent email enumeration.
   - `POST /api/v1/auth/reset-password` validates the single-use unexpired token, checks `CommonPassword.LIST`, BCrypt-hashes (`12`) the new password, marks `emailVerified = true`, and consumes the token.
6. **Google OAuth (`POST /api/v1/auth/google`) & Default Admin Seeder (`DataInitializationComponent`)**:
   - `GoogleIdTokenVerifierImpl` verifies Google ID tokens via `NimbusJwtDecoder` (JWKS + `iss` + `aud`), auto-provisioning `AuthProvider.GOOGLE` users or linking local accounts.
   - `DataInitializationComponent` seeds a default `ADMIN` account on startup when absent (`app.admin.email` / `app.admin.password`).
7. **Exception Normalization (`GlobalExceptionHandler`)**:
   - Handles `ApiException`, `BadCredentialsException`, `MethodArgumentNotValidException` (`422`), `MethodArgumentTypeMismatchException` (`400`), `HttpMessageNotReadableException` (`400`), `MissingServletRequestPartException` / `MissingServletRequestParameterException` (`400`), `HttpRequestMethodNotSupportedException` (`405`), `NoResourceFoundException` (`404`), `MaxUploadSizeExceededException` (`413`), and fallback `Exception` (`500`).

---

### 2. Async Document Upload & Ingestion Pipeline

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'background': '#ffffff', 'actorBkg': '#ffffff', 'actorBorder': '#1e293b', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'signalTextColor': '#0f172a', 'noteBkgColor': '#f8fafc', 'noteBorderColor': '#94a3b8' }}}%%
sequenceDiagram
    autonumber
    participant C as Client
    participant DS as DocumentService
    participant VAL as DocumentValidator
    participant B2 as B2StorageService (S3)
    participant ING as DocumentIngestionService (@Async)
    participant STEPS as DocumentIngestionSteps (REQUIRES_NEW)
    participant PG as PostgreSQL + pgvector

    C->>DS: POST /workspaces/{wsId}/documents (PDF)
    DS->>VAL: Validate size, .pdf ext, Tika MIME, PDFBox & SHA-256
    DS->>PG: Check SHA-256 deduplication & workspace quota
    DS->>B2: Upload original PDF (w/{wsId}/d/{docId}/original/...)
    DS->>PG: Save Document (UPLOADED) & increment workspace counters
    DS-->>C: 201 Created (DocumentResponse)
    Note over DS,ING: Triggered after commit on virtual-thread executor
    DS->>ING: @Async ingest(documentId, workspaceId)
    ING->>STEPS: extract() -> PDFBox text + scan guard (>= 100 chars/page)
    STEPS->>B2: Store extracted.txt (status = CHUNKING)
    ING->>STEPS: chunk() -> PdfChunker (500 tokens) + TokenCounter (JTokkit)
    STEPS->>PG: Replace & save DocumentChunk rows (status = EMBEDDING)
    ING->>STEPS: embed() -> ChunkEmbeddingService (non-transactional)
    STEPS->>PG: VectorStore.add(batches) into pgvector vector_store
    ING->>STEPS: markReady() -> status = READY
    opt Any stage fails
        ING->>STEPS: discardVectors() & markFailed(code, message)
    end
```

- **Virtual Threads (`AsyncConfig`)**: `@EnableAsync` configures `Executors.newVirtualThreadPerTaskExecutor()` so blocking B2 I/O and OpenAI embedding calls do not tie up Tomcat request threads or platform threads.
- **Transaction Safety**: `DocumentIngestionService.ingest(...)` runs asynchronously after `TransactionSynchronization.afterCommit()` and delegates each stage to `DocumentIngestionSteps` with `@Transactional(propagation = Propagation.REQUIRES_NEW)` (`extract`, `chunk`, `markReady`, `markFailed`), while `embed` runs outside any database transaction to avoid pinning HikariCP connections across OpenAI network calls.

---

### 3. Conversational RAG Retrieval, Context Assembly & Grounded Answering

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'background': '#ffffff', 'actorBkg': '#ffffff', 'actorBorder': '#1e293b', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'signalTextColor': '#0f172a', 'noteBkgColor': '#f8fafc', 'noteBorderColor': '#94a3b8' }}}%%
sequenceDiagram
    autonumber
    participant C as Client
    participant MC as MessageController
    participant CTS as ChatTurnService (Non-Transactional)
    participant MS as MessageService
    participant RAG as RagAnswerService
    participant RET as ChunkRetrievalService
    participant CTX as ContextAssembler
    participant GEN as AnswerGenerator (ChatClient)
    participant PG as PostgreSQL + pgvector

    C->>MC: POST /api/v1/chats/{chatId}/messages { content }
    MC->>CTS: ask(chatId, userId, question)
    CTS->>MS: create(chatId, userId, question) -> Persist USER turn (seq N)
    CTS->>RAG: answer(chat, userMessage)
    RAG->>PG: Load attached ChatDocument IDs (empty = whole workspace)
    RAG->>RET: retrieve(workspaceId, question, scope, null)
    RET->>PG: VectorStore.similaritySearch(workspaceId + docIds filter, threshold)
    RET-->>RAG: List<RetrievedChunk>
    RAG->>MS: historyBefore(chatId, seq N, 20) & trim to historyBudget tokens
    RAG->>CTX: assemble(question, chunks, historyTokens)
    alt !context.grounded() (no evidence above floor)
        RAG-->>CTS: GroundedAnswer(NO_EVIDENCE_REPLY, [], grounded=false)
    else Grounded evidence available
        CTX-->>RAG: PromptContext(numbered [n] sources, List<Citation>, truncated)
        RAG->>GEN: generate(question, context, history)
        GEN-->>RAG: Grounded answer with [1], [2] markers
    end
    CTS->>MS: appendAssistant(chatId, userId, reply, COMPLETE/FAILED) -> seq N+1
    CTS-->>MC: Turn(userMessage, assistantMessage, GroundedAnswer)
    MC-->>C: 201 Created ChatTurnResponse
```

- **Fail-Safe Persistence (`ChatTurnService`)**: `ask(...)` is deliberately non-`@Transactional` so the user's question is committed before calling OpenAI; if generation throws, a `MessageStatus.FAILED` assistant turn is saved instead of rolling back the user's message.
- **No-Evidence Grounding Guard (`RagAnswerService` + `ContextAssembler`)**:
  - If `ChunkRetrievalService` returns no chunks above `app.chat.min-evidence-score` (`0.35`), `AnswerGenerator` is **never called** and a deterministic `NO_EVIDENCE_REPLY` is returned so the LLM cannot hallucinate from pretraining memory.
  - `ContextAssembler` greedily admits highest-scoring chunks within the remaining context window (`contextWindow - maxOutputTokens - systemPromptReserve - questionTokens - historyTokens`) and then sorts admitted chunks by `(documentId, chunkIndex)` so passages from the same PDF read continuously.

---

### 4. Domain Hierarchy & Database Schema

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'background': '#ffffff', 'primaryColor': '#ffffff', 'primaryBorderColor': '#1e293b', 'primaryTextColor': '#0f172a', 'lineColor': '#334155', 'secondaryColor': '#f8fafc' }}}%%
erDiagram
    USERS ||--o{ WORKSPACES : owns
    USERS ||--o{ EMAIL_OTPS : verifies_via
    USERS ||--o{ PASSWORD_RESET_TOKENS : resets_via
    WORKSPACES ||--o{ DOCUMENTS : contains
    WORKSPACES ||--o{ CHATS : organizes
    DOCUMENTS ||--o{ DOCUMENT_CHUNKS : splits_into
    CHATS ||--o{ MESSAGES : has_turns
    CHATS ||--o{ CHAT_DOCUMENTS : scopes
    DOCUMENTS ||--o{ CHAT_DOCUMENTS : attached_to

    USERS {
        uuid id PK
        varchar email UK
        varchar password_hash "NULL for Google-only"
        varchar full_name
        varchar role "USER | ADMIN"
        varchar status "ACTIVE | SUSPEND"
        varchar provider "LOCAL | GOOGLE"
        varchar google_id UK
        boolean email_verified
        timestamp created_at
        timestamp updated_at
    }
    EMAIL_OTPS {
        uuid id PK
        uuid user_id
        varchar email
        varchar otp_hash "SHA-256"
        timestamp expires_at
        int attempts
        timestamp used_at
        timestamp created_at
    }
    PASSWORD_RESET_TOKENS {
        uuid id PK
        uuid user_id
        varchar token_hash UK "SHA-256"
        timestamp expires_at
        timestamp used_at
        timestamp created_at
    }
    WORKSPACES {
        uuid id PK
        uuid owner_id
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
        uuid document_id
        int chunk_index
        text content
        int token_count
        int char_start
        int char_end
        int page_number
        timestamp created_at
    }
    CHATS {
        uuid id PK
        uuid workspace_id FK
        uuid created_by
        varchar title
        int message_count
        timestamp last_message_at
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }
    CHAT_DOCUMENTS {
        uuid chat_id PK,FK
        uuid document_id PK,FK
        uuid attached_by
        timestamp attached_at
    }
    MESSAGES {
        uuid id PK
        uuid chat_id FK
        uuid author_id
        varchar role "USER | ASSISTANT"
        text content
        varchar status "COMPLETE | FAILED"
        bigint seq
        timestamp created_at
    }
    VECTOR_STORE {
        uuid id PK
        text content
        json metadata "workspaceId, documentId, chunkIndex, pageNumber, charStart, charEnd"
        vector embedding "1536 dims (HNSW cosine)"
    }
```

---

### 5. Module-by-Module Breakdown

#### Backend (`src/main/java/com/noir/research`)
- **User, Auth & Email (`user`)**:
  - `AuthService` & `AuthController`: `register` (with OTP generation), `login`, `authenticateWithGoogle`, `changePassword`, `verifyEmail`, `resendVerificationOtp`, `forgotPassword`, and `resetPassword`.
  - `EmailService`: asynchronous HTML + plain-text emails via `JavaMailSender` (`MimeMessageHelper`) with `[DEV MAIL]` fallback logging when SMTP is unconfigured.
  - `EmailOtp` / `EmailOtpRepository` and `PasswordResetToken` / `PasswordResetTokenRepository`: hashed short-lived verification codes and single-use reset links.
  - `UserService` & `UserController`: `GET /api/v1/users/me` returning `UserResponse` and active `workspaceCount`.
- **Security (`security`)**:
  - `SecurityConfig`, `JwtService`, `JwtAuthFilter`, `RateLimitFilter`, `CurrentUserArgumentResolver`, `WebMvcConfig`, `CustomUserImplementation`, `GoogleIdTokenVerifierImpl`, `RestAuthEntryPoint`, `RestAccessDeniedHandler`.
- **Workspace (`workspace`)**:
  - `WorkspaceService` & `WorkspaceController`: CRUD with per-owner name uniqueness, soft deletes (`deletedAt`), and atomic `docCount`, `chatCount`, `bytesUsed` counters.
- **Document & Ingestion (`document`)**:
  - `DocumentValidator`: size, `.pdf` extension, Tika MIME check, PDFBox structure/encryption/page limit check, and SHA-256 checksum.
  - `B2StorageService` & `StorageKeyFactory`: Backblaze B2 S3 uploads, text reads, prefix deletes, and presigned download URLs.
  - `PdfTextExtractor`, `DocumentService`, `DocumentIngestionService`, `DocumentIngestionSteps`, `DocumentController`.
- **Chat & Messages (`chat`, `message`)**:
  - `ChatService` & `ChatController`: workspace-scoped chats, soft delete, and `ChatDocument` attachments defining per-chat retrieval scope.
  - `MessageService`, `MessageRepository`, `MessageController`, and `CursorPage<T>`: sequential `(chat_id, seq)` turn storage and reverse-chronological cursor pagination (`beforeSeq`).
- **AI & RAG Pipeline (`ai`)**:
  - `ai/chunk`: `PdfChunker` (`TokenTextSplitter`), `DocumentChunk`, `DocumentChunkRepository`.
  - `ai/token`: `TokenCounter` (JTokkit).
  - `ai/embed`: `ChunkEmbeddingService`, `ChunkVectorMetadata`.
  - `ai/retrieve`: `ChunkRetrievalService`, `ChunkSearchService`, `SearchController` (`/api/v1/workspaces/{wsId}/search`).
  - `ai/context`: `ContextAssembler`, `PromptContext`, `Citation`.
  - `ai/chat`: `ChatTurnService`, `RagAnswerService`, `AnswerGenerator` (`ChatClient`), `GroundedAnswer`, `ChatTurnResponse`, `CitationResponse`.
- **Config & Common (`config`, `common`)**:
  - `AsyncConfig` (virtual threads), `OpenApiConfig` (Swagger Bearer JWT), `DataInitializationComponent` (startup admin user), `S3Config`, `CorsConfig`, `JpaAuditingConfig`, typed `*Properties` (`ChatModelProperties`, `EmbeddingProperties`, `RetrievalProperties`, `MailProperties`, `JwtProperties`, `GoogleProperties`, `StorageProperties`, `LimitsProperties`).

#### Frontend (`frontend/src` — **Noir Ask** React SPA)
- **App Shell & Routing (`app/`)**:
  - `AppRouter.jsx`: guest routes (`/login`, `/register`, `/forgot-password`, `/reset-password`), email OTP gate (`/verify-email`), protected dashboard/workspace/chat routes (`/app/profile`, `/app/workspaces/:workspaceId`, `/app/workspaces/:workspaceId/chats/:chatId`), and dynamic `document.title`.
  - `SessionBootstrap.jsx`: restores JWT sessions via `fetchCurrentUser()` (`/users/me` fallback) with retry/sign-out handling.
- **Auth & Profile (`pages/auth/`, `pages/profile/`)**:
  - `AuthPage.jsx`, `AuthForm.jsx`, `AuthStory.jsx`: login & registration with Zod validation (`authSchema.js`), `"Forgot password?"` link, and error mapping.
  - `PasswordField.jsx` & `PasswordStrengthMeter.jsx`: eye visibility toggle + live color-coded strength bar (**Red** Weak / **Amber** Medium / **Green** Strong) and 4 rule indicators across Registration, Reset Password, and Change Password.
  - `GoogleAuthButton.jsx`: **Continue with Google** button with Google SVG icon & Google Identity Services (`VITE_GOOGLE_CLIENT_ID`) calling `POST /api/v1/auth/google`.
  - `VerifyEmailPage.jsx`, `ForgotPasswordPage.jsx`, `ResetPasswordPage.jsx`, `ProfilePage.jsx`.
- **Landing & Research Workspace (`pages/home/`, `pages/research/`)**:
  - `HomePage.jsx`, `Logo.jsx` (**Noir Ask** wordmark), `ResearchDemo.jsx`, `ResearchWorkflow.jsx`, `ResearchFaq.jsx`.
  - `Dashboard.jsx`, `ResearchSidebar.jsx`, `WorkspaceList.jsx`, `ChatList.jsx`, `CreateDialog.jsx`, `Conversation.jsx`, `MessageHistory.jsx`, `ChatMessage.jsx` (Markdown + GFM + citation buttons), `QuestionComposer.jsx`, `AttachedDocuments.jsx`, `DocumentsDialog.jsx`, `SourceDialog.jsx`.
- **Redux Store & API Client (`store/`)**:
  - `api.js` (Axios instance pointing to `VITE_API_BASE_URL || http://localhost:5000/api/v1` with Bearer header injection & `401` session cleanup), plus `auth`, `workspace`, `chat`, and `document` slices & async thunks.

---

### 6. REST API Endpoints

| Method | Endpoint | Auth | Rate Limit | Request / Params | Response (`ApiResponse<T>`) |
|---|---|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | 3 / hr | `RegisterRequest` | `200 OK` -> `AuthResponse` (sends OTP) |
| `POST` | `/api/v1/auth/login` | Public | 5 / min | `LoginRequest` | `200 OK` -> `AuthResponse` |
| `POST` | `/api/v1/auth/google` | Public | 10 / min | `GoogleAuthRequest` | `200 OK` -> `AuthResponse` |
| `POST` | `/api/v1/auth/verify-email` | Public | 10 / min | `VerifyEmailRequest` | `200 OK` -> `AuthResponse` |
| `POST` | `/api/v1/auth/resend-otp` | Public | 3 / min | `ResendOtpRequest` | `200 OK` -> `AuthMessageResponse` |
| `POST` | `/api/v1/auth/forgot-password` | Public | 5 / min | `ForgotPasswordRequest` | `200 OK` -> `AuthMessageResponse` |
| `POST` | `/api/v1/auth/reset-password` | Public | 5 / min | `ResetPasswordRequest` | `200 OK` -> `AuthMessageResponse` |
| `POST` | `/api/v1/auth/change-password` | Bearer JWT | 120 / min | `ChangePasswordRequest` | `200 OK` -> `Void` |
| `GET` | `/api/v1/users/me` | Bearer JWT | 120 / min | — | `200 OK` -> `MeResponse(UserResponse, workspaceCount)` |
| `POST` | `/api/v1/workspaces` | Bearer JWT | 120 / min | `CreateWorkspaceRequest` | `201 Created` -> `WorkspaceResponse` |
| `GET` | `/api/v1/workspaces` | Bearer JWT | 120 / min | — | `200 OK` -> `List<WorkspaceResponse>` |
| `GET` | `/api/v1/workspaces/{wsId}` | Bearer JWT | 120 / min | — | `200 OK` -> `WorkspaceResponse` |
| `PATCH` | `/api/v1/workspaces/{wsId}` | Bearer JWT | 120 / min | `UpdateWorkspaceRequest` | `200 OK` -> `WorkspaceResponse` |
| `DELETE` | `/api/v1/workspaces/{wsId}` | Bearer JWT | 120 / min | — | `200 OK` -> `Void` |
| `POST` | `/api/v1/workspaces/{wsId}/documents` | Bearer JWT | 20 / hr | Multipart `file`, optional `displayName` | `201 Created` -> `DocumentResponse` |
| `GET` | `/api/v1/workspaces/{wsId}/documents` | Bearer JWT | 120 / min | `status`, `sourceType`, `q`, `Pageable` | `200 OK` -> `PageResponse<DocumentResponse>` |
| `GET` | `/api/v1/documents/{docId}` | Bearer JWT | 120 / min | — | `200 OK` -> `DocumentResponse` |
| `GET` | `/api/v1/documents/{docId}/download` | Bearer JWT | 120 / min | — | `200 OK` -> `PresignedUrlResponse` |
| `GET` | `/api/v1/documents/{docId}/content` | Bearer JWT | 120 / min | `offset` (`0`), `limit` (`20000`) | `200 OK` -> `DocumentContentResponse` |
| `POST` | `/api/v1/documents/{docId}/retry` | Bearer JWT | 120 / min | — | `200 OK` -> `DocumentResponse` |
| `DELETE` | `/api/v1/documents/{docId}` | Bearer JWT | 120 / min | — | `200 OK` -> `Void` |
| `POST` | `/api/v1/workspaces/{wsId}/search` | Bearer JWT | 120 / min | `SearchChunksRequest` | `200 OK` -> `List<RetrievedChunkResponse>` |
| `POST` | `/api/v1/workspaces/{wsId}/chats` | Bearer JWT | 120 / min | `CreateChatRequest` | `201 Created` -> `ChatResponse` |
| `GET` | `/api/v1/workspaces/{wsId}/chats` | Bearer JWT | 120 / min | — | `200 OK` -> `List<ChatResponse>` |
| `GET` | `/api/v1/chats/{chatId}` | Bearer JWT | 120 / min | — | `200 OK` -> `ChatResponse` |
| `PATCH` | `/api/v1/chats/{chatId}` | Bearer JWT | 120 / min | `UpdateChatRequest` | `200 OK` -> `ChatResponse` |
| `DELETE` | `/api/v1/chats/{chatId}` | Bearer JWT | 120 / min | — | `200 OK` -> `Void` |
| `POST` | `/api/v1/chats/{chatId}/documents` | Bearer JWT | 120 / min | `AttachDocumentsRequest` | `200 OK` -> `Void` |
| `GET` | `/api/v1/chats/{chatId}/documents` | Bearer JWT | 120 / min | — | `200 OK` -> `List<DocumentResponse>` |
| `DELETE` | `/api/v1/chats/{chatId}/documents/{docId}` | Bearer JWT | 120 / min | — | `200 OK` -> `Void` |
| `POST` | `/api/v1/chats/{chatId}/messages` | Bearer JWT | 120 / min | `CreateMessageRequest` | `201 Created` -> `ChatTurnResponse` |
| `GET` | `/api/v1/chats/{chatId}/messages` | Bearer JWT | 120 / min | `beforeSeq`, `limit` (`50`) | `200 OK` -> `CursorPage<MessageResponse>` |
| `GET` | `/swagger-ui.html` / `/v3/api-docs` | Public | — | — | Interactive OpenAPI 3 documentation |

---

### 7. Standardized `ErrorCode` Catalog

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

## 🛠️ Tech Stack & Alternatives

| Layer | Choice Used | Why We Use It | Alternatives |
|---|---|---|---|
| **Backend Runtime** | Java 21 + Spring Boot `4.1.2` | Records, Virtual Threads (`AsyncConfig`), mature Spring ecosystem | Quarkus, Micronaut, Node.js/FastAPI |
| **AI & RAG** | Spring AI `2.1.0` + OpenAI | Unified `ChatClient`, `EmbeddingModel`, `TokenTextSplitter`, `VectorStore` | LangChain4j, LlamaIndex |
| **Token Budgeting** | JTokkit `1.1.0` | Exact local token counting (`CL100K_BASE`) before LLM calls | Character-length heuristics |
| **Vector + SQL DB** | PostgreSQL 16 + `pgvector` | Single ACID database for relational + HNSW cosine similarity search | Qdrant, Pinecone, Weaviate |
| **PDF & MIME** | Apache PDFBox `3.0.8` + Tika `4.3.0` | Apache 2.0 PDF parsing + magic-byte MIME anti-spoofing | iText (AGPL), OpenPDF, PyMuPDF |
| **Object Storage** | AWS SDK S3 `2.60.4` + Backblaze B2 | S3-compatible low-cost cloud blob storage + presigned URLs | Amazon S3, Cloudflare R2, MinIO |
| **Auth & Security** | JJWT `0.12.6`, BCrypt (`12`), `oauth2-jose`, Bucket4j `8.19.0` | Stateless JWT, JWKS Google verification, lock-free rate limits | Spring OAuth2 Client, Redis/Resilience4j |
| **Email** | `spring-boot-starter-mail` | SMTP MIME HTML delivery for OTP & password reset links | SendGrid API, AWS SES, Resend |
| **API Docs** | `springdoc-openapi-starter-webmvc-ui:3.2.1` | Auto-generated OpenAPI 3 spec + Swagger UI with Bearer JWT support | Postman collections, Redoc |
| **Frontend** | React `19.2.8`, Vite `8.3.0`, Redux Toolkit, Tailwind CSS v4, RHF + Zod, Radix UI | Fast SPA bundling, predictable Redux thunk state, accessible UI primitives | Next.js, TanStack Query |

---

## 📁 Complete Project Structure

```text
ai-research/
├── docker-compose.yml                                      # PostgreSQL 16 + pgvector (port 5442)
├── pom.xml                                                 # Maven dependencies & Spring AI BOM
├── README.md                                               # Full-stack architecture & LLD guide
├── frontend/                                               # Noir Ask React + Vite frontend
│   ├── .env.example                                        # VITE_API_BASE_URL & VITE_GOOGLE_CLIENT_ID
│   ├── components.json                                     # shadcn/ui configuration
│   ├── eslint.config.js                                    # ESLint 10 + React Hooks/Refresh config
│   ├── index.html                                          # DM Sans + Instrument Serif + Google GSI
│   ├── package.json                                        # React 19, Vite 8, Redux Toolkit, Tailwind v4
│   ├── vite.config.js                                      # Dev server & /api -> localhost:5000 proxy
│   ├── public/
│   │   ├── favicon.svg
│   │   └── icons.svg
│   └── src/
│       ├── main.jsx
│       ├── styles/tailwind.css
│       ├── lib/utils.js
│       ├── app/
│       │   ├── AppRouter.jsx                               # Public, guest, OTP-gated & protected routes
│       │   └── SessionBootstrap.jsx                        # JWT session restoration on startup
│       ├── components/ui/
│       │   ├── button.jsx
│       │   ├── dialog.jsx
│       │   ├── input.jsx
│       │   ├── label.jsx
│       │   └── textarea.jsx
│       ├── pages/
│       │   ├── auth/
│       │   │   ├── AuthForm.jsx                            # Login / Register form + Forgot link
│       │   │   ├── AuthPage.jsx
│       │   │   ├── AuthStory.jsx
│       │   │   ├── authSchema.js                           # Zod schemas (register, login, OTP, reset)
│       │   │   ├── ForgotPasswordPage.jsx                  # Request reset link email
│       │   │   ├── GoogleAuthButton.jsx                    # Continue with Google + GSI callback
│       │   │   ├── PasswordField.jsx                       # Visibility toggle + strength meter slot
│       │   │   ├── PasswordStrengthMeter.jsx               # Live Weak (red) / Medium / Strong (green)
│       │   │   ├── ResetPasswordPage.jsx                   # Token-based password reset form
│       │   │   └── VerifyEmailPage.jsx                     # 6-digit OTP verification + resend timer
│       │   ├── home/
│       │   │   ├── Arrow.jsx
│       │   │   ├── HomeClosing.jsx
│       │   │   ├── HomeFeatures.jsx
│       │   │   ├── HomeHero.jsx
│       │   │   ├── HomePage.jsx
│       │   │   ├── Logo.jsx                                # Noir Ask wordmark
│       │   │   ├── ResearchDemo.jsx
│       │   │   ├── ResearchFaq.jsx
│       │   │   └── ResearchWorkflow.jsx
│       │   ├── profile/
│       │   │   └── ProfilePage.jsx                         # Read-only profile + Change Password dialog
│       │   └── research/
│       │       ├── researchHelpers.js
│       │       ├── conversation/
│       │       │   ├── AttachedDocuments.jsx
│       │       │   ├── ChatMessage.jsx                     # Markdown + GFM + interactive citations
│       │       │   ├── Conversation.jsx
│       │       │   ├── ConversationEmpty.jsx
│       │       │   ├── ConversationToolbar.jsx
│       │       │   ├── MessageHistory.jsx
│       │       │   └── QuestionComposer.jsx
│       │       ├── dashboard/
│       │       │   ├── ChatList.jsx
│       │       │   ├── CreateDialog.jsx
│       │       │   ├── Dashboard.jsx
│       │       │   ├── ResearchContent.jsx
│       │       │   ├── ResearchHeader.jsx
│       │       │   ├── ResearchOverview.jsx
│       │       │   ├── ResearchSidebar.jsx
│       │       │   └── WorkspaceList.jsx
│       │       ├── documents/
│       │       │   ├── DeleteDocumentConfirmation.jsx
│       │       │   ├── DocumentCard.jsx
│       │       │   ├── DocumentFilters.jsx
│       │       │   └── DocumentsDialog.jsx
│       │       └── shared/
│       │           ├── SourceDialog.jsx                    # Extracted text & original PDF viewer
│       │           └── Status.jsx
│       └── store/
│           ├── index.js
│           ├── api.js                                      # Axios baseURL, JWT header, 401 handler
│           ├── auth/ (authSlice.js, authThunk.js)
│           ├── chat/ (chatSlice.js, chatThunk.js)
│           ├── document/ (documentSlice.js, documentThunk.js)
│           └── workspace/ (workspaceSlice.js, workspaceThunk.js)
└── src/
    ├── main/
    │   ├── java/com/noir/research/
    │   │   ├── AiResearchApplication.java
    │   │   ├── ai/
    │   │   │   ├── chat/
    │   │   │   │   ├── AnswerGenerator.java                # Spring AI ChatClient grounded prompt
    │   │   │   │   ├── ChatTurnService.java                # Non-transactional turn orchestration
    │   │   │   │   ├── GroundedAnswer.java
    │   │   │   │   ├── RagAnswerService.java               # Retrieval + history trim + no-evidence guard
    │   │   │   │   └── dto/
    │   │   │   │       ├── ChatTurnResponse.java
    │   │   │   │       └── CitationResponse.java
    │   │   │   ├── chunk/
    │   │   │   │   ├── Chunk.java
    │   │   │   │   ├── Chunker.java
    │   │   │   │   ├── DocumentChunk.java
    │   │   │   │   ├── DocumentChunkRepository.java
    │   │   │   │   └── PdfChunker.java
    │   │   │   ├── context/
    │   │   │   │   ├── Citation.java
    │   │   │   │   ├── ContextAssembler.java               # Budget-aware context + reading order
    │   │   │   │   └── PromptContext.java
    │   │   │   ├── embed/
    │   │   │   │   ├── ChunkEmbeddingService.java
    │   │   │   │   └── ChunkVectorMetadata.java
    │   │   │   ├── retrieve/
    │   │   │   │   ├── ChunkRetrievalService.java          # pgvector similaritySearch + scope filter
    │   │   │   │   ├── ChunkSearchService.java
    │   │   │   │   ├── RetrievedChunk.java
    │   │   │   │   ├── SearchController.java
    │   │   │   │   └── dto/ (RetrievedChunkResponse.java, SearchChunksRequest.java)
    │   │   │   └── token/
    │   │   │       └── TokenCounter.java
    │   │   ├── chat/
    │   │   │   ├── Chat.java
    │   │   │   ├── ChatController.java
    │   │   │   ├── ChatDocument.java
    │   │   │   ├── ChatDocumentId.java
    │   │   │   ├── ChatDocumentRepository.java
    │   │   │   ├── ChatRepository.java
    │   │   │   ├── ChatService.java
    │   │   │   └── dto/ (AttachDocumentsRequest.java, ChatResponse.java, CreateChatRequest.java, UpdateChatRequest.java)
    │   │   ├── common/
    │   │   │   ├── ApiError.java
    │   │   │   ├── ApiException.java
    │   │   │   ├── ApiResponse.java
    │   │   │   ├── AuditableEntity.java
    │   │   │   ├── BaseEntity.java
    │   │   │   ├── CursorPage.java
    │   │   │   ├── ErrorCode.java
    │   │   │   ├── GlobalExceptionHandler.java
    │   │   │   ├── PageResponse.java
    │   │   │   └── SoftDeletable.java
    │   │   ├── config/
    │   │   │   ├── AsyncConfig.java                        # @EnableAsync virtual thread executor
    │   │   │   ├── ChatModelProperties.java
    │   │   │   ├── CorsConfig.java
    │   │   │   ├── DataInitializationComponent.java        # Startup ADMIN account seeder
    │   │   │   ├── EmbeddingProperties.java
    │   │   │   ├── GoogleProperties.java
    │   │   │   ├── JpaAuditingConfig.java
    │   │   │   ├── JwtProperties.java
    │   │   │   ├── LimitsProperties.java
    │   │   │   ├── MailProperties.java
    │   │   │   ├── OpenApiConfig.java                      # Swagger / OpenAPI 3 Bearer config
    │   │   │   ├── PropertiesEnableConfig.java
    │   │   │   ├── RetrievalProperties.java
    │   │   │   ├── S3Config.java
    │   │   │   └── StorageProperties.java
    │   │   ├── document/
    │   │   │   ├── Document.java
    │   │   │   ├── DocumentController.java
    │   │   │   ├── DocumentIngestionService.java
    │   │   │   ├── DocumentIngestionSteps.java
    │   │   │   ├── DocumentRepository.java
    │   │   │   ├── DocumentService.java
    │   │   │   ├── DocumentStatus.java
    │   │   │   ├── DocumentValidator.java
    │   │   │   ├── SourceType.java
    │   │   │   ├── dto/ (DocumentContentResponse.java, DocumentResponse.java, PresignedUrlResponse.java)
    │   │   │   ├── extract/ (ExtractionResult.java, PdfTextExtractor.java)
    │   │   │   └── storage/ (B2StorageService.java, PresignedUrl.java, StorageKeyFactory.java, StorageService.java)
    │   │   ├── message/
    │   │   │   ├── Message.java
    │   │   │   ├── MessageController.java
    │   │   │   ├── MessageRepository.java
    │   │   │   ├── MessageRole.java
    │   │   │   ├── MessageService.java
    │   │   │   ├── MessageStatus.java
    │   │   │   └── dto/ (CreateMessageRequest.java, MessageResponse.java)
    │   │   ├── security/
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
    │   │   ├── user/
    │   │   │   ├── AuthController.java
    │   │   │   ├── AuthProvider.java
    │   │   │   ├── AuthService.java
    │   │   │   ├── CommonPassword.java
    │   │   │   ├── EmailOtp.java
    │   │   │   ├── EmailOtpRepository.java
    │   │   │   ├── EmailService.java
    │   │   │   ├── PasswordResetToken.java
    │   │   │   ├── PasswordResetTokenRepository.java
    │   │   │   ├── User.java
    │   │   │   ├── UserController.java
    │   │   │   ├── UserRepository.java
    │   │   │   ├── UserRole.java
    │   │   │   ├── UserService.java
    │   │   │   ├── UserStatus.java
    │   │   │   └── dto/ (AuthMessageResponse, AuthResponse, ChangePasswordRequest, ForgotPasswordRequest, GoogleAuthRequest, LoginRequest, MeResponse, RegisterRequest, ResendOtpRequest, ResetPasswordRequest, UserResponse, VerifyEmailRequest)
    │   │   └── workspace/
    │   │       ├── Workspace.java
    │   │       ├── WorkspaceController.java
    │   │       ├── WorkspaceRepository.java
    │   │       ├── WorkspaceService.java
    │   │       └── dto/ (CreateWorkspaceRequest.java, UpdateWorkspaceRequest.java, WorkspaceResponse.java)
    │   └── resources/
    │       └── application.yaml
    └── test/
        └── java/com/noir/research/
            ├── AiResearchApplicationTests.java
            ├── AllEndpointsWebMvcTest.java                 # 28+ endpoints & Security/Exception coverage
            ├── security/SecurityLogicTest.java
            └── user/
                ├── AuthEndpointsIntegrationTest.java
                ├── GoogleAuthUnitTest.java
                └── OtpAndPasswordResetUnitTest.java
```

---

## ⚙️ Getting Started & Running Locally

### Prerequisites
- **JDK 21+**
- **Node.js 20+ & npm**
- **Docker & Docker Compose**
- **OpenAI API Key** (`OPEN_API_KEY` env var for embeddings & chat completion)
- **Optional Gmail / SMTP credentials** (in gitignored root `.env` — if omitted, OTPs and reset links are logged under `[DEV MAIL]` in the backend console)

### 1. Start PostgreSQL with `pgvector`
```bash
docker compose up -d --wait
```

### 2. Configure Local Secrets (`.env`)
Create a gitignored `.env` in the repository root (automatically imported by `spring.config.import: optional:file:.env[.properties]`):
```dotenv
OPEN_API_KEY=sk-...
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=your-email@gmail.com
MAIL_PASSWORD=your-gmail-app-password
MAIL_FROM=your-email@gmail.com
GOOGLE_CLIENT_ID=your-google-oauth-client-id
```

And optionally create `frontend/.env`:
```dotenv
VITE_API_BASE_URL=http://localhost:5000/api/v1
VITE_GOOGLE_CLIENT_ID=your-google-oauth-client-id
```

### 3. Run the Backend (`localhost:5000`)
```bash
# Windows
.\mvnw.cmd spring-boot:run

# Linux / macOS
./mvnw spring-boot:run
```
Swagger UI is available at `http://localhost:5000/swagger-ui.html`.

### 4. Run the Frontend (`localhost:5173`)
```bash
cd frontend
npm install
npm run dev
```

### 5. Run Tests & Frontend Checks
```bash
# Backend unit & WebMvc endpoint tests (no Docker DB required)
.\mvnw.cmd test -Dtest=AllEndpointsWebMvcTest,SecurityLogicTest,GoogleAuthUnitTest,OtpAndPasswordResetUnitTest

# Full backend suite including PostgreSQL integration tests (requires Docker PostgreSQL)
.\mvnw.cmd test

# Frontend production build & ESLint
cd frontend
npm run build
npm run lint
```

---

## 🧪 Practical API Examples & Configuration

### Quick `curl` Walkthrough

1. **Register & Trigger Email OTP** (`POST /api/v1/auth/register`):
```bash
curl -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","password":"StrongPass1!","fullName":"Alice Researcher"}'
```

2. **Verify Email via 6-Digit OTP** (`POST /api/v1/auth/verify-email`):
```bash
curl -X POST http://localhost:5000/api/v1/auth/verify-email \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","otp":"123456"}'
```

3. **Forgot & Reset Password** (`POST /api/v1/auth/forgot-password` → `POST /api/v1/auth/reset-password`):
```bash
curl -X POST http://localhost:5000/api/v1/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com"}'

curl -X POST http://localhost:5000/api/v1/auth/reset-password \
  -H "Content-Type: application/json" \
  -d '{"token":"<TOKEN_FROM_EMAIL_LINK>","newPassword":"BrandNewStrongPass9!"}'
```

4. **Create Workspace, Upload PDF & Ask a Cited Question**:
```bash
# Create workspace
curl -X POST http://localhost:5000/api/v1/workspaces \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"name":"LLM Research Notes","description":"RAG corpus","color":"#166A76"}'

# Upload PDF (async extraction -> chunking -> pgvector embedding)
curl -X POST http://localhost:5000/api/v1/workspaces/<WORKSPACE_ID>/documents \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -F "file=@./paper.pdf"

# Create chat & ask question
curl -X POST http://localhost:5000/api/v1/workspaces/<WORKSPACE_ID>/chats \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"title":"Paper Q&A","documentIds":["<DOCUMENT_ID>"]}'

curl -X POST http://localhost:5000/api/v1/chats/<CHAT_ID>/messages \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"content":"What are the key findings?"}'
```

### Configuration Reference (`application.yaml`)

| Property | Default / Value | Purpose |
|---|---|---|
| `server.port` | `5000` | Backend HTTP port |
| `spring.config.import` | `optional:file:.env[.properties]` | Loads local `.env` secrets automatically |
| `spring.datasource.url` | `jdbc:postgresql://localhost:5442/ai_research` | Docker PostgreSQL 16 + pgvector JDBC URL |
| `spring.ai.openai.api-key` | `${OPEN_API_KEY}` | OpenAI API key (`gpt-4o-mini` + `text-embedding-3-small`) |
| `spring.ai.vectorstore.pgvector.*` | `1536`, `hnsw`, `cosine-distance`, `initialize-schema: true` | Auto-initializes `pgvector` extensions & `vector_store` table |
| `spring.mail.*` & `app.mail.*` | `${MAIL_HOST:}`, `587`, `${FRONTEND_BASE_URL}` | SMTP HTML email delivery for OTP & password reset |
| `app.jwt.*` | `${JWT_SECRET}`, `15m` | Base64 HMAC secret & access token TTL |
| `app.google.client-id` | `${GOOGLE_CLIENT_ID:}` | Google OAuth Client ID for ID token verification |
| `app.retrieval.*` | `top-k: 12`, `max-top-k: 30`, `similarity-threshold: 0.35` | pgvector search bounds & similarity floor |
| `app.chat.*` | `128k` ctx / `4096` out / `4000` history / `CL100K_BASE` | Token budget reservations & JTokkit encoding |
| `app.limits.*` | `25 MB` file / `500 MB` ws / `800` pages | Upload size, workspace quota & PDF page limits |

---

## 🗺️ Roadmap

- [x] Domain hierarchy (`BaseEntity`, `AuditableEntity`, `SoftDeletable`, `CursorPage`) & `GlobalExceptionHandler`.
- [x] Stateless JWT authentication (`JwtService`, `JwtAuthFilter`, `@CurrentUser`) & Bucket4j `RateLimitFilter`.
- [x] Email OTP signup verification (`EmailOtp`) & Forgot/Reset password email flow (`PasswordResetToken`) with styled HTML emails (`EmailService`).
- [x] Google OAuth ID-token verification (`GoogleIdTokenVerifierImpl`) & startup admin seeding (`DataInitializationComponent`).
- [x] Workspace & Document CRUD, PDF validation (Tika + PDFBox + SHA-256), Backblaze B2 S3 storage & `@Async` virtual-thread ingestion pipeline.
- [x] Vector similarity retrieval (`ai/retrieve`), budget-aware context assembly (`ai/context`), and grounded conversational Q&A (`ai/chat`, `chat`, `message`).
- [x] OpenAPI 3 / Swagger UI (`OpenApiConfig`) & comprehensive WebMvc/unit/security test suite (`AllEndpointsWebMvcTest`, `OtpAndPasswordResetUnitTest`).
- [x] **Noir Ask** React 19 + Vite 8 frontend (`frontend/`) with live password strength meter, OTP screen, reset flow, Google button, workspace dashboard & cited chat UI.
- [ ] Streaming SSE answers (`Flux<String>`) for real-time token-by-token chat output.
- [ ] OCR fallback for scanned PDFs without an extractable text layer.
- [ ] Additional PostgreSQL integration tests for workspaces, documents, chats, and retrieval.

---

## 📄 License
This project is licensed under the MIT License - see the `LICENSE` file for details.
