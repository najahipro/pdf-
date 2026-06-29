using System;
using System.IO;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using PdfMicroservice.Models;
using PdfMicroservice.Services;

namespace PdfMicroservice.Controllers
{
    [ApiController]
    [Route("api/pdf/jobs")]
    public class PdfJobsController : ControllerBase
    {
        private readonly IJobQueue _jobQueue;
        private readonly ILogger<PdfJobsController> _logger;
        private const string UploadFolder = "temp_uploads";
        private const string OutputFolder = "temp_outputs";

        public PdfJobsController(IJobQueue jobQueue, ILogger<PdfJobsController> logger)
        {
            _jobQueue = jobQueue;
            _logger = logger;

            // Ensure physical folders are present
            Directory.CreateDirectory(UploadFolder);
            Directory.CreateDirectory(OutputFolder);
        }

        /// <summary>
        /// Submits a PDF file for asynchronous processing
        /// </summary>
        [HttpPost]
        [DisableRequestSizeLimit]
        public async Task<IActionResult> CreateJob([FromForm] IFormFile file, [FromForm] string operationType)
        {
            if (file == null || file.Length == 0)
            {
                return BadRequest(new { error = "No file was uploaded." });
            }

            var jobId = Guid.NewGuid();
            var extension = Path.GetExtension(file.FileName);
            var inputFilePath = Path.Combine(UploadFolder, $"{jobId}_in{extension}");
            var outputFilePath = Path.Combine(OutputFolder, $"{jobId}_out.pdf");

            try
            {
                // Write incoming binary data asynchronously to disk storage
                using (var stream = new FileStream(inputFilePath, FileMode.Create, FileAccess.Write, FileShare.None, 4096, useAsync: true))
                {
                    await file.CopyToAsync(stream);
                }

                var job = new PdfJob
                {
                    Id = jobId,
                    OperationType = operationType ?? "compress",
                    Status = JobStatus.Queued,
                    InputFilePath = inputFilePath,
                    OutputFilePath = outputFilePath,
                    Progress = 0,
                    CreatedAt = DateTime.UtcNow
                };

                // Enqueue the job for execution in background service
                await _jobQueue.EnqueueAsync(job);

                _logger.LogInformation("Enqueued job {JobId} for Operation {Operation}", jobId, operationType);

                return Accepted(new 
                { 
                    jobId = jobId, 
                    status = "Queued", 
                    message = "Job enqueued successfully. Use the returned jobId to poll status." 
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to enqueue job.");
                return StatusCode(StatusCodes.Status500InternalServerError, new { error = "An error occurred while enqueuing the job." });
            }
        }

        /// <summary>
        /// Retrieves the current status and progress of a job
        /// </summary>
        [HttpGet("{id}")]
        public IActionResult GetJobStatus(Guid id)
        {
            if (!_jobQueue.TryGetJob(id, out var job) || job == null)
            {
                return NotFound(new { error = $"Job with ID {id} was not found." });
            }

            string? downloadUrl = null;
            if (job.Status == JobStatus.Completed)
            {
                // Return relative URL that points to this microservice's download route
                downloadUrl = $"/api/pdf/jobs/{id}/download";
            }

            return Ok(new JobStatusResponse(
                job.Id,
                job.Status.ToString(),
                job.Progress,
                job.ErrorMessage,
                downloadUrl
            ));
        }

        /// <summary>
        /// Streams and downloads the completed PDF output
        /// </summary>
        [HttpGet("{id}/download")]
        public IActionResult DownloadResult(Guid id)
        {
            if (!_jobQueue.TryGetJob(id, out var job) || job == null)
            {
                return NotFound(new { error = $"Job with ID {id} was not found." });
            }

            if (job.Status != JobStatus.Completed)
            {
                return BadRequest(new { error = $"Job status is '{job.Status}'. The file cannot be downloaded until it is completed." });
            }

            if (!System.IO.File.Exists(job.OutputFilePath))
            {
                return NotFound(new { error = "The processed output file could not be found on the server." });
            }

            // Stream file contents
            var fileStream = new FileStream(job.OutputFilePath, FileMode.Open, FileAccess.Read, FileShare.Read, 4096, useAsync: true);

            // Clean up files in the background after the response finishes streaming
            // We register an async callback on HttpContext.Response to clean up once download completes
            HttpContext.Response.OnCompleted(async () =>
            {
                await Task.Delay(5000); // 5-second buffer to allow stream to close safely
                try
                {
                    if (System.IO.File.Exists(job.InputFilePath))
                    {
                        System.IO.File.Delete(job.InputFilePath);
                    }
                    if (System.IO.File.Exists(job.OutputFilePath))
                    {
                        System.IO.File.Delete(job.OutputFilePath);
                    }
                    _logger.LogInformation("Cleaned up temp files for Job {JobId}.", job.Id);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Failed to delete temporary files for Job {JobId}", job.Id);
                }
            });

            return File(fileStream, "application/pdf", $"najahipro_processed_{job.Id}.pdf");
        }
    }
}
