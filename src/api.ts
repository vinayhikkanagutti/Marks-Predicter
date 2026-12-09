import {
  Hyperparameters,
  ModelMetricsSummary,
  PredictionOutput,
  PreprocessingSummary,
  SavedPrediction,
  StudentInput,
  StudentRecord,
} from './types';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}

export function fetchDataset() {
  return requestJson<{ records: StudentRecord[]; preprocessing: PreprocessingSummary }>(
    '/api/dataset'
  );
}

export function fetchModelMetrics() {
  return requestJson<{ metrics: ModelMetricsSummary; preprocessing: PreprocessingSummary }>(
    '/api/models/metrics'
  );
}

export function retrainModels(params: Partial<Hyperparameters>) {
  return requestJson<{ metrics: ModelMetricsSummary; preprocessing: PreprocessingSummary }>(
    '/api/models/train',
    {
      method: 'POST',
      body: JSON.stringify(params),
    }
  );
}

export function runPrediction(
  input: StudentInput,
  options?: { studentName?: string; saveRecord?: boolean }
) {
  return requestJson<{ prediction: PredictionOutput; savedEntry: SavedPrediction | null }>(
    '/api/predict',
    {
      method: 'POST',
      body: JSON.stringify({
        ...input,
        studentName: options?.studentName,
        saveRecord: options?.saveRecord ?? false,
      }),
    }
  );
}

export function fetchSavedPredictions() {
  return requestJson<{ predictions: SavedPrediction[] }>('/api/predictions');
}

export function deleteSavedPrediction(id: string) {
  return requestJson<{ predictions: SavedPrediction[] }>(
    `/api/predictions/${encodeURIComponent(id)}`,
    { method: 'DELETE' }
  );
}

export function addStudentRecord(
  payload: StudentInput & { name: string; finalMarks: number }
) {
  return requestJson<{
    added: StudentRecord;
    records: StudentRecord[];
    preprocessing: PreprocessingSummary;
    metrics: ModelMetricsSummary;
  }>('/api/dataset/students', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function deleteStudentRecord(id: string) {
  return requestJson<{
    records: StudentRecord[];
    preprocessing: PreprocessingSummary;
    metrics: ModelMetricsSummary;
  }>(`/api/dataset/students/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function uploadCsvDataset(csvText: string) {
  return requestJson<{
    records: StudentRecord[];
    preprocessing: PreprocessingSummary;
    metrics: ModelMetricsSummary;
  }>('/api/dataset/upload', {
    method: 'POST',
    body: JSON.stringify({ csvText }),
  });
}

export function resetDataset() {
  return requestJson<{
    records: StudentRecord[];
    preprocessing: PreprocessingSummary;
    metrics: ModelMetricsSummary;
  }>('/api/dataset/reset', {
    method: 'POST',
  });
}
