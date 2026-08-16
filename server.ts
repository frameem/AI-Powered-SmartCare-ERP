import express, { Request, Response } from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { connectDB, getDatabaseStatus } from './server/config/database.js';
import { seedDatabase } from './server/seed.js';

// Route imports
import { authRouter } from './server/routes/auth.js';
import { usersRouter } from './server/routes/users.js';
import { rolesRouter } from './server/routes/roles.js';
import { patientsRouter } from './server/routes/patients.js';
import { clinicalRouter } from './server/routes/clinical.js';
import { employeesRouter } from './server/routes/employees.js';
import { attendanceRouter } from './server/routes/attendance.js';
import { leavesRouter } from './server/routes/leaves.js';
import { payrollRouter } from './server/routes/payroll.js';
import { laboratoryRouter } from './server/routes/laboratory.js';
import { pharmacyRouter } from './server/routes/pharmacy.js';
import { inventoryRouter } from './server/routes/inventory.js';
import { billingRouter } from './server/routes/billing.js';
import { accountsRouter } from './server/routes/accounts.js';
import { dashboardRouter } from './server/routes/dashboard.js';
import { aiRouter } from './server/routes/ai.js';
import { itRouter } from './server/routes/it.js';
import { procurementRouter } from './server/routes/procurement.js';
import { reportsRouter } from './server/routes/reports.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

// Enable CORS and body parsers
app.use(cors());
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// 1. Database Status and System Health Check
app.get('/api/database/status', (req: Request, res: Response) => {
  res.json(getDatabaseStatus());
});

app.get(['/api/health', '/api/system/health'], (req: Request, res: Response) => {
  const dbStatus = getDatabaseStatus();
  res.json({
    status: dbStatus.success ? 'healthy' : 'degraded',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    database: {
      status: dbStatus.success ? 'connected' : 'disconnected',
      connected: dbStatus.success,
      host: dbStatus.host || '127.0.0.1',
      name: dbStatus.database || 'smartcare_hospital_erp',
    },
    environment: process.env.NODE_ENV || 'development',
    serverPort: PORT,
  });
});

// 2. Mount API Routes
app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/roles', rolesRouter);
app.use('/api/patients', patientsRouter);
app.use('/api/clinical', clinicalRouter);

// Alias clinical shortcuts
app.use('/api/doctors', clinicalRouter);
app.use('/api/appointments', clinicalRouter);
app.use('/api/opd', clinicalRouter);
app.use('/api/ipd', clinicalRouter);
app.use('/api/beds', clinicalRouter);

// HRM and Staffing
app.use('/api/employees', employeesRouter);
app.use('/api/attendance', attendanceRouter);
app.use('/api/leaves', leavesRouter);
app.use('/api/payroll', payrollRouter);
app.use('/api/hrm/employees', employeesRouter);
app.use('/api/hrm/attendance', attendanceRouter);
app.use('/api/hrm/leaves', leavesRouter);

// Hospital Operations
app.use('/api/laboratory', laboratoryRouter);
app.use('/api/pharmacy', pharmacyRouter);
app.use('/api/inventory', inventoryRouter);
app.use('/api/billing', billingRouter);
app.use('/api/accounts', accountsRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/ai', aiRouter);
app.use('/api/it', itRouter);
app.use('/api/procurement', procurementRouter);
app.use('/api/reports', reportsRouter);

// 3. Setup Vite or Static File Handling
async function startServer() {
  try {
    console.log('Connecting to Hospital ERP MongoDB Database...');
    await connectDB();
    console.log('Running initial database seeder...');
    await seedDatabase();
    console.log('Hospital ERP Database is fully operational.');
  } catch (err: any) {
    console.error('Fatal Database Initialization Error:', err?.message);
  }

  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`====================================================`);
    console.log(`🏥 SMART CARE HOSPITAL ERP SERVER RUNNING`);
    console.log(`🌐 Port: ${PORT}`);
    console.log(`🔗 API Base: http://0.0.0.0:${PORT}/api`);
    console.log(`====================================================`);
  });
}

startServer();
