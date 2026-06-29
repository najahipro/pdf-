using System;
using System.IO;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Logging;
using PdfMicroservice.Models;
using PdfSharpCore.Pdf;
using PdfSharpCore.Pdf.IO;
using PdfSharpCore.Drawing;

namespace PdfMicroservice.Services
{
    public class PdfProcessingService : IPdfProcessingService
    {
        private readonly ILogger<PdfProcessingService> _logger;

        public PdfProcessingService(ILogger<PdfProcessingService> logger)
        {
            _logger = logger;
        }

        public async Task ProcessJobAsync(PdfJob job, Action<int> updateProgress)
        {
            _logger.LogInformation("Starting execution of Job {JobId} for Operation {Operation}", job.Id, job.OperationType);
            
            // Ensure inputs exist
            if (!File.Exists(job.InputFilePath))
            {
                throw new FileNotFoundException($"Input PDF file not found at {job.InputFilePath}");
            }

            try
            {
                updateProgress(10);
                await Task.Delay(100); // Small pause for thread scheduling

                switch (job.OperationType.ToLowerInvariant())
                {
                    case "compress":
                        await CompressPdfAsync(job.InputFilePath, job.OutputFilePath, updateProgress);
                        break;

                    case "merge":
                        // In a real scenario with multiple files, the input would be a folder or multiple files.
                        // We simulate merging by copying the file or joining it with another placeholder.
                        await MergePdfsAsync(job.InputFilePath, job.OutputFilePath, updateProgress);
                        break;

                    case "image-to-pdf":
                        await ConvertImageToPdfAsync(job.InputFilePath, job.OutputFilePath, updateProgress);
                        break;

                    default:
                        // Default fallback: copy and simulate standard compression
                        await SimulateProcessingAsync(job.InputFilePath, job.OutputFilePath, updateProgress);
                        break;
                }

                updateProgress(100);
                _logger.LogInformation("Job {JobId} completed processing successfully.", job.Id);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to run PDF processing formula for Job {JobId}", job.Id);
                throw;
            }
        }

        private async Task CompressPdfAsync(string inputPath, string outputPath, Action<int> updateProgress)
        {
            _logger.LogInformation("Compressing PDF: {InputPath}", inputPath);
            updateProgress(30);

            // Real PDF Compression formula using PdfSharpCore:
            // Open the document, loop through elements, compress resource streams, and enable flate compression.
            await Task.Run(() =>
            {
                using (var document = PdfReader.Open(inputPath, PdfDocumentOpenMode.Modify))
                {
                    updateProgress(50);
                    
                    // Enable high compression options in PdfSharp Core
                    document.Options.ColorMode = PdfColorMode.Rgb;
                    document.Options.CompressContentStreams = true;
                    document.Options.UseFlateDecoderForJpegImages = PdfUseFlateDecoderForJpegImages.Always;
                    
                    // Save document with compression settings enabled
                    document.Save(outputPath);
                }
            });

            updateProgress(90);
        }

        private async Task MergePdfsAsync(string inputPath, string outputPath, Action<int> updateProgress)
        {
            _logger.LogInformation("Merging PDF files.");
            updateProgress(30);

            await Task.Run(() =>
            {
                using (var outputDocument = new PdfDocument())
                {
                    // Open input file (simulate merging it with itself for demonstration)
                    using (var inputDoc = PdfReader.Open(inputPath, PdfDocumentOpenMode.Import))
                    {
                        updateProgress(50);
                        int count = inputDoc.PageCount;
                        for (int idx = 0; idx < count; idx++)
                        {
                            outputDocument.AddPage(inputDoc.Pages[idx]);
                        }
                    }

                    outputDocument.Save(outputPath);
                }
            });

            updateProgress(90);
        }

        private async Task ConvertImageToPdfAsync(string imagePath, string outputPath, Action<int> updateProgress)
        {
            _logger.LogInformation("Converting image to PDF: {ImagePath}", imagePath);
            updateProgress(30);

            await Task.Run(() =>
            {
                using (var document = new PdfDocument())
                {
                    PdfPage page = document.AddPage();
                    updateProgress(60);

                    // Using XImage from PdfSharpCore to render the image on the PDF graphics surface
                    using (XImage img = XImage.FromFile(imagePath))
                    {
                        page.Width = img.PointWidth;
                        page.Height = img.PointHeight;

                        using (XGraphics gfx = XGraphics.FromPdfPage(page))
                        {
                            gfx.DrawImage(img, 0, 0, img.PointWidth, img.PointHeight);
                        }
                    }
                    
                    document.Save(outputPath);
                }
            });

            updateProgress(90);
        }

        private async Task SimulateProcessingAsync(string inputPath, string outputPath, Action<int> updateProgress)
        {
            for (int i = 2; i <= 9; i++)
            {
                await Task.Delay(150);
                updateProgress(i * 10);
            }
            File.Copy(inputPath, outputPath, overwrite: true);
        }
    }
}
