import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { initialData } from './src/data/sampleData.ts';
import { processVoiceCommand } from './server/voiceAssistant.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'store.json');

// Ensure data folder and db file exist
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf-8');
}

function readDatabase() {
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading database file, returning default:', err);
    return initialData;
  }
}

function writeDatabase(data: any) {
  try {
    data.lastUpdated = new Date().toISOString();
    const tempFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tempFile, DB_FILE);
    return true;
  } catch (err) {
    console.error('Error writing database file:', err);
    return false;
  }
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '20mb' }));

  // API Endpoints
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  app.get('/api/db', (req, res) => {
    const db = readDatabase();
    res.json(db);
  });

  app.post('/api/db/sync', (req, res) => {
    const success = writeDatabase(req.body);
    if (success) {
      res.json({ success: true, lastUpdated: new Date().toISOString() });
    } else {
      res.status(500).json({ error: 'Failed to write database file' });
    }
  });

  app.post('/api/db/reset', (req, res) => {
    // Preserve existing TEST CUSTOMER even during reset
    const currentDb = readDatabase();
    const testCustomer = currentDb.customers?.find(
      (c: any) => c.name?.toUpperCase().includes('TEST CUSTOMER') || c.id === 'CUST-TEST'
    );
    const resetData = { ...initialData };
    if (testCustomer && !resetData.customers.some((c: any) => c.id === testCustomer.id)) {
      resetData.customers = [...resetData.customers, testCustomer];
    }
    const success = writeDatabase(resetData);
    if (success) {
      res.json({ success: true, data: resetData });
    } else {
      res.status(500).json({ error: 'Failed to reset database' });
    }
  });

  // Complete JSON Backup Export Endpoint
  app.get('/api/backup/export', (req, res) => {
    const db = readDatabase();
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `arora_laptop_backup_${timestamp}.json`;

    const backupPayload = {
      app: 'Laptop Shop Manager & Tracker - Arora Laptop Hisar',
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      shopName: 'Arora Laptop Hisar',
      recordCounts: {
        customers: db.customers?.length || 0,
        repairs: db.repairs?.length || 0,
        inventory: db.inventory?.length || 0,
        sales: db.sales?.length || 0,
        payments: db.payments?.length || 0,
        expenses: db.expenses?.length || 0,
        technicians: db.technicians?.length || 0,
      },
      data: db,
    };

    if (req.query.download === 'true') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(JSON.stringify(backupPayload, null, 2));
    } else {
      res.json(backupPayload);
    }
  });

  // Complete JSON Backup Restore Endpoint with Pre-Restore Snapshot & Validation
  app.post('/api/backup/restore', (req, res) => {
    try {
      const payload = req.body;
      const incomingDb = payload.data || payload;

      // Validate required collections
      const requiredCollections = ['customers', 'repairs', 'inventory', 'sales', 'payments', 'expenses', 'technicians'];
      const missing = requiredCollections.filter(key => !Array.isArray(incomingDb[key]));

      if (missing.length > 0) {
        return res.status(400).json({
          error: `Invalid backup file format. Missing array collections: ${missing.join(', ')}`,
        });
      }

      // Preserve existing TEST CUSTOMER if requested or present in current database
      const currentDb = readDatabase();
      const testCustomer = currentDb.customers?.find(
        (c: any) => c.name?.toUpperCase().includes('TEST CUSTOMER') || c.id === 'CUST-TEST'
      );

      let targetCustomers = [...incomingDb.customers];
      if (testCustomer && !targetCustomers.some((c: any) => c.id === testCustomer.id || c.name?.toUpperCase().includes('TEST CUSTOMER'))) {
        targetCustomers.push(testCustomer);
      }

      const validatedDb = {
        lastUpdated: new Date().toISOString(),
        customers: targetCustomers,
        repairs: incomingDb.repairs,
        inventory: incomingDb.inventory,
        sales: incomingDb.sales,
        payments: incomingDb.payments,
        expenses: incomingDb.expenses,
        technicians: incomingDb.technicians,
      };

      // Create pre-restore safety snapshot on server disk
      try {
        const snapshotFile = path.join(DATA_DIR, `snapshot_before_restore_${Date.now()}.json`);
        fs.copyFileSync(DB_FILE, snapshotFile);
      } catch (snapErr) {
        console.warn('Could not write pre-restore snapshot file:', snapErr);
      }

      const success = writeDatabase(validatedDb);
      if (success) {
        res.json({
          success: true,
          restoredAt: new Date().toISOString(),
          recordCounts: {
            customers: validatedDb.customers.length,
            repairs: validatedDb.repairs.length,
            inventory: validatedDb.inventory.length,
            sales: validatedDb.sales.length,
            payments: validatedDb.payments.length,
            expenses: validatedDb.expenses.length,
            technicians: validatedDb.technicians.length,
          },
          data: validatedDb,
        });
      } else {
        res.status(500).json({ error: 'Failed to write restored database file to disk.' });
      }
    } catch (err: any) {
      console.error('Error in backup restore endpoint:', err);
      res.status(500).json({ error: err.message || 'Internal error during backup restore.' });
    }
  });

  // AI Voice Assistant "Shop Assistant" Endpoint
  app.post('/api/voice-assistant/command', async (req, res) => {
    try {
      const db = readDatabase();
      const result = await processVoiceCommand(req.body, db);
      res.json(result);
    } catch (err: any) {
      console.error('Error in voice assistant endpoint:', err);
      res.status(500).json({
        speechText: 'Maaf kijiye, voice assistant request process karne mein issue aaya.',
        action: { type: 'NONE' },
        error: err.message,
      });
    }
  });

  // Check if we are running in production or development
  const isProduction = process.env.NODE_ENV === 'production' && fs.existsSync(path.join(__dirname, 'dist'));

  if (!isProduction) {
    // Development mode: attach Vite dev server middleware
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log('Vite middleware mounted on Express development server');
  } else {
    // Production mode: serve built static files
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Arora Laptop Workshop Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
