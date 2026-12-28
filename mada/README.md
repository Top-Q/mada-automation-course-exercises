# MADA Emergency Command Center (QA Automation Training Playground)

Welcome to the **MADA Emergency Command Center** training sandbox. This multi-protocol application is designed specifically as a testbed for QA automation engineers. It provides interactive, realistic playgrounds to practice writing and executing automated test frameworks across **Frontend, Backend (REST API), and Asynchronous Event integration layers (UDP, MQTT, RabbitMQ)**.

---

## 🚀 Architectural Blueprint

The platform consists of seven interconnected containers orchestrated via Docker Compose:

1. **Vite + React Frontend (Port 3000)**: Real-time dark glassmorphic command dashboard featuring Leaflet.js maps, active fleet tables, and a dynamic Locator Inspector.
2. **Express & UDP Backend (Port 3001)**: The core controller serving REST APIs, streaming SSE map updates, hosting a UDP socket server (port 41234), and communicating with database and brokers.
3. **Ambulance Simulator**: Telemetry simulator representing 5 active vehicles. Streams coordinates via high-frequency raw UDP packets and listens for dispatches via MQTT.
4. **RabbitMQ Worker Service**: Background task processor compiling incident summaries when marked resolved.
5. **PostgreSQL DB (Port 5432)**: Relational SQL storage managing ambulance coordinates, calls, reports, and logs.
6. **RabbitMQ Broker (Ports 5672, 15672)**: Advanced message queue manager. Includes a fully functional web-based dashboard at `http://localhost:15672` (Credentials: `guest` / `guest`).
7. **Eclipse Mosquitto MQTT Broker (Port 1883)**: The IoT gateway syncing ambulance statuses and sirens.

---

## 🛠️ Getting Started (Spinning up the Sandbox)

### Prerequisites
Make sure you have [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed on your machine.

### Installation & Launch
1. Open a terminal and navigate to the project directory:
   ```bash
   cd d:\MADA_Command_Center
   ```
2. Launch the entire container ecosystem:
   ```bash
   docker compose up --build
   ```
3. Docker will automatically pull base images, build Node containers, initialize PostgreSQL schemas, run database seeds, and launch the dev servers.
4. Once completed, access the applications at:
   - **Frontend UI Dashboard**: [http://localhost:3000](http://localhost:3000)
   - **Backend REST API REST**: [http://localhost:3001](http://localhost:3001)
   - **RabbitMQ Management Dashboard**: [http://localhost:15672](http://localhost:15672) (User: `guest` / Pass: `guest`)

---

## 🎯 QA Locator Training Guidelines (React Frontend)

The React frontend has been coded using three distinct locator patterns to challenge and train automation engineers on modern selector strategies:

### 1. Relative XPath (Sibling Node Axis)
* **Target Area**: The **Fleet Status Grid** (`data-testid="fleet-diagnostic-table"`).
* **The Challenge**: The operation buttons (Siren, Service) contain generic class selectors and do not have unique static IDs. Engineers must locate the row containing a specific vehicle identifier (e.g. `AMB-102`) and then traverse the DOM siblings to target its specific button.
* **Playwright Example**:
  ```javascript
  // Target the Siren button specifically for AMB-102 in the grid
  const sirenBtn = page.locator("//tr[td[text()='AMB-102']]//button[@data-testid='btn-toggle-siren']");
  await sirenBtn.click();
  ```

### 2. Semantic ARIA Accessibility Roles
* **Target Area**: The **Emergency Incident Cards** and **Add/Dispatch Modals**.
* **The Challenge**: Writing resilient, modern automation test locators relying on standard accessibility mappings (WAI-ARIA roles, attributes, and live-states) rather than static classes.
* **Playwright Example**:
  ```javascript
  // Open the Incident Intake form
  await page.getByRole('button', { name: 'Create new emergency incident' }).click();
  
  // Fill the intake form inside the modal
  const dialog = page.getByRole('dialog', { name: 'Emergency Intake Form' });
  await dialog.getByRole('textbox', { name: 'Emergency Title' }).fill('Active Structure Fire');
  await dialog.getByRole('combobox', { name: 'Triage Priority' }).selectOption('CRITICAL');
  await dialog.getByRole('button', { name: 'Intake Call' }).click();
  ```

### 3. Stable Custom Test IDs (`data-testid`)
* **Target Area**: The **Leaflet.js Map Canvas**, markers, and live log columns.
* **The Challenge**: Leaflet renders overlays inside canvas/SVGs where class elements change rapidly. Stable test identifiers are injected into these layers for easy testing.
* **Playwright Example**:
  ```javascript
  // Verify that an active ambulance marker exists on the Leaflet map
  await expect(page.locator('[data-testid="marker-vehicle-AMB-101"]')).toBeVisible();
  ```

---

## 🛰️ Multi-Protocol API Specifications & QA Test Scenarios

### A. Low-Level Network Testing (UDP Port 41234)
* **Goal**: Write scripts to broadcast high-frequency GPS coordinate coordinates directly into the socket and verify vehicle position updates.
* **Packet Payload Format**: `VEHICLE_CODE,LATITUDE,LONGITUDE,SPEED,FUEL`
* **Test Script Sample (Node.js)**:
  ```javascript
  const dgram = require('dgram');
  const client = dgram.createSocket('udp4');

  // Push AMB-104 towards specific coordinates
  const packet = "AMB-104,32.0792,34.7672,85,92";
  const buffer = Buffer.from(packet);

  client.send(buffer, 0, buffer.length, 41234, 'localhost', (err) => {
    if (err) console.error("Transmission error:", err);
    else console.log("UDP Datagram sent successfully!");
    client.close();
  });
  ```
* **Assertion**: Trigger the script, then execute a `GET http://localhost:3001/api/ambulances` REST call and assert that `lat` equals `32.0792` and `lng` equals `34.7672` in the response body.

### B. Event-Driven Broker Testing (MQTT Port 1883)
* **Topics**:
  - `mada/ambulance/{code}/status` (Siren active updates: `{ "status": "DISPATCHED", "sirenActive": true, "fuel": 95 }`)
  - `mada/ambulance/{code}/dispatch` (Incoming coordinates to vehicle: `{ "incidentId": 1, "lat": 32.083, "lng": 34.797 }`)
* **QA Integration Test Scenario**: Publish a simulated MQTT ambulance status message change. Verify that the UI terminal (under `System Events Kernel` tab) logs the incoming status change and updates the database row.

### C. Message Queue Worker Testing (RabbitMQ Port 5672)
* **Workflow**:
  1. REST call triggers incident resolution: `POST http://localhost:3001/api/incidents/{id}/resolve`
  2. The REST API immediately responds with a compilation `jobId` and inserts a `ReportJob` row in PostgreSQL with status `PENDING`.
  3. The REST API pushes a message to the `dispatch_reports_queue` on RabbitMQ.
  4. The background **Report Worker Service** consumes the message, simulates a 3-second analytic computation, and compiles vehicle distance/fuel consumption logs.
  5. The worker updates the `ReportJob` database row status to `COMPLETED` and saves a detailed JSON summary payload.
* **QA Automation Assertion**: 
  - Call the API, wait 4 seconds, and call `GET http://localhost:3001/api/reports`.
  - Assert that the specific `jobId` exists in the database and is marked `COMPLETED`.

---

## 🌪️ Sandbox Chaos Controls (Negative Path Testing)
To train QA engineers on **exception handling and resilience automation testing**, navigate to the **QA Sandbox Portal** tab in the UI. From here, you can programmatically inject errors into the system:

1. **Database Latency Slider**: Slide up to 4000ms delay. Excellent for writing testing timeout suites on frontend loaders!
2. **Database Outage Toggle**: Simulates SQL database failure. REST API endpoints will instantly drop connection and throw standard HTTP `500 Internal Server Errors`. QA must verify if the UI displays a clean alert banner instead of crashing!
3. **RabbitMQ Outage Toggle**: Simulates broker connection failure. Resolving incidents will immediately fail the queue dispatch. Verify that jobs are gracefully marked as `FAILED` with failure logs in database.
4. **Sanitize Sandbox Button**: Cleans the database, resets all sirens/coordinates/jobs, and boots a clean environment ready for a new isolated automation test run. Resets can also be triggered via `POST http://localhost:3001/api/qa/reset`.
