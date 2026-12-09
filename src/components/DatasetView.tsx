import { ChangeEvent, FormEvent, useMemo, useState } from 'react';
import {
  Download,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  PerformanceCategory,
  PreprocessingSummary,
  StudentInput,
  StudentRecord,
} from '../types';
import { CategoryLabel } from './CategoryBadge';

interface DatasetViewProps {
  records: StudentRecord[];
  preprocessing: PreprocessingSummary;
  onAddStudent: (
    payload: StudentInput & { name: string; finalMarks: number }
  ) => Promise<void>;
  onDeleteStudent: (id: string) => Promise<void>;
  onUploadCsv: (csvText: string) => Promise<void>;
  onResetDataset: () => Promise<void>;
}

type SortKey =
  | 'id'
  | 'name'
  | 'attendance'
  | 'previousMarks'
  | 'studyHours'
  | 'assignmentsCompleted'
  | 'participation'
  | 'finalMarks';

const FILTER_OPTIONS: Array<'All' | PerformanceCategory> = [
  'All',
  'Excellent',
  'Good',
  'Average',
  'Needs Improvement',
];

export function DatasetView({
  records,
  preprocessing,
  onAddStudent,
  onDeleteStudent,
  onUploadCsv,
  onResetDataset,
}: DatasetViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | PerformanceCategory>('All');
  const [sortKey, setSortKey] = useState<SortKey>('id');
  const [sortAsc, setSortAsc] = useState<boolean>(true);

  const [showAddModal, setShowAddModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Add Student form state
  const [formName, setFormName] = useState('');
  const [formAtt, setFormAtt] = useState(85);
  const [formPrev, setFormPrev] = useState(78);
  const [formStudy, setFormStudy] = useState(3.4);
  const [formAssign, setFormAssign] = useState(88);
  const [formPart, setFormPart] = useState(80);
  const [formFinal, setFormFinal] = useState(82);

  // CSV Upload state
  const [csvDraft, setCsvDraft] = useState('');

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records
      .filter((r) => {
        if (categoryFilter !== 'All' && r.category !== categoryFilter) return false;
        if (!q) return true;
        return (
          r.id.toLowerCase().includes(q) ||
          r.name.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const av = a[sortKey];
        const bv = b[sortKey];
        if (typeof av === 'number' && typeof bv === 'number') {
          return sortAsc ? av - bv : bv - av;
        }
        return sortAsc
          ? String(av).localeCompare(String(bv))
          : String(bv).localeCompare(String(av));
      });
  }, [records, search, categoryFilter, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(key === 'id' || key === 'name');
    }
  };

  const handleCreateStudent = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onAddStudent({
        name: formName.trim(),
        attendance: formAtt,
        previousMarks: formPrev,
        studyHours: formStudy,
        assignmentsCompleted: formAssign,
        participation: formPart,
        finalMarks: formFinal,
      });
      setFormName('');
      setShowAddModal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add student.');
    } finally {
      setBusy(false);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCsvDraft(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const handleUploadSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onUploadCsv(csvDraft);
      setCsvDraft('');
      setShowUploadModal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'CSV import failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    setBusy(true);
    setError(null);
    try {
      await onResetDataset();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reset failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Student CSV Dataset & Preprocessing
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Manage historical student observations stored in the backend CSV dataset. Adding,
            removing, or uploading records automatically runs median imputation and retrains all four models.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setShowAddModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Student</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setError(null);
              setShowUploadModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Upload CSV</span>
          </button>

          <a
            href="/api/dataset/export"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </a>

          <button
            type="button"
            onClick={handleReset}
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-md">
          {error}
        </div>
      )}

      {/* Preprocessing Telemetry Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Total Valid Records</p>
          <p className="mt-1 text-2xl font-mono tabular-nums font-semibold text-slate-900">
            {preprocessing.totalRows}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Median-Imputed Cells</p>
          <p className="mt-1 text-2xl font-mono tabular-nums font-semibold text-slate-900">
            {preprocessing.imputedCells}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Training Split</p>
          <p className="mt-1 text-2xl font-mono tabular-nums font-semibold text-slate-900">
            {preprocessing.trainCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Testing Split</p>
          <p className="mt-1 text-2xl font-mono tabular-nums font-semibold text-slate-900">
            {preprocessing.testCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4 col-span-2 sm:col-span-1">
          <p className="text-xs text-slate-500">Dropped Invalid Rows</p>
          <p className="mt-1 text-2xl font-mono tabular-nums font-semibold text-slate-900">
            {preprocessing.droppedRows}
          </p>
        </div>
      </section>

      {/* Filter & Search Bar + High-Density Data Table */}
      <section className="bg-white border border-slate-200 rounded-lg">
        <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Category Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setCategoryFilter(opt)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  categoryFilter === opt
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt}
                {opt !== 'All' && (
                  <span className="ml-1.5 font-mono tabular-nums text-slate-400">
                    {preprocessing.categoryDistribution[opt]}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative w-full lg:w-72">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student ID or name..."
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <th className="py-2.5 px-4">
                  <button
                    type="button"
                    onClick={() => toggleSort('id')}
                    className="hover:text-slate-900 cursor-pointer whitespace-nowrap"
                  >
                    ID {sortKey === 'id' ? (sortAsc ? '↑' : '↓') : ''}
                  </button>
                </th>
                <th className="py-2.5 px-4">
                  <button
                    type="button"
                    onClick={() => toggleSort('name')}
                    className="hover:text-slate-900 cursor-pointer whitespace-nowrap"
                  >
                    Student Name {sortKey === 'name' ? (sortAsc ? '↑' : '↓') : ''}
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('attendance')}
                    className="hover:text-slate-900 cursor-pointer whitespace-nowrap"
                  >
                    Attend. % {sortKey === 'attendance' ? (sortAsc ? '↑' : '↓') : ''}
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('previousMarks')}
                    className="hover:text-slate-900 cursor-pointer whitespace-nowrap"
                  >
                    Prev. Marks {sortKey === 'previousMarks' ? (sortAsc ? '↑' : '↓') : ''}
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('studyHours')}
                    className="hover:text-slate-900 cursor-pointer whitespace-nowrap"
                  >
                    Study Hrs {sortKey === 'studyHours' ? (sortAsc ? '↑' : '↓') : ''}
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('assignmentsCompleted')}
                    className="hover:text-slate-900 cursor-pointer whitespace-nowrap"
                  >
                    Assign. % {sortKey === 'assignmentsCompleted' ? (sortAsc ? '↑' : '↓') : ''}
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('participation')}
                    className="hover:text-slate-900 cursor-pointer whitespace-nowrap"
                  >
                    Partic. % {sortKey === 'participation' ? (sortAsc ? '↑' : '↓') : ''}
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('finalMarks')}
                    className="hover:text-slate-900 cursor-pointer whitespace-nowrap"
                  >
                    Final Marks {sortKey === 'finalMarks' ? (sortAsc ? '↑' : '↓') : ''}
                  </button>
                </th>
                <th className="py-2.5 px-4">Category</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-slate-500">
                    No student records match your current filter.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                      {row.id}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                      <span>{row.name}</span>
                      {row.imputedFields.length > 0 && (
                        <span className="ml-2 text-[11px] font-mono text-amber-700">
                          (imputed)
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {row.attendance}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {row.previousMarks}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {row.studyHours.toFixed(1)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {row.assignmentsCompleted}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {row.participation}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {row.finalMarks}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <CategoryLabel category={row.category} />
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteStudent(row.id)}
                        aria-label={`Remove ${row.name}`}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add Student Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-student-title"
        >
          <div className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6 space-y-5 shadow-lg">
            <div className="flex items-center justify-between">
              <h2 id="add-student-title" className="text-lg font-semibold text-slate-900">
                Add Student Record to CSV
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Close modal"
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateStudent} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Student Full Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={64}
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Priya Kulkarni"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Attendance (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={formAtt}
                    onChange={(e) => setFormAtt(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Previous Marks (0–100)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={formPrev}
                    onChange={(e) => setFormPrev(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Daily Study Hours (0–12)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={12}
                    step={0.1}
                    required
                    value={formStudy}
                    onChange={(e) => setFormStudy(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Assignments (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={formAssign}
                    onChange={(e) => setFormAssign(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Participation (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={formPart}
                    onChange={(e) => setFormPart(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Actual Final Marks (0–100)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={formFinal}
                    onChange={(e) => setFormFinal(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md disabled:opacity-50 cursor-pointer"
                >
                  {busy ? 'Saving & Retraining...' : 'Save & Retrain Models'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Upload CSV Modal */}
      {showUploadModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="upload-csv-title"
        >
          <div className="bg-white border border-slate-200 rounded-lg max-w-xl w-full p-6 space-y-5 shadow-lg">
            <div className="flex items-center justify-between">
              <h2 id="upload-csv-title" className="text-lg font-semibold text-slate-900">
                Upload Custom Student CSV
              </h2>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                aria-label="Close modal"
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div className="text-xs text-slate-600 space-y-1">
                <p>
                  Required columns: <code className="font-mono">attendance</code>,{' '}
                  <code className="font-mono">previous_marks</code>,{' '}
                  <code className="font-mono">study_hours</code>,{' '}
                  <code className="font-mono">assignments_completed</code>,{' '}
                  <code className="font-mono">participation</code>,{' '}
                  <code className="font-mono">final_marks</code> (minimum 12 rows).
                </p>
              </div>

              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-slate-300 file:bg-slate-50 file:text-slate-700 hover:file:bg-slate-100"
              />

              <textarea
                rows={7}
                required
                value={csvDraft}
                onChange={(e) => setCsvDraft(e.target.value)}
                placeholder="Or paste CSV text directly here..."
                className="w-full p-3 text-xs font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md disabled:opacity-50 cursor-pointer"
                >
                  {busy ? 'Validating & Training...' : 'Import & Train'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
