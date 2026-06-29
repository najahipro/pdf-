using System;
using System.Threading;
using System.Threading.Tasks;
using PdfMicroservice.Models;

namespace PdfMicroservice.Services
{
    public interface IJobQueue
    {
        ValueTask EnqueueAsync(PdfJob job);
        ValueTask<PdfJob> DequeueAsync(CancellationToken cancellationToken);
        bool TryGetJob(Guid jobId, out PdfJob? job);
        void UpdateJob(PdfJob job);
    }
}
