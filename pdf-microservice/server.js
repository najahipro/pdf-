import express from 'express';
import cors from 'cors';
import pdfRoutes from './routes/pdf.routes.js';
import { errorHandler } from './middlewares/error.middleware.js';

const app = express();
const PORT = process.env.PORT || 4000;

// Strict CORS configuration
// Change the origin to exactly match your Next.js frontend in production
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// Routes
app.use('/api/pdf', pdfRoutes);

// Global Error Handler
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`PDF Microservice running on port ${PORT}`);
});
