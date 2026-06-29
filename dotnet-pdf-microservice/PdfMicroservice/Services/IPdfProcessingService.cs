using System;
using System.Threading.Tasks;
using PdfMicroservice.Models;

namespace PdfMicroservice.Services
{
    public interface IPdfProcessingService
    {
        Task ProcessJobAsync(PdfJob job, Action<int> updateProgress);
    }
}
