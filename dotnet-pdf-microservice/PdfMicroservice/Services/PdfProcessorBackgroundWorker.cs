using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using PdfMicroservice.Models;

namespace PdfMicroservice.Services
{
    public class PdfProcessorBackgroundWorker : BackgroundService
    {
        private readonly IJobQueue _jobQueue;
        private readonly IServiceProvider _serviceProvider;
        private readonly ILogger<PdfProcessorBackgroundWorker> _logger;

        public PdfProcessorBackgroundWorker(
            IJobQueue jobQueue,
            IServiceProvider serviceProvider,
            ILogger<PdfProcessorBackgroundWorker> logger)
        {
            _jobQueue = jobQueue;
            _serviceProvider = serviceProvider;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("PDF Processing Background Worker starting execution...");

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    // Dequeue the next job. This will block asynchronously without consuming CPU resources
                    var job = await _jobQueue.DequeueAsync(stoppingToken);

                    _logger.LogInformation("Job {JobId} dequeued. Starting processing.", job.Id);
                    
                    job.Status = JobStatus.Processing;
                    _jobQueue.UpdateJob(job);

                    // Execute each job in a separate task. This allows concurrent job processing.
                    // To restrict concurrency, you can await Task.Run or use a SemaphoreSlim.
                    _ = Task.Run(async () =>
                    {
                        using (var scope = _serviceProvider.CreateScope())
                        {
                            var processingService = scope.ServiceProvider.GetRequiredService<IPdfProcessingService>();
                            
                            try
                            {
                                await processingService.ProcessJobAsync(job, progress =>
                                {
                                    job.Progress = progress;
                                    _jobQueue.UpdateJob(job);
                                });

                                job.Status = JobStatus.Completed;
                                job.CompletedAt = DateTime.UtcNow;
                                _jobQueue.UpdateJob(job);
                                
                                _logger.LogInformation("Job {JobId} successfully processed and marked completed.", job.Id);
                            }
                            catch (Exception ex)
                            {
                                _logger.LogError(ex, "Failed to execute job {JobId}", job.Id);
                                job.Status = JobStatus.Failed;
                                job.ErrorMessage = ex.Message;
                                job.CompletedAt = DateTime.UtcNow;
                                _jobQueue.UpdateJob(job);
                            }
                        }
                    }, stoppingToken);
                }
                catch (OperationCanceledException)
                {
                    // Graceful exit when shutdown is requested
                    break;
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error occurred in the core PDF processing background loop.");
                    await Task.Delay(5000, stoppingToken); // Cool down before retrying
                }
            }

            _logger.LogInformation("PDF Processing Background Worker is stopping.");
        }
    }
}
