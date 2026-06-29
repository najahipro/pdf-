# High-Performance PDF Processing Architecture
## .NET Core Microservice + Next.js Integration

This document outlines the asynchronous architecture designed to offload heavy PDF processing operations (e.g., merging, compressing, converting) from the main Next.js web application to a dedicated, high-performance **.NET Core Microservice** without blocking the Node.js event loop or HTTP connections.

---

## 1. Architectural Overview

### The Problem with Synchronous Processing
Traditional API routes process file operations synchronously:
1. The client uploads a large file (e.g., 50MB PDF).
2. The server blocks the request thread while executing CPU-intensive PDF operations (downsampling images, merging streams, rendering).
3. Under heavy loads or slow connections, this leads to **Vercel/Next.js timeouts (typically 10-30s)**, high CPU usage spiking node event loop latency, and a poor user experience.

### The Solution: Asynchronous Task Queue Pattern
By decoupling request reception from task execution, we instantly release the Next.js thread and let a background queue worker handle the computation:

```mermaid
graph TD
    Client[Web Client Browser]
    NextApp[Next.js API Gateway]
    DotNetApi[.NET Web API Controller]
    Queue[System.Threading.Channels Queue]
    Worker[C# Background Queue Worker]
    Storage[Temp File Storage]

    %% Flow
    Client -- 1. Upload File & Request --> NextApp
    NextApp -- 2. Proxy Upload --> DotNetApi
    DotNetApi -- 3a. Save to Disk --> Storage
    DotNetApi -- 3b. Push Job Metadata --> Queue
    DotNetApi -- 4. Return JobID (202 Accepted) --> NextApp
    NextApp -- 5. Return JobID --> Client
    
    %% Polling
    Client -- 6. Poll Status (Every 1s) --> NextApp
    NextApp -- 7. Check Status --> DotNetApi
    DotNetApi -- 8. Return Progress/State --> Client
    
    %% Processing
    Queue -- 9. Dequeue Job --> Worker
    Worker -- 10. Run PDF Formula (PdfSharpCore) --> Storage
    Worker -- 11. Mark Job "Completed" --> Queue
```

---

## 2. Sequence Diagram (Step-by-Step Flow)

The sequence diagram below details the end-to-end lifecycle of a single PDF processing job:

```mermaid
sequenceDiagram
    autonumber
    actor User as Client Browser
    participant Gateway as Next.js API Route
    participant Service as .NET Microservice
    participant Queue as Thread-safe Channel Queue
    participant Worker as Background Worker

    User->>Gateway: POST /api/pdf/async-compress (multipart/form-data)
    Note over Gateway: Converts File stream to blob
    Gateway->>Service: POST /api/pdf/jobs (operationType=compress)
    Note over Service: Generates unique JobID
    Note over Service: Saves file to temp_uploads/
    Service->>Queue: EnqueueJob(JobId, InputPath)
    Service-->>Gateway: 202 Accepted { jobId: "..." }
    Gateway-->>User: 200 OK { jobId: "...", status: "Queued" }

    par Background Loop
        Queue->>Worker: Dequeue Async
        Note over Worker: Status = Processing
        Worker->>Worker: Run PDF formulas (PdfSharpCore)
        Note over Worker: Status = Completed
    and Client Polling
        loop Every 1000ms
            User->>Gateway: GET /api/pdf/async-status/[jobId]
            Gateway->>Service: GET /api/pdf/jobs/[jobId]
            Service-->>Gateway: 200 OK { status: "Processing", progress: 60 }
            Gateway-->>User: 200 OK { status: "Processing", progress: 60 }
        end
    end

    Note over User: Status is Completed
    User->>Gateway: GET /api/pdf/async-download/[jobId]
    Gateway->>Service: GET /api/pdf/jobs/[jobId]/download
    Service-->>Gateway: File stream (binary PDF)
    Gateway-->>User: Stream to Browser
    Note over Service: Cleanup task triggers after download finishes (deletes temp files)
```

---

## 3. Core Components Code Structure

The microservice files are placed in the `dotnet-pdf-microservice/` directory and structured as follows:

```
dotnet-pdf-microservice/
├── PdfMicroservice.sln
└── PdfMicroservice/
    ├── Controllers/
    │   └── PdfJobsController.cs       # Job Creation, Status, and Download Endpoints
    ├── Models/
    │   └── Job.cs                     # Job Entity, Status Enums, and DTOs
    ├── Services/
    │   ├── IJobQueue.cs               # Job Queue Interface
    │   ├── ChannelJobQueue.cs         # Thread-safe in-memory Queue using System.Threading.Channels
    │   ├── IPdfProcessingService.cs   # PDF Engine Interface
    │   ├── PdfProcessingService.cs    # Implementation of Compress, Merge, Convert
    │   └── PdfProcessorBackgroundWorker.cs # BackgroundService Worker consuming Queue
    ├── Program.cs                     # Entry Point, CORS, Dependency Injection
    ├── appsettings.json               # Config Settings
    └── PdfMicroservice.csproj         # NuGet Package Dependencies (PdfSharpCore, ImageSharp)
```

### 3.1. Thread-Safe Producer-Consumer Queue (`ChannelJobQueue.cs`)
Instead of using standard C# `Queue<T>` (which is not thread-safe) or locking/blocking mechanisms, we leverage **`System.Threading.Channels`**. This provides high-performance, lock-free async producer-consumer patterns.
* The API controller acts as the **Producer** calling `EnqueueAsync`.
* The background worker acts as the **Consumer** calling `DequeueAsync`.
* Bounding the channel size (e.g. max 2000 jobs) prevents resource starvation and out-of-memory crashes if flooded.

### 3.2. Non-Blocking Background Worker (`PdfProcessorBackgroundWorker.cs`)
Inherits from .NET Core's built-in `BackgroundService`:
* Runs a continuous loop: `await _jobQueue.DequeueAsync(stoppingToken)`.
* Spawns worker tasks via `Task.Run` so a single slow PDF task does not bottleneck other enqueued jobs.
* Safely updates state dictionaries which are read by the controllers.

---

## 4. Next.js Routing Integration

Three proxy API routes are established in Next.js to communicate with the microservice:

1. **Submission Proxy** (`/api/pdf/async-compress/route.ts`):
   * Receives `multipart/form-data` upload.
   * Feeds file data as a blob to the C# microservice.
   * Returns job ID instantly without waiting for calculations.
2. **Status Proxy** (`/api/pdf/async-status/[jobId]/route.ts`):
   * Queries status and progress percent (0-100).
   * Prevents browser cache issues by disabling edge/router caching (`cache: 'no-store'`).
3. **Download Proxy** (`/api/pdf/async-download/[jobId]/route.ts`):
   * Pipes binary data directly to the client browser.

---

## 5. Security & Resource Cleanup

### Temporary Files Deletion
To prevent disk exhaustion:
* When a user downloads their processed PDF via `DownloadResult(...)`, a callback is registered on the HTTP Response completion handler: `HttpContext.Response.OnCompleted(async () => { ... })`.
* Five seconds after the stream completes successfully, a background task deletes the source `temp_uploads` and `temp_outputs` files.
* A daily cron job inside the microservice can also be scheduled to wipe files older than 24 hours.

---

## 6. Enterprise Scalability Upgrades

For high-traffic, production-grade applications, the in-memory queue and local disk storage can be easily swapped for distributed infrastructure:

1. **Distributed Queue**: Replace `System.Threading.Channels` with **RabbitMQ** or **Amazon SQS** via a package like **MassTransit**. This allows spawning multiple containerized worker microservices across different servers.
2. **Blob Storage**: Instead of storing files locally on disk, save uploads to **Amazon S3** or **Azure Blob Storage**. The Next.js app can generate a presigned upload URL, and the .NET service can read the file directly from S3.
3. **Database State Persistence**: Persist job metadata in **PostgreSQL** or **Redis** to allow queries across clustered application instances.
