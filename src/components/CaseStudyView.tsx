import { ArrowRight } from 'lucide-react';

interface CaseStudyViewProps {
  onNavigateTab: (tab: 'predictor' | 'lab' | 'dataset') => void;
}

const METHODOLOGY_STEPS = [
  {
    step: 'Step 1: Data Collection',
    detail:
      'Collect sample student information including attendance percentage, previous marks, daily study hours, assignment completion, and class participation.',
  },
  {
    step: 'Step 2: Data Preprocessing',
    detail:
      'Clean the CSV dataset, handle missing or invalid numeric entries using median imputation, and split records into training and testing sets.',
  },
  {
    step: 'Step 3: Data Analysis',
    detail:
      'Analyze correlations and distributions across student academic activities and final examination marks.',
  },
  {
    step: 'Step 4: Model Training',
    detail:
      'Train Linear Regression, Decision Tree, Random Forest, and Logistic Regression models on the training split.',
  },
  {
    step: 'Step 5: Model Testing',
    detail:
      'Evaluate trained models on unseen test records using R², RMSE, MAE, Accuracy, Precision, Recall, F1 Score, and Confusion Matrices.',
  },
  {
    step: 'Step 6: Prediction',
    detail:
      'Enter student indicators to generate predicted marks, performance categories, and academic support risk.',
  },
  {
    step: 'Step 7: Result Visualization',
    detail:
      'Display model predictions, decision paths, feature importance, and scatter diagnostics in the interactive dashboard.',
  },
];

export function CaseStudyView({ onNavigateTab }: CaseStudyViewProps) {
  return (
    <div className="space-y-10 max-w-5xl">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6 space-y-3">
        <p className="text-xs font-medium text-slate-500">
          Case Study on Machine Learning · Educational Analytics
        </p>
        <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-slate-900">
          Student Performance Prediction Using Machine Learning
        </h1>
        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigateTab('predictor')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
          >
            <span>Try Live Predictor</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('lab')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
          >
            <span>Open Model Lab</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('dataset')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
          >
            <span>Inspect CSV Dataset</span>
          </button>
        </div>
      </div>

      {/* 1. Abstract & 2. Introduction */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">1. Abstract</h2>
          <p className="text-sm leading-relaxed text-slate-700">
            Machine Learning (ML) enables computers to learn from data and make predictions without
            being explicitly programmed for every task. This case study predicts student academic
            performance from attendance, previous examination marks, study hours, assignment
            completion, and participation so teachers can identify students who need additional
            academic support early.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">2. Introduction</h2>
          <p className="text-sm leading-relaxed text-slate-700">
            Machine learning identifies patterns from historical records to guide real-world
            decisions across Healthcare, Banking, Education, Agriculture, Transportation, and
            E-commerce. In education, predictive modeling transforms static gradebooks into timely,
            actionable academic insights.
          </p>
        </section>
      </div>

      {/* 3. Problem Statement & 4. Objectives */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-slate-200">
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">3. Problem Statement</h2>
          <p className="text-sm leading-relaxed text-slate-700">
            Educational institutions often struggle to identify academically vulnerable students
            before final examinations. Traditional manual record reviews are slow and fragmented
            across registers, creating the need for an intelligent system that analyzes student data
            and predicts academic performance consistently.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">4. Objectives</h2>
          <ol className="text-sm text-slate-700 space-y-1.5 list-decimal pl-5">
            <li>Understand the fundamentals of machine learning.</li>
            <li>Study how regression and classification algorithms work.</li>
            <li>Analyze student academic data and feature correlations.</li>
            <li>Predict student performance using four trained ML models.</li>
            <li>Identify students who may require additional academic support.</li>
            <li>Understand real-world applications of AI and ML in education.</li>
          </ol>
        </section>
      </div>

      {/* 5. Existing vs 6. Proposed System */}
      <section className="pt-6 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">5. Existing System</h2>
          <ul className="text-sm text-slate-700 space-y-2 list-disc pl-5">
            <li>Teachers manually monitor student performance.</li>
            <li>Student records are maintained separately.</li>
            <li>Performance analysis takes significant manual time.</li>
            <li>Identifying students needing early support is difficult.</li>
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">6. Proposed System</h2>
          <p className="text-sm text-slate-700">
            Evaluates attendance, previous marks, daily study hours, assignment completion, and
            class participation to predict marks and performance categories (Excellent, Good,
            Average, Needs Improvement) to support—never replace—teacher judgment.
          </p>
        </div>
      </section>

      {/* 7. Machine Learning Algorithms Used */}
      <section className="pt-6 border-t border-slate-200 space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          7. Machine Learning Algorithms Implemented
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-1.5">
            <h3 className="text-sm font-semibold text-slate-900">1. Linear Regression</h3>
            <p className="text-sm text-slate-600">
              Predicts continuous numerical examination marks via Ordinary Least Squares across the
              five student indicators.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-1.5">
            <h3 className="text-sm font-semibold text-slate-900">2. Decision Tree</h3>
            <p className="text-sm text-slate-600">
              Uses transparent Gini-impurity decision rules to classify students into Excellent,
              Good, Average, or Needs Improvement.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-1.5">
            <h3 className="text-sm font-semibold text-slate-900">3. Random Forest</h3>
            <p className="text-sm text-slate-600">
              Combines multiple bootstrapped decision trees with feature subsampling to boost
              classification accuracy and measure feature importance.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-1.5">
            <h3 className="text-sm font-semibold text-slate-900">4. Logistic Regression</h3>
            <p className="text-sm text-slate-600">
              Estimates the probability of meeting the academic target (&ge; 60 marks) versus
              needing early intervention.
            </p>
          </div>
        </div>
      </section>

      {/* 8. Technologies & 9. Working Methodology */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6 border-t border-slate-200">
        <section className="lg:col-span-5 space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">8. Reference Technology Stack</h2>
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 px-4 font-medium">Case Study Tech</th>
                  <th className="py-2 px-4 font-medium">Web App Implementation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-800">Python / Scikit-learn</td>
                  <td className="py-2.5 px-4 text-slate-600">Node.js TypeScript ML Engine</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-800">Pandas / NumPy</td>
                  <td className="py-2.5 px-4 text-slate-600">Server CSV Parser & Matrix Solver</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-800">Matplotlib</td>
                  <td className="py-2.5 px-4 text-slate-600">Interactive SVG Plots & Trees</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-800">Streamlit</td>
                  <td className="py-2.5 px-4 text-slate-600">React + Express Full-Stack UI</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-800">CSV Dataset</td>
                  <td className="py-2.5 px-4 text-slate-600">Persistent Student CSV Store</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-7 space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">9. Working Methodology</h2>
          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {METHODOLOGY_STEPS.map((item) => (
              <div key={item.step} className="px-4 py-3">
                <p className="text-sm font-semibold text-slate-900">{item.step}</p>
                <p className="text-xs text-slate-600 mt-0.5">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* 10. Advantages & 11. Limitations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-slate-200">
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">10. Advantages</h2>
          <ul className="text-sm text-slate-700 space-y-1.5 list-disc pl-5">
            <li>Saves time in academic performance analysis.</li>
            <li>Helps identify students who may need support early.</li>
            <li>Provides transparent, data-based predictions.</li>
            <li>Assists teachers in planning targeted learning activities.</li>
            <li>Demonstrates practical educational applications of ML.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">11. Limitations</h2>
          <ul className="text-sm text-slate-700 space-y-1.5 list-disc pl-5">
            <li>Prediction accuracy depends heavily on dataset quality.</li>
            <li>Student performance is shaped by external personal factors.</li>
            <li>Incomplete records can reduce model reliability.</li>
            <li>Predictions may carry statistical error or historical bias.</li>
            <li>Student academic data must be handled securely.</li>
          </ul>
        </section>
      </div>

      {/* 12. Real-World Applications, 13. Future Scope, 14. Conclusion, 15. References */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-slate-200">
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">
            12. Real-World Applications & 13. Future Scope
          </h2>
          <p className="text-sm text-slate-700">
            Beyond education, ML powers Healthcare diagnostics, Banking fraud detection, Agriculture
            yield prediction, Transportation routing, and E-commerce recommendations. Future
            extensions include live attendance integration, semester-wise longitudinal tracking,
            personalized study plans, and mobile support.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">
            14. Conclusion & 15. References
          </h2>
          <p className="text-sm text-slate-700">
            Analyzing student academic indicators with machine learning equips educators to make
            informed, timely decisions. References: IBM Introduction to Machine Learning,
            Scikit-learn Documentation, Python Official Documentation, Google Machine Learning
            Education, and educational data mining literature.
          </p>
        </section>
      </div>
    </div>
  );
}
