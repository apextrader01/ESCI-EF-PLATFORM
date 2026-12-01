import express from 'express';
import http from 'http';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

import authRoutes from './routes/auth.routes';
import contractorRoutes from './routes/contractor.routes';
import workerRoutes from './routes/worker.routes';
import adminRoutes from './routes/admin.routes';
import { initSocketServer } from './services/socket.service';

const app = express();
const server = http.createServer(app);

// CORS configuration for local dev, web clients and Capacitor mobile apps
app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-device-id'],
  })
);

app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// Static uploads directory
const uploadsDir = path.join(__dirname, '../uploads');
app.use('/uploads', express.static(uploadsDir));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/contractor', contractorRoutes);
app.use('/api/worker', workerRoutes);
app.use('/api/admin', adminRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'ShortEdge Blue-Collar Payroll & Statutory Engine',
    version: '2.0.0',
    region: 'Kerala, India',
    statutoryCeilings: {
      epfoMonthlyCeiling: 25000,
      esicMonthlyCeiling: 21000,
      keralaLwfMonthly: 100,
      keralaPtEnforced: true,
    },
  });
});

// Initialize Socket.io
initSocketServer(server);

// Global Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled server error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
  });
});

const PORT = process.env.PORT || 5000;

if (process.env.NODE_ENV !== 'test') {
  server.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(`⚡ ShortEdge Blue-Collar Platform Server running on port ${PORT}`);
    console.log(`🌍 Health check: http://localhost:${PORT}/api/health`);
    console.log(`💼 Statutory Engine: 2026 Code on Social Security Active`);
    console.log(`=======================================================`);
  });
}

export { app, server };
