using System;
using System.Collections.Concurrent;
using System.Threading;
using System.Threading.Channels;
using System.Threading.Tasks;
using PdfMicroservice.Models;

namespace PdfMicroservice.Services
{
    public class ChannelJobQueue : IJobQueue
    {
        private readonly Channel<PdfJob> _channel;
        private readonly ConcurrentDictionary<Guid, PdfJob> _jobs = new();

        public ChannelJobQueue(int capacity = 2000)
        {
            // Bounded channel ensures we don't experience out-of-memory errors due to spam
            var options = new BoundedChannelOptions(capacity)
            {
                FullMode = BoundedChannelFullMode.Wait,
                SingleReader = true, // We have a single background worker thread dequeueing items
                SingleWriter = false // Multiple Web API request threads can enqueue items
            };
            _channel = Channel.CreateBounded<PdfJob>(options);
        }

        public async ValueTask EnqueueAsync(PdfJob job)
        {
            _jobs[job.Id] = job;
            await _channel.Writer.WriteAsync(job);
        }

        public async ValueTask<PdfJob> DequeueAsync(CancellationToken cancellationToken)
        {
            return await _channel.Reader.ReadAsync(cancellationToken);
        }

        public bool TryGetJob(Guid jobId, out PdfJob? job)
        {
            return _jobs.TryGetValue(jobId, out job);
        }

        public void UpdateJob(PdfJob job)
        {
            _jobs[job.Id] = job;
        }
    }
}
