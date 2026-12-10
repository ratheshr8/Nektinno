import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { testConnection } from './config/database.js';

import authRoutes from './routes/auth.js';
import pondsRoutes from './routes/ponds.js';
import rolesRoutes from './routes/roles.js';
import usersRoutes from './routes/users.js';
import employeesRoutes from './routes/employees.js';
import investorsRoutes from './routes/investors.js';
import investmentsRoutes from './routes/investments.js';
import waterQualityRoutes from './routes/water-quality.js';
import samplingRoutes from './routes/sampling.js';
import feedManagementRoutes from './routes/feedManagement.js';
import recommendationsRoutes from './routes/recommendations.js';
import alertsRoutes from './routes/alerts.js';
import reportsRoutes from './routes/reports.js';
import auditLogRoutes from './routes/auditLog.js';
import financialRoutes from './routes/financial.js';
import pondPrepRoutes from './routes/pondPrep.js';
import waterPrepRoutes from './routes/waterPrep.js';
import seedSelectionsRoutes from './routes/seedSelections.js';
import plSurvivalRoutes from './routes/plSurvival.js';
import opexRoutes from './routes/opex.js';
import preStockingChecklistsRoutes from './routes/preStockingChecklists.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth', authRoutes);
app.use('/api/ponds', pondsRoutes);
app.use('/api/roles', rolesRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/employees', employeesRoutes);
app.use('/api/investors', investorsRoutes);
app.use('/api/investments', investmentsRoutes);
app.use('/api/water-quality', waterQualityRoutes);
app.use('/api/sampling', samplingRoutes);
app.use('/api/feed-management', feedManagementRoutes);
app.use('/api/recommendations', recommendationsRoutes);
app.use('/api/alerts', alertsRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/audit-log', auditLogRoutes);
app.use('/api/financial', financialRoutes);
app.use('/api/pond-prep', pondPrepRoutes);
app.use('/api/water-prep', waterPrepRoutes);
app.use('/api/seed-selections', seedSelectionsRoutes);
app.use('/api/pl-survival', plSurvivalRoutes);
app.use('/api/opex', opexRoutes);
app.use('/api/pre-stocking-checklists', preStockingChecklistsRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

const startServer = async () => {
  const dbConnected = await testConnection();

  if (!dbConnected) {
    console.error('Failed to connect to database. Please check your configuration.');
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/api/health`);
  });
};

startServer();
