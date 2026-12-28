# Technical Specifications & System Architecture Manual

This document provides a highly detailed technical breakdown of the **MADA Emergency Command Center QA Sandbox**. It serves as an onboarding guide and architecture manual for other software developers, coding assistants, and automated agents who will maintain, extend, or write automation tests for this system.

---

## 🏛️ System Architecture Overview

The system is designed as a dockerized microservices mesh simulating a real-world event-driven emergency dispatch platform. 

```mermaid
graph TB
    subgraph Client Layer
        ReactApp["React 18 Frontend <br> (Vite + Leaflet Map)"]
    end

    subgraph Service Mesh
        ExpressAPI["Express API Backend <br> (Node/TS Server)"]
        Worker["Incident Report Worker <br> (Node/TS Consumer)"]
        Simulator["Fleet Simulator <br> (Node/TS Physics Loop)"]
    end

    subgraph Broker & DB Layer
        Mosquitto["Eclipse Mosquitto <br> (MQTT Broker: Port 1883)"]
        RabbitMQ["RabbitMQ Broker <br> (AMQP: Port 5672)"]
        Postgres["PostgreSQL Database <br> (Port 5432)"]
    end

    %% Client Interactions
    ReactApp <-->|REST APIs HTTP/3001| ExpressAPI
    ReactApp <-->|Server-Sent Events SSE| ExpressAPI

    %% Backend Integrations
    ExpressAPI <-->|Prisma ORM| Postgres
    ExpressAPI -->|Queues Resolved Jobs| RabbitMQ
    ExpressAPI <-->|MQTT Pub/Sub status & dispatches| Mosquitto

    %% Simulator integrations
    Simulator -->|High-Frequency GPS AVL <br> UDP Port 41234| ExpressAPI
    Simulator <-->|MQTT Pub status & Sub dispatches| Mosquitto

    %% Background worker integrations
    Worker <-->|Consumes Resolution Queue| RabbitMQ
    Worker <-->|Prisma ORM | Postgres
```

---

## 🛰️ Microservice Specifications

### 1. Express API Backend (`/backend`)
* **Role**: Primary system orchestrator, API provider, database writer, and real-time state broadcaster.
* **Technology**: Node.js, Express, TypeScript, Prisma Client, `dgram` (UDP sockets), `amqplib` (RabbitMQ), `mqtt`.
* **State Management**: Persists vehicle telemetry, incident lifecycle parameters, reporting queues, and system logs directly to PostgreSQL.
* **Real-time Engine**: Broadcasts database state updates directly to frontend web clients using a persistent **Server-Sent Events (SSE)** gateway (`GET /api/events`).

### 2. Fleet IoT Simulator (`/simulator`)
* **Role**: Simulates coordinate movements and hardware statuses for 5 emergency response vehicles.
* **Technology**: Node.js, TypeScript, `dgram` (UDP client), `mqtt` client.
* **Physics Engine**: Operates a 1000ms loop calculations:
  * Updates vehicle positions along calculated coordinates towards assigned incident landmarks when status is `DISPATCHED`.
  * Manages speed oscillations (75-110 km/h) and linear fuel consumption.
  * Triggers state transitions to `ON_SCENE` once within threshold boundaries, publishing arrival alerts.
  * Streams raw telematics packets via **UDP** and publishes state parameters (sirens, fuel) via **MQTT**.

### 3. Asynchronous Report Worker (`/worker`)
* **Role**: Offloads resource-heavy reporting tasks from the REST thread.
* **Technology**: Node.js, TypeScript, Prisma Client, `amqplib`.
* **Broker Mechanics**:
  * Consumes from `dispatch_reports_queue` with a prefetch limit of `1` (ensures sequential processing safety).
  * Decodes payload, updates database `ReportJob` status to `PROCESSING`, delays 3 seconds to emulate heavy file/metrics processing, queries PostgreSQL for incident-specific metrics, compiles a structured JSON analytics summary, and persists it to the database before acknowledging the RabbitMQ queue frame.

---

## 🔌 Interface & Protocol Specs

### A. UDP GPS AVL Telemetry (Port 41234)
Ambulance trackers use high-frequency UDP sockets to push GPS coordinates.
* **Socket Port**: `41234` (UDP)
* **Datagram Format**: Stringified, comma-separated values matching:
  `VEHICLE_CODE,LATITUDE,LONGITUDE,SPEED,FUEL`
* **Raw Payload Example**: `AMB-101,32.085300,34.781800,85,92`
* **Validation Rule**: Malformed arrays or fields containing non-numeric coordinate/telemetry values are discarded, and an entry is logged to the `SystemLog` database.

### B. MQTT IoT Broker (Port 1883)
Manages event-driven hardware transitions and dispatch communication paths.
* **Topics & Payload Contracts**:
  * **Ambulance Telemetry Sync (Backup)**:
    * Topic: `mada/ambulance/{code}/telemetry`
    * Payload Schema:
      ```json
      { "lat": 32.0853, "lng": 34.7818, "speed": 85, "fuel": 92 }
      ```
  * **Ambulance Status Updates**:
    * Topic: `mada/ambulance/{code}/status`
    * Payload Schema:
      ```json
      { "status": "AVAILABLE" | "DISPATCHED" | "ON_SCENE", "sirenActive": boolean, "fuel": number }
      ```
  * **Ambulance Dispatch Orders**:
    * Topic: `mada/ambulance/{code}/dispatch`
    * Payload Schema:
      ```json
      { "incidentId": number, "lat": number, "lng": number }
      ```

### C. RabbitMQ Resolution Queue (Port 5672)
Processes heavy computations asynchronously.
* **Queue Name**: `dispatch_reports_queue`
* **Delivery Channel**: Durable Exchange, persistent message markers enabled.
* **Queue Payload Schema**:
  ```json
  { "jobId": "string", "incidentId": number }
  ```

### D. REST API Schema (Port 3001)

| HTTP Method | Route Path | Request Payload Schema | Successful Response | Details |
| :--- | :--- | :--- | :--- | :--- |
| **GET** | `/api/ambulances` | None | `Array<Ambulance>` | Lists all vehicle parameters. |
| **GET** | `/api/incidents` | None | `Array<Incident>` | Lists all active/historical emergencies. |
| **POST** | `/api/incidents` | `{ title: string, priority: "LOW"\|"MEDIUM"\|"HIGH"\|"CRITICAL", description: string, lat: number, lng: number }` | `201 Created` with `Incident` payload | Intakes an incoming emergency call. |
| **POST** | `/api/dispatch` | `{ ambulanceCode: string, incidentId: number }` | `{ success: true, ambulance: Ambulance, incident: Incident }` | Dispatches vehicle, toggles siren, fires MQTT coordinates. |
| **POST** | `/api/incidents/:id/resolve` | None | `{ success: true, incident: Incident, jobId: string }` | Marks incident resolved, frees vehicle, queues RabbitMQ compilation. |
| **GET** | `/api/reports` | None | `Array<ReportJob>` | Retrieves analytical worker reports. |
| **GET** | `/api/logs` | None | `Array<SystemLog>` | Retrieves system terminal log files. |
| **POST** | `/api/qa/mock-error` | `{ dbDelayMs?: number, dbErrorActive?: boolean, mqErrorActive?: boolean }` | `{ success: true, config: QAConfig }` | Injects system chaos for negative path testing. |
| **POST** | `/api/qa/reset` | None | `{ success: true, message: string }` | Clean-resets database schemas (for test isolation). |

---

## 🗄️ Database Model ERD Schema (PostgreSQL)

```text
  +-----------------------------------+          +-----------------------------------+
  |            Ambulance              |          |            Incident               |
  +-----------------------------------+          +-----------------------------------+
  | id          : Int (PK, AutoInc)   |          | id            : Int (PK, AutoInc) |
  | code        : String (Unique)     |          | title         : String            |
  | type        : String (BASIC/ICU/CYCLE)       | description   : String            |
  | status      : String (AVAILABLE...) |          | priority      : String (CRITICAL..)|
  | lat         : Float               |          | status        : String (REPORTED..|
  | lng         : Float               |          | lat           : Float             |
  | speed       : Float               |          | lng           : Float             |
  | fuel        : Int                 |          | ambulanceCode : String (Nullable) |
  | sirenActive : Boolean             |          | createdAt     : DateTime          |
  | updatedAt   : DateTime            |          | resolvedAt    : DateTime(Nullable)|
  +-----------------------------------+          +-----------------------------------+

  +-----------------------------------+          +-----------------------------------+
  |            ReportJob              |          |            SystemLog              |
  +-----------------------------------+          +-----------------------------------+
  | id          : String (PK)         |          | id        : Int (PK, AutoInc)     |
  | incidentId  : Int                 |          | source    : String (API/UDP/MQ)   |
  | status      : String (PENDING...) |          | level     : String (INFO/WARN/ERR)|
  | summary     : Text (JSON Summary) |          | message   : String                |
  | createdAt   : DateTime            |          | timestamp : DateTime              |
  | completedAt : DateTime(Nullable)  |          +-----------------------------------+
  +-----------------------------------+
```

---

## 🛠️ Developer Roadmap & Extensibility Tasks

If you are an IDE developer or automated coding agent taking over this project, here is a roadmap of recommended extensions to build next:

### 🚀 Milestone 1: Automated Test Suites (Immediate Priority)
- **Frontend UI & API Tests (Playwright)**:
  - Create a new directory `/tests` in root.
  - Install Playwright (`npm init playwright@latest`).
  - Write test specs practicing the three locator patterns (XPath sibling traversals on `/frontend/src/components/FleetTable.tsx`, ARIA Roles on `/frontend/src/components/ControlPanel.tsx`, and Custom Test IDs on `/frontend/src/components/LeafletMap.tsx`).
- **Low-Level Socket Test Specs**:
  - Implement integration tests targeting UDP port `41234`. Use `dgram` in the test suite to stream coordinates and assert SQL database updates.

### 🔐 Milestone 2: Dispatcher Authentication
- **Requirements**:
  - Add a secure login system for emergency dispatch operators.
  - Create a `User` model in `schema.prisma` (`username`, `passwordHash`, `role`).
  - Secure `/api/dispatch` and `/api/incidents` REST endpoints using JWT tokens.
  - **QA Training Value**: Forces QA engineers to learn authentication token storage injection, header signing, and session-state validation in automated testing!

### 🌍 Milestone 3: Route Calculations (OpenStreetMap API)
- **Requirements**:
  - Replace the straight-line coordinate calculation vector inside `/simulator/src/simulator.ts` with real-world street routing calculations.
  - Integrate a free routing server API (like OSRM - Open Source Routing Machine) or a simple coordinate waypoint database.
  - **QA Training Value**: Makes vehicle telemetry movement patterns realistic and tests system integration with third-party REST API limits.
