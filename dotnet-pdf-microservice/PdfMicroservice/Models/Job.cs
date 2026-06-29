using System;

namespace PdfMicroservice.Models
{
    public enum JobStatus
    {
        Queued,
        Processing,
        Completed,
        Failed
    }

    public class PdfJob
    {
        public Guid Id { get; set; }
        public string OperationType { get; set; } = "compress";
        public JobStatus Status { get; set; } = JobStatus.Queued;
        public string InputFilePath { get; set; } = string.Empty;
        public string OutputFilePath { get; set; } = string.Empty;
        public int Progress { get; set; } = 0;
        public string? ErrorMessage { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? CompletedAt { get; set; }
    }

    public record JobStatusResponse(
        Guid JobId,
        string Status,
        int Progress,
        string? ErrorMessage,
        string? DownloadUrl
    );
}
