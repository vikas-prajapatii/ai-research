# AI Research Platform

[![Java](https://img.shields.io/badge/Java-21-orange.svg)](https://www.oracle.com/java/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.x-brightgreen.svg)](https://spring.io/projects/spring-boot)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16%20%2B%20pgvector-blue.svg)](https://github.com/pgvector/pgvector)
[![Docker](https://img.shields.io/badge/Docker-Enabled-blue.svg)](https://www.docker.com/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

An intelligent backend platform and Retrieval-Augmented Generation (RAG) engine built with **Java 21**, **Spring Boot**, and **PostgreSQL with pgvector**. Designed to support deep document analysis, semantic search, vector embeddings, and contextual AI chat interactions.

---

## 📌 Architecture Overview

```mermaid
flowchart TD
    Client["Client / Frontend"] --> API["Spring Boot REST API (Port 5000)"]
    
    subgraph Core Modules
        UserModule["User & Auth Module\n- Registration DTOs\n- Roles & Statuses\n- Auditing"]
        CommonModule["Common Domain Layer\n- BaseEntity (UUID PK)\n- AuditableEntity (Timestamps)\n- SoftDeletable"]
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

### 1. Persistence & Database Layer
- **pgvector Vector Database**: Dockerized PostgreSQL 16 equipped with the `pgvector` extension for storing and indexing high-dimensional embeddings.
- **Port Mapping**: Docker host port `5442` mapped to container `5432` to avoid collisions with standard local Postgres installations.
- **Enterprise JPA Best Practices**:
  - `open-in-view: false` configured to prevent Open Session In View (OSIV) connection pool exhaustion.
  - Automatic UTC timezone normalization at the JDBC driver level.

### 2. Domain & Entity Hierarchy
- **`BaseEntity`**: Mapped superclass establishing UUID primary keys (`GenerationType.UUID`) and creation timestamp auditing (`@CreatedDate`).
- **`AuditableEntity`**: Extends `BaseEntity` to add automated modification timestamps (`@LastModifiedDate`).
- **`SoftDeletable`**: Extends `AuditableEntity` providing soft delete capabilities (`deletedAt`, `isDeleted()`, `softDelete()`).
- **`JpaAuditingConfig`**: Global auditing configuration enabled via `@EnableJpaAuditing`.

### 3. User Management Module
- **Domain Entity (`User`)**: Includes email (unique), salted password hash, full name, role (`USER`, `ADMIN`), status (`ACTIVE`, `SUSPEND`), and email verification state.
- **Data Transfer Objects (DTOs)**:
  - `RegisterRequest`: Java 21 Record with Jakarta Bean Validation (`@NotBlank`, `@Email`, `@Size`).
  - `UserResponse`: Clean presentation Record shielding sensitive fields like password hashes.
- **Repository**: Spring Data JPA `UserRepository` with email lookups and existence verification.

### 4. AI & RAG Pipeline (Planned / Skeleton)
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
| **Language** | Java 21 (Records, Pattern Matching, Modern Syntax) |
| **Framework** | Spring Boot |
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
├── docker-compose.yml             # PostgreSQL + pgvector container definition
├── pom.xml                        # Maven dependencies & build configuration
├── README.md                      # Project documentation
└── src/
    ├── main/
    │   ├── java/com/noir/research/
    │   │   ├── AiResearchApplication.java
    │   │   ├── common/            # Base domain entities & auditing
    │   │   │   ├── BaseEntity.java
    │   │   │   ├── AuditableEntity.java
    │   │   │   └── SoftDeletable.java
    │   │   ├── config/            # Application & JPA configurations
    │   │   │   └── JpaAuditingConfig.java
    │   │   ├── user/              # User management & authentication
    │   │   │   ├── User.java
    │   │   │   ├── UserRepository.java
    │   │   │   ├── UserService.java
    │   │   │   ├── UserRole.java
    │   │   │   ├── UserStatus.java
    │   │   │   └── dto/
    │   │   │       ├── RegisterRequest.java
    │   │   │       └── UserResponse.java
    │   │   └── ai/                # AI and RAG pipeline packages
    │   │       ├── chat/
    │   │       ├── chunk/
    │   │       ├── context/
    │   │       ├── embedding/
    │   │       └── retrive/
    │   └── resources/
    │       └── application.yaml   # Environment configuration & datasource
    └── test/                      # Unit & integration tests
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

### 3. Run the Spring Boot Application
```bash
# Windows
.\mvnw.cmd spring-boot:run

# Linux / macOS
./mvnw spring-boot:run
```

The application runs on port **`5000`** by default.

---

## 🗺️ Roadmap & Next Steps

- [ ] Complete `UserService` registration logic with BCrypt password hashing.
- [ ] Add JWT authentication & Spring Security filters.
- [ ] Implement Spring AI or LangChain4j vector store integration with `pgvector`.
- [ ] Build document upload & chunking pipeline (PDF, Markdown, TXT).
- [ ] Implement RAG query endpoint with cosine similarity search (`<=>`).
- [ ] Add OpenAPI / Swagger UI documentation.

---

## 📄 License
This project is licensed under the MIT License - see the LICENSE file for details.
