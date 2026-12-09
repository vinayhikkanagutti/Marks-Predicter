import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { DEFAULT_STUDENTS_CSV } from './server/defaultDataset.ts';
import {
  Hyperparameters,
  PredictionOutput,
  StudentInput,
  StudentPerformanceMLPipeline,
  StudentRecord,
  clamp,
} from './server/mlEngine.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STUDENTS_CSV_PATH = path.resolve(DATA_DIR, 'students.csv');
const PREDICTIONS_JSON_PATH = path.resolve(DATA_DIR, 'predictions.json');

fs.mkdirSync(DATA_DIR, { recursive: true });

if (!fs.existsSync(STUDENTS_CSV_PATH)) {
  fs.writeFileSync(STUDENTS_CSV_PATH, DEFAULT_STUDENTS_CSV, 'utf8');
}

interface SavedPrediction {
  id: string;
  studentName: string;
  createdAt: string;
  prediction: PredictionOutput;
}

function readPredictions(): SavedPrediction[] {
  try {
    if (!fs.existsSync(PREDICTIONS_JSON_PATH)) return [];
    const raw = fs.readFileSync(PREDICTIONS_JSON_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writePredictions(list: SavedPrediction[]): void {
  fs.writeFileSync(PREDICTIONS_JSON_PATH, JSON.stringify(list.slice(0, 100), null, 2), 'utf8');
}

function sanitizeCsvField(value: string): string {
  const cleaned = value.replace(/[\r\n]/g, ' ').trim();
  const formulaSafe = /^[=+\-@\t]/.test(cleaned) ? `'${cleaned}` : cleaned;
  if (formulaSafe.includes(',') || formulaSafe.includes('"')) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}

function recordsToCsv(records: StudentRecord[]): string {
  const header =
    'student_id,name,attendance,previous_marks,study_hours,assignments_completed,participation,final_marks';
  const rows = records.map((r) =>
    [
      sanitizeCsvField(r.id),
      sanitizeCsvField(r.name),
      r.attendance,
      r.previousMarks,
      r.studyHours,
      r.assignmentsCompleted,
      r.participation,
      r.finalMarks,
    ].join(',')
  );
  return `${header}\n${rows.join('\n')}\n`;
}

function validateStudentInput(body: unknown): { input?: StudentInput; error?: string } {
  if (!body || typeof body !== 'object') {
    return { error: 'Request body must be a JSON object.' };
  }
  const b = body as Record<string, unknown>;
  const fields: Array<{ key: keyof StudentInput; min: number; max: number; label: string }> = [
    { key: 'attendance', min: 0, max: 100, label: 'Attendance' },
    { key: 'previousMarks', min: 0, max: 100, label: 'Previous Marks' },
    { key: 'studyHours', min: 0, max: 12, label: 'Study Hours' },
    { key: 'assignmentsCompleted', min: 0, max: 100, label: 'Assignments Completed' },
    { key: 'participation', min: 0, max: 100, label: 'Class Participation' },
  ];

  const parsed: Partial<StudentInput> = {};
  for (const f of fields) {
    const val = Number(b[f.key]);
    if (!Number.isFinite(val)) {
      return { error: `${f.label} must be a valid number.` };
    }
    if (val < f.min || val > f.max) {
      return { error: `${f.label} must be between ${f.min} and ${f.max}.` };
    }
    parsed[f.key] = val;
  }

  return { input: parsed as StudentInput };
}

let currentHyperparams: Hyperparameters = {
  testSplitRatio: 0.2,
  treeMaxDepth: 4,
  forestTrees: 25,
  logisticLearningRate: 0.25,
};

let pipeline = new StudentPerformanceMLPipeline(
  fs.readFileSync(STUDENTS_CSV_PATH, 'utf8'),
  currentHyperparams
);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      recordsCount: pipeline.records.length,
      trainedAt: pipeline.metrics.trainedAt,
    });
  });

  app.get('/api/dataset', (_req: Request, res: Response) => {
    res.json({
      records: pipeline.records,
      preprocessing: pipeline.preprocessing,
    });
  });

  app.post('/api/dataset/students', (req: Request, res: Response) => {
    const { input, error } = validateStudentInput(req.body);
    if (error || !input) {
      res.status(400).json({ error: error || 'Invalid student input.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const nameRaw = typeof body.name === 'string' ? body.name.trim() : '';
    if (!nameRaw || nameRaw.length > 64) {
      res.status(400).json({ error: 'Student name is required (1-64 characters).' });
      return;
    }

    const finalMarks = Number(body.finalMarks);
    if (!Number.isFinite(finalMarks) || finalMarks < 0 || finalMarks > 100) {
      res.status(400).json({ error: 'Final marks must be between 0 and 100.' });
      return;
    }

    const maxNum = pipeline.records.reduce((max, r) => {
      const m = /^STU-(\d+)$/.exec(r.id);
      return m ? Math.max(max, Number(m[1])) : max;
    }, 1120);
    const nextId = `STU-${maxNum + 1}`;

    const newRecord: StudentRecord = {
      id: nextId,
      name: nameRaw.replace(/[\r\n]/g, ' '),
      ...input,
      finalMarks,
      category:
        finalMarks >= 85
          ? 'Excellent'
          : finalMarks >= 70
            ? 'Good'
            : finalMarks >= 55
              ? 'Average'
              : 'Needs Improvement',
      imputedFields: [],
    };

    const nextRecords = [...pipeline.records, newRecord];
    const csvContent = recordsToCsv(nextRecords);
    fs.writeFileSync(STUDENTS_CSV_PATH, csvContent, 'utf8');
    pipeline.loadAndTrain(csvContent, currentHyperparams);

    res.status(201).json({
      added: newRecord,
      records: pipeline.records,
      preprocessing: pipeline.preprocessing,
      metrics: pipeline.metrics,
    });
  });

  app.delete('/api/dataset/students/:id', (req: Request, res: Response) => {
    const targetId = String(req.params.id || '').trim();
    if (!targetId) {
      res.status(400).json({ error: 'Student ID is required.' });
      return;
    }
    if (pipeline.records.length <= 12) {
      res
        .status(400)
        .json({ error: 'Cannot delete below 12 records required for model training.' });
      return;
    }

    const filtered = pipeline.records.filter((r) => r.id !== targetId);
    if (filtered.length === pipeline.records.length) {
      res.status(404).json({ error: 'Student record not found.' });
      return;
    }

    const csvContent = recordsToCsv(filtered);
    fs.writeFileSync(STUDENTS_CSV_PATH, csvContent, 'utf8');
    pipeline.loadAndTrain(csvContent, currentHyperparams);

    res.json({
      records: pipeline.records,
      preprocessing: pipeline.preprocessing,
      metrics: pipeline.metrics,
    });
  });

  app.post('/api/dataset/upload', (req: Request, res: Response) => {
    const csvText = typeof req.body?.csvText === 'string' ? req.body.csvText : '';
    if (!csvText.trim()) {
      res.status(400).json({ error: 'CSV content cannot be empty.' });
      return;
    }
    if (csvText.length > 512 * 1024) {
      res.status(400).json({ error: 'CSV payload exceeds 512KB limit.' });
      return;
    }

    try {
      const candidate = new StudentPerformanceMLPipeline(csvText, currentHyperparams);
      fs.writeFileSync(STUDENTS_CSV_PATH, csvText, 'utf8');
      pipeline = candidate;
      res.json({
        records: pipeline.records,
        preprocessing: pipeline.preprocessing,
        metrics: pipeline.metrics,
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Invalid CSV dataset format.',
      });
    }
  });

  app.post('/api/dataset/reset', (_req: Request, res: Response) => {
    fs.writeFileSync(STUDENTS_CSV_PATH, DEFAULT_STUDENTS_CSV, 'utf8');
    pipeline.loadAndTrain(DEFAULT_STUDENTS_CSV, currentHyperparams);
    res.json({
      records: pipeline.records,
      preprocessing: pipeline.preprocessing,
      metrics: pipeline.metrics,
    });
  });

  app.get('/api/dataset/export', (_req: Request, res: Response) => {
    const csv = recordsToCsv(pipeline.records);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="student_performance_dataset.csv"');
    res.send(csv);
  });

  app.get('/api/models/metrics', (_req: Request, res: Response) => {
    res.json({
      metrics: pipeline.metrics,
      preprocessing: pipeline.preprocessing,
    });
  });

  app.post('/api/models/train', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const testSplitRatio = clamp(
      Number(body.testSplitRatio ?? currentHyperparams.testSplitRatio) || 0.2,
      0.1,
      0.4
    );
    const treeMaxDepth = Math.round(
      clamp(Number(body.treeMaxDepth ?? currentHyperparams.treeMaxDepth) || 4, 2, 6)
    );
    const forestTrees = Math.round(
      clamp(Number(body.forestTrees ?? currentHyperparams.forestTrees) || 25, 5, 60)
    );
    const logisticLearningRate = clamp(
      Number(body.logisticLearningRate ?? currentHyperparams.logisticLearningRate) || 0.25,
      0.05,
      1.0
    );

    currentHyperparams = {
      testSplitRatio,
      treeMaxDepth,
      forestTrees,
      logisticLearningRate,
    };

    const csvText = fs.readFileSync(STUDENTS_CSV_PATH, 'utf8');
    pipeline.loadAndTrain(csvText, currentHyperparams);

    res.json({
      metrics: pipeline.metrics,
      preprocessing: pipeline.preprocessing,
    });
  });

  app.post('/api/predict', (req: Request, res: Response) => {
    const { input, error } = validateStudentInput(req.body);
    if (error || !input) {
      res.status(400).json({ error: error || 'Invalid prediction inputs.' });
      return;
    }

    const prediction = pipeline.predict(input);
    const saveRecord = Boolean(req.body?.saveRecord);
    const studentNameRaw =
      typeof req.body?.studentName === 'string' ? req.body.studentName.trim() : '';

    let savedEntry: SavedPrediction | null = null;
    if (saveRecord) {
      const existing = readPredictions();
      savedEntry = {
        id: `PRED-${Date.now().toString(36).toUpperCase()}`,
        studentName: (studentNameRaw || 'Unnamed Student').slice(0, 64),
        createdAt: new Date().toISOString(),
        prediction,
      };
      writePredictions([savedEntry, ...existing]);
    }

    res.json({ prediction, savedEntry });
  });

  app.get('/api/predictions', (_req: Request, res: Response) => {
    res.json({ predictions: readPredictions() });
  });

  app.delete('/api/predictions/:id', (req: Request, res: Response) => {
    const targetId = String(req.params.id || '').trim();
    const existing = readPredictions();
    const next = existing.filter((p) => p.id !== targetId);
    writePredictions(next);
    res.json({ predictions: next });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
