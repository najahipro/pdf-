using System;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using PdfMicroservice.Services;

var builder = WebApplication.CreateBuilder(args);

// Add controllers
builder.Services.AddControllers();

// Configure multi-part form limits to support uploading files up to 500 MB
builder.Services.Configure<FormOptions>(options =>
{
    options.MultipartBodyLengthLimit = 524288000;
});

// Configure JSON serialization to format enums as strings for API responses
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.Converters.Add(new System.Text.Json.Serialization.JsonStringEnumConverter());
    });

// Register Job Queue as a singleton (in-memory channel)
builder.Services.AddSingleton<IJobQueue, ChannelJobQueue>();

// Register PDF processing logic
builder.Services.AddTransient<IPdfProcessingService, PdfProcessingService>();

// Register persistent background worker to dequeue and process jobs
builder.Services.AddHostedService<PdfProcessorBackgroundWorker>();

// Configure OpenAPI/Swagger
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Configure CORS to receive requests from Next.js frontend
builder.Services.AddCors(options =>
{
    options.AddPolicy("NextJsFrontendPolicy", policy =>
    {
        policy.WithOrigins("http://localhost:3000") // Next.js port
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// Enable CORS
app.UseCors("NextJsFrontendPolicy");

app.UseAuthorization();

// Map routes
app.MapControllers();

app.Run();
