# 🛡️ Logistics Auth Backend Microservice

An independent, production-ready **Auth Backend Microservice** for a **Logistics / Delivery** platform built with **Node.js, TypeScript, Express.js, Keycloak, PostgreSQL, Prisma ORM, Redis, Docker, and Jest**, following **Clean Architecture**, **SOLID** principles, and **Domain-Driven Design**.

---

## 📐 1. Architecture & System Overview

The Auth Service manages **User Identity, Profile Lifecycle, Authentication, Authorization (RBAC), and Security Audit Logging**.
It operates strictly as a microservice without internal APISIX/API Gateway coupling and delegates credential management, session storage, and JWT token issuance to **Keycloak**.

```mermaid
graph TD
    Client[Client / Mobile / Web] -->|HTTP REST / OpenAPI| Express[Express Presentation Layer]
    
    subgraph Presentation Layer
        Express --> Middleware[Auth & Validation Middleware]
        Middleware --> Controllers[Thin Controllers]
    end

    subgraph Application Layer
        Controllers --> UseCases[Use Cases Layer]
        UseCases --> PortInterfaces[Port Interfaces: IIdentityProvider, IUserProfileRepository, etc.]
    end

    subgraph Domain Layer
        UseCases --> Entities[Entities: UserProfile, AuditLog]
        Entities --> ValueObjects[Value Objects: Email, PhoneNumber]
    end

    subgraph Infrastructure Layer
        PortInterfaces -->|Implementation| KeycloakAdapters[Keycloak Adapters: Auth, User, Role]
        PortInterfaces -->|Implementation| PrismaRepos[Prisma Repositories: UserProfile, AuditLog]
        PortInterfaces -->|Implementation| RedisService[Redis Cache & Rate Limiter]
        PortInterfaces -->|Implementation| JwtService[JwtService RS256 JWKS]
    end

    KeycloakAdapters -->|Admin REST API & Token Endpoint| Keycloak[Keycloak Identity Provider]
    PrismaRepos -->|SQL Queries| Postgres[(PostgreSQL DB)]
    RedisService -->|Redis Protocol| Redis[(Redis Cache)]
```

---

## 🔁 2. Registration Flow with Compensation (Sequence Diagram)

When a new user registers, identity is created in Keycloak first. If PostgreSQL profile creation fails, the system executes a **compensation transaction** to delete/revoke the created Keycloak user identity, guaranteeing zero inconsistent states without distributed transactions.

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant API as Auth Microservice
    participant KC as Keycloak Identity Provider
    participant DB as PostgreSQL (Prisma)
    participant Audit as Audit Logger

    Client->>API: POST /api/v1/auth/register (email, password, userType, etc.)
    API->>API: Validate Request (Zod Schema)
    API->>DB: Check if Email/Phone exists in UserProfile
    alt User Profile Exists
        DB-->>API: Duplicate Found
        API-->>Client: 409 Conflict Error
    else Profile is Unique
        API->>KC: Create Identity (Admin REST API)
        KC-->>API: Keycloak User ID (UUID)
        API->>KC: Assign Initial Role (e.g. DRIVER, MERCHANT)
        
        alt PostgreSQL Save Success
            API->>DB: Create UserProfile (keycloakUserId, userType, status=PENDING_VERIFICATION)
            DB-->>API: UserProfile Created
            API->>Audit: Log USER_REGISTERED Event
            API-->>Client: 201 Created (UserProfile)
        else PostgreSQL Save Fails
            DB-->>API: Database Error
            Note over API,KC: Compensation Flow Triggered
            API->>KC: DELETE /users/{keycloakUserId}
            KC-->>API: Keycloak Identity Revoked
            API->>Audit: Log Registration Failure
            API-->>Client: 500 Internal Server Error (Transaction Rolled Back)
        end
    end
```

---

## 🔑 3. Login & Authentication Flow (Sequence Diagram)

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant API as Auth Microservice
    participant KC as Keycloak (OpenID Connect)
    participant DB as PostgreSQL
    participant Audit as Audit Log

    Client->>API: POST /api/v1/auth/login (username, password)
    API->>KC: Password Grant Token Request
    
    alt Credentials Invalid
        KC-->>API: 401 Unauthorized
        API->>Audit: Log LOGIN_FAILED
        API-->>Client: 401 Invalid Credentials
    else Credentials Valid
        KC-->>API: Access Token (JWT RS256) & Refresh Token
        API->>DB: Fetch UserProfile by Email
        
        alt Account Suspended / Inactive
            DB-->>API: User Status = SUSPENDED
            API-->>Client: 403 Account Suspended
        else Account Active
            DB-->>API: Active UserProfile
            API->>Audit: Log LOGIN_SUCCESS
            API-->>Client: 200 OK (Tokens & Profile)
        end
    end
```

---

## 🗄️ 4. PostgreSQL Database Schema (ERD Diagram)

PostgreSQL stores application-specific user profiles, consent records, and security audit logs. Passwords, refresh tokens, and active sessions remain securely inside Keycloak.

```mermaid
erDiagram
    user_profiles {
        uuid id PK
        string keycloak_user_id UK "External Identity Reference"
        string first_name
        string last_name
        string email UK
        string phone UK
        UserType user_type "CUSTOMER | DRIVER | MERCHANT | ADMIN | OPERATIONS | SUPPORT"
        UserStatus status "PENDING_VERIFICATION | ACTIVE | INACTIVE | SUSPENDED"
        datetime created_at
        datetime updated_at
    }

    audit_logs {
        uuid id PK
        string user_id "FK to user_profiles.id"
        string action "USER_REGISTERED | LOGIN_SUCCESS | LOGIN_FAILED | etc."
        string resource
        string resource_id
        string ip_address
        string user_agent
        json metadata
        datetime created_at
    }

    user_consents {
        uuid id PK
        string user_id
        string consent_type
        boolean granted
        datetime created_at
        datetime updated_at
    }

    user_profiles ||--o{ audit_logs : "generates"
    user_profiles ||--o{ user_consents : "grants"
```

---

## 🎭 5. Logistics User Types & Permissions Matrix

| Role | Domain Scope | Permissions Granted |
| :--- | :--- | :--- |
| **CUSTOMER** | End User / Consumer | `orders.read`, `orders.create`, `orders.cancel`, `shipments.read`, `payments.read` |
| **DRIVER** | Fleet Driver | `drivers.read`, `orders.read`, `orders.update`, `shipments.read`, `shipments.update` |
| **MERCHANT** | Business / Vendor | `merchants.read`, `orders.*`, `shipments.read`, `shipments.create`, `payments.*` |
| **OPERATIONS**| Logistics Operations Manager | `users.read`, `orders.*`, `shipments.*`, `drivers.*`, `merchants.*`, `payments.read` |
| **SUPPORT** | Customer Support Agent | `users.read`, `orders.read`, `shipments.read`, `drivers.read`, `merchants.read`, `payments.read` |
| **ADMIN** | System Administrator | `users.*`, `orders.*`, `shipments.*`, `drivers.*`, `merchants.*`, `payments.*` (Full System Access) |

---

## 🌐 6. API Endpoints Reference

### Authentication APIs (`/api/v1/auth`)
- `POST /api/v1/auth/register` - Register a new user profile & Keycloak identity
- `POST /api/v1/auth/login` - Authenticate with Keycloak and obtain JWT tokens
- `POST /api/v1/auth/refresh` - Refresh access token using Keycloak refresh token
- `POST /api/v1/auth/logout` - Invalidate refresh token and Keycloak session
- `POST /api/v1/auth/forgot-password` - Trigger password reset email via Keycloak
- `POST /api/v1/auth/reset-password` - Reset user password
- `POST /api/v1/auth/verify-email` - Mark email as verified
- `POST /api/v1/auth/resend-verification` - Resend verification email
- `GET  /api/v1/auth/me` - Get current authenticated user details

### User Management APIs (`/api/v1/users`)
- `GET    /api/v1/users` - List user profiles (with filtering & pagination)
- `GET    /api/v1/users/:id` - Get user profile details
- `POST   /api/v1/users` - Create user profile & identity (Admin)
- `PATCH  /api/v1/users/:id` - Update user profile details
- `DELETE /api/v1/users/:id` - Deactivate/soft-delete user
- `POST   /api/v1/users/:id/activate` - Activate user account
- `POST   /api/v1/users/:id/deactivate` - Deactivate user account
- `GET    /api/v1/users/:id/roles` - Get user assigned roles
- `POST   /api/v1/users/:id/roles` - Assign role to user
- `DELETE /api/v1/users/:id/roles/:role` - Remove role from user

### Health APIs (`/health`)
- `GET /health` - Service status (`UP`)
- `GET /health/live` - Liveness check (`ALIVE`)
- `GET /health/ready` - Readiness check (PostgreSQL & Keycloak connectivity)

---

## 🚀 7. Running with Docker Compose

```bash
# 1. Copy Environment Configuration
cp .env.example .env

# 2. Build & Launch Containers
docker-compose up --build -d

# 3. View Interactive Swagger API Documentation
http://localhost:3000/api-docs

# 4. Check Health Probes
http://localhost:3000/health/ready
```

---

## 🧪 8. Testing

```bash
# Execute Unit & Integration Tests
npm test

# Check Test Coverage Report
npm run test:coverage
```
