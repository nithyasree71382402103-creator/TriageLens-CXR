
import { useState } from 'react'

import {
  ScanLine,
  ArrowLeft,
  ArrowRight,
  ZoomIn,
  ZoomOut,
  RotateCw,
  RefreshCw,
  CheckCircle,
  Pencil,
  XCircle,
  HelpCircle,
  AlertTriangle,
  Brain,
  ShieldCheck
} from 'lucide-react'

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer
} from 'recharts'

import { useStudyStore } from '../store/useStudyStore'
import { useReviewStore } from '../store/useReviewStore'

type Props = {
  onBack: () => void
  onContinue: () => void
}

type Feedback = {
  decision: string
  note: string
}

const mockFindings = [
  {
    name: 'Pneumothorax',
    probability: 87,
    confidence: 82,
    uncertainty: 'Low'
  },
  {
    name: 'Pleural Effusion',
    probability: 72,
    confidence: 68,
    uncertainty: 'Moderate'
  },
  {
    name: 'Consolidation',
    probability: 34,
    confidence: 51,
    uncertainty: 'High'
  },
  {
    name: 'Pulmonary Oedema',
    probability: 21,
    confidence: 65,
    uncertainty: 'Moderate'
  },
  {
    name: 'Cardiomegaly',
    probability: 15,
    confidence: 85,
    uncertainty: 'Low'
  }
]

export default function Analysis({
  onBack,
  onContinue
}: Props) {

  // ================= STUDY STORE =================

  const image = useStudyStore(
    state => state.uploadedImage
  )

  const studyId = useStudyStore(
    state => state.studyId
  )

  const assistanceLevel = useStudyStore(
    state => state.assistanceLevel
  )

  const workflowMode = useStudyStore(
    state => state.workflowMode
  )

  const qualityStatus = useStudyStore(
    state => state.qualityStatus
  )

  const addAuditRecord = useStudyStore(
    state => state.addAuditRecord
  )

  // ================= REVIEW STORE =================

  const saveReview = useReviewStore(
    state => state.saveReview
  )

  const reviewStudyId = useReviewStore(
    state => state.studyId
  )

  const savedFeedback = useReviewStore(
    state => state.feedback
  )

  // ================= VIEWER STATE =================

  const [zoom, setZoom] = useState(1)

  const [rotation, setRotation] = useState(0)

  const [contrast, setContrast] = useState(100)

  const [brightness, setBrightness] = useState(100)

  // ================= ASSESSMENT STATE =================

  const [assessment, setAssessment] = useState('')

  const [revealed, setRevealed] = useState(
    () =>
      reviewStudyId === studyId &&
      mockFindings.every(
        finding => Boolean(savedFeedback[finding.name])
      )
  )

  // ================= FEEDBACK STATE =================

  const [feedback, setFeedback] =
    useState<Record<string, Feedback>>(
      () =>
        reviewStudyId === studyId
          ? savedFeedback
          : {}
    )

  const [expanded, setExpanded] =
    useState<string | null>(null)

  const [editing, setEditing] =
    useState<string | null>(null)

  const [editNote, setEditNote] = useState('')

  const [error, setError] = useState('')

  const canReveal =
    workflowMode !== 'Blind-First' || revealed

  const reviewedCount = mockFindings.filter(
    finding => Boolean(feedback[finding.name])
  ).length

  const qualityApproved =
    qualityStatus === 'PASS' ||
    qualityStatus === 'WARN'

  // ================= RESET VIEWER =================

  function resetViewer() {

    setZoom(1)
    setRotation(0)
    setContrast(100)
    setBrightness(100)

  }

  // ================= SAVE FEEDBACK =================

  function saveFeedback(
    name: string,
    decision: string,
    note = ''
  ) {

    setFeedback(previous => ({
      ...previous,
      [name]: {
        decision,
        note
      }
    }))

    addAuditRecord(
      'DOCTOR_FEEDBACK',
      `${name}: ${decision} ${note}`
    )

    setEditing(null)
    setEditNote('')
    setError('')

  }

  // ================= REVEAL AI RESULTS =================

  function revealResults() {

    if (!assessment.trim()) return

    addAuditRecord(
      'INDEPENDENT_ASSESSMENT',
      assessment.trim()
    )

    setRevealed(true)

  }

  // ================= CONTINUE TO DOCTOR REVIEW =================

  function continueToReview() {

    if (!studyId || !image || !qualityApproved) {

      setError(
        'Study information is unavailable. Please complete the setup.'
      )

      return

    }

    if (!canReveal || reviewedCount !== 5) {

      setError(
        'Please review all five findings before continuing.'
      )

      return

    }

    if (editing !== null) {

      setError(
        'Please save or cancel the current edit.'
      )

      return

    }

    // Save feedback into the shared Zustand store

    saveReview(studyId, feedback)

    // Verify that feedback was saved successfully

    const storedReview = useReviewStore.getState()

    const validReview =
      storedReview.studyId === studyId &&
      mockFindings.every(
        finding =>
          Boolean(storedReview.feedback[finding.name])
      )

    if (!validReview) {

      setError(
        'Feedback could not be saved. Please try again.'
      )

      return

    }

    // Record the completed review

    addAuditRecord(
      'ANALYSIS_REVIEW_COMPLETED',
      JSON.stringify(feedback)
    )

    // Open Doctor Review page

    onContinue()

  }

  // ================= VALIDATION =================

  if (!image || !qualityApproved) {

    return (

      <div className="p-8">

        <div className="bg-white border rounded-2xl p-8">

          <AlertTriangle
            size={40}
            className="text-amber-500 mb-4"
          />

          <h2 className="text-2xl font-bold">
            Analysis Unavailable
          </h2>

          <p className="text-slate-500 mt-3 mb-6">
            Upload an image and complete the Quality
            Gate before continuing.
          </p>

          <button
            onClick={onBack}
            className="bg-teal-600 text-white px-5 py-3 rounded-lg"
          >
            Go Back
          </button>

        </div>

      </div>

    )

  }

  return (

    <div className="p-8">

      {/* ================= BACK NAVIGATION ================= */}

      <button
        onClick={onBack}
        className="flex items-center gap-2 text-slate-500 mb-6"
      >

        <ArrowLeft size={18} />

        Back to Assistance Preference

      </button>

      {/* ================= HEADING ================= */}

      <div className="flex items-center gap-3">

        <ScanLine
          size={34}
          className="text-teal-600"
        />

        <h1 className="text-3xl font-bold">
          AI Analysis Dashboard
        </h1>

      </div>

      <p className="text-slate-500 mt-2 mb-6">
        Review sample predictions and provide
        structured doctor feedback.
      </p>

      {/* ================= WORKFLOW STEPS ================= */}

      <div className="flex flex-wrap gap-3 mb-6">

        {[
          'Upload Image',
          'Quality Gate',
          'Assistance Preference',
          'AI Analysis',
          'Doctor Review'
        ].map((step, index) => (

          <div
            key={step}
            className={`px-4 py-3 rounded-lg text-sm ${
              index === 3
                ? 'bg-teal-600 text-white'
                : index < 3
                  ? 'bg-green-100 text-green-700'
                  : 'bg-white border text-slate-500'
            }`}
          >

            {index + 1}. {step}

          </div>

        ))}

      </div>

      {/* ================= DEMO WARNING ================= */}

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 mb-6 flex gap-3">

        <AlertTriangle
          className="text-amber-600 shrink-0"
        />

        <div>

          <h3 className="font-bold text-amber-800">
            Research Demonstration Mode
          </h3>

          <p className="text-sm text-amber-700 mt-1">
            All predictions, confidence values and
            uncertainty labels are fixed mock data.
            They are not calculated from the uploaded
            image and must not be used for diagnosis.
          </p>

        </div>

      </div>

      {/* ================= CONFIGURATION ================= */}

      <div className="grid md:grid-cols-3 gap-4 mb-6">

        <div className="bg-white border rounded-xl p-5">

          <ShieldCheck className="text-teal-600 mb-2" />

          <p className="text-sm text-slate-500">
            Demo Quality Status
          </p>

          <p className={`font-bold text-lg ${
            qualityStatus === 'PASS'
              ? 'text-green-600'
              : 'text-amber-600'
          }`}>

            {qualityStatus}

          </p>

        </div>

        <div className="bg-white border rounded-xl p-5">

          <Brain className="text-teal-600 mb-2" />

          <p className="text-sm text-slate-500">
            Assistance Level
          </p>

          <p className="font-bold text-lg">
            {assistanceLevel}
          </p>

        </div>

        <div className="bg-white border rounded-xl p-5">

          <CheckCircle className="text-teal-600 mb-2" />

          <p className="text-sm text-slate-500">
            Review Workflow
          </p>

          <p className="font-bold text-lg">
            {workflowMode}
          </p>

        </div>

      </div>

      {qualityStatus === 'WARN' && (

        <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 mb-6 text-amber-800">

          A simulated quality warning is active
          for this study.

        </div>

      )}

      {/* ================= MAIN WORKSPACE ================= */}

      <div className="grid xl:grid-cols-2 gap-6 items-start">

        {/* ================= IMAGE VIEWER ================= */}

        <section className="bg-white border border-slate-200 rounded-2xl p-6">

          <h2 className="text-xl font-bold mb-4">
            Chest X-Ray Viewer
          </h2>

          <div className="flex flex-wrap gap-2 mb-4">

            <button
              title="Zoom In"
              aria-label="Zoom In"
              onClick={() =>
                setZoom(value =>
                  Math.min(value + 0.2, 3)
                )
              }
              className="border rounded-lg p-3 hover:bg-teal-50"
            >

              <ZoomIn size={20} />

            </button>

            <button
              title="Zoom Out"
              aria-label="Zoom Out"
              onClick={() =>
                setZoom(value =>
                  Math.max(value - 0.2, 0.5)
                )
              }
              className="border rounded-lg p-3 hover:bg-teal-50"
            >

              <ZoomOut size={20} />

            </button>

            <button
              title="Rotate"
              aria-label="Rotate"
              onClick={() =>
                setRotation(value => value + 90)
              }
              className="border rounded-lg p-3 hover:bg-teal-50"
            >

              <RotateCw size={20} />

            </button>

            <button
              title="Reset Viewer"
              aria-label="Reset Viewer"
              onClick={resetViewer}
              className="border rounded-lg p-3 hover:bg-teal-50"
            >

              <RefreshCw size={20} />

            </button>

          </div>

          {/* Image Display */}

          <div className="bg-slate-950 rounded-xl h-[460px] overflow-hidden flex items-center justify-center">

            <img
              src={image.preview}
              alt="Uploaded sample chest X-ray"
              className="w-full h-full object-contain transition-transform"
              style={{
                transform:
                  `scale(${zoom}) rotate(${rotation}deg)`,

                filter:
                  `contrast(${contrast}%) brightness(${brightness}%)`
              }}
            />

          </div>

          {/* Viewer Controls */}

          <div className="mt-5 space-y-5">

            <div>

              <label className="flex justify-between text-sm font-medium mb-2">

                Contrast

                <span>{contrast}%</span>

              </label>

              <input
                type="range"
                min="50"
                max="200"
                value={contrast}
                onChange={event =>
                  setContrast(
                    Number(event.target.value)
                  )
                }
                className="w-full accent-teal-600"
              />

            </div>

            <div>

              <label className="flex justify-between text-sm font-medium mb-2">

                Brightness

                <span>{brightness}%</span>

              </label>

              <input
                type="range"
                min="50"
                max="200"
                value={brightness}
                onChange={event =>
                  setBrightness(
                    Number(event.target.value)
                  )
                }
                className="w-full accent-teal-600"
              />

            </div>

          </div>

          {/* Image Information */}

          <div className="bg-slate-50 rounded-xl p-4 mt-5">

            <p className="font-semibold break-all">
              {image.name}
            </p>

            <p className="text-sm text-slate-500 mt-1">
              Resolution: {image.dimensions}
            </p>

            <p className="text-sm text-slate-500">
              Zoom: {Math.round(zoom * 100)}%
            </p>

            <p className="text-sm text-slate-500">
              Study ID: {studyId.slice(0, 8)}
            </p>

          </div>

          <p className="text-xs text-slate-500 mt-4">
            Basic browser viewer. Cornerstone3D
            and actual Grad-CAM overlays will be
            integrated later.
          </p>

        </section>

        {/* ================= BLIND-FIRST ASSESSMENT ================= */}

        {!canReveal ? (

          <section className="bg-white border rounded-2xl p-6">

            <Brain
              size={40}
              className="text-teal-600 mb-4"
            />

            <h2 className="text-xl font-bold mb-3">
              Independent Doctor Assessment
            </h2>

            <p className="text-slate-500 text-sm mb-5">
              Blind-First mode is enabled.
              Record your independent assessment
              before viewing mock AI results.
            </p>

            <textarea
              value={assessment}
              onChange={event =>
                setAssessment(event.target.value)
              }
              placeholder="Enter your independent assessment of the sample image..."
              className="w-full border rounded-xl p-4 min-h-[180px] outline-none focus:border-teal-600"
            />

            <button
              disabled={!assessment.trim()}
              onClick={revealResults}
              className="mt-5 bg-teal-600 text-white px-5 py-3 rounded-lg disabled:opacity-40"
            >

              Save Assessment and Reveal AI Results

            </button>

          </section>

        ) : (

          /* ================= AI FINDINGS ================= */

          <section className="bg-white border border-slate-200 rounded-2xl p-6">

            <h2 className="text-xl font-bold mb-2">
              Five AI Findings
            </h2>

            <p className="text-sm text-slate-500 mb-5">
              Simulated predictions for interface testing.
            </p>

            <div className="space-y-5">

              {mockFindings.map(finding => (

                <div
                  key={finding.name}
                  className="border rounded-xl p-4"
                >

                  <div className="flex justify-between gap-3 mb-3">

                    <h3 className="font-bold">
                      {finding.name}
                    </h3>

                    <span className="text-teal-700 font-bold">
                      {finding.probability}%
                    </span>

                  </div>

                  {/* Probability Bar */}

                  <div className="h-2.5 bg-slate-200 rounded-full overflow-hidden">

                    <div
                      className="h-full bg-teal-600 rounded-full"
                      style={{
                        width: `${finding.probability}%`
                      }}
                    />

                  </div>

                  {/* Confidence and Uncertainty */}

                  <div className="flex flex-wrap justify-between gap-2 mt-3 text-sm">

                    <span className="text-slate-500">
                      Mock confidence: {finding.confidence}%
                    </span>

                    <span className={`font-semibold ${
                      finding.uncertainty === 'High'
                        ? 'text-red-600'
                        : finding.uncertainty === 'Moderate'
                          ? 'text-amber-600'
                          : 'text-green-600'
                    }`}>

                      {finding.uncertainty} uncertainty

                    </span>

                  </div>

                  {/* Standard Assistance */}

                  {assistanceLevel !== 'Concise' && (

                    <p className="text-sm text-slate-500 mt-3">

                      Example prediction output.
                      Clinical interpretation is unavailable
                      until model integration.

                    </p>

                  )}

                  {/* Detailed Assistance */}

                  {assistanceLevel === 'Detailed' && (

                    <div className="bg-slate-50 rounded-lg p-3 mt-3 text-xs space-y-2">

                      <p>
                        Calibration: Not connected
                      </p>

                      <p>
                        Conformal prediction: Not connected
                      </p>

                      <p>
                        Localization evidence: Not available
                      </p>

                      <p>
                        Grounded explanation: Pending
                      </p>

                    </div>

                  )}

                  {/* ================= FEEDBACK BUTTONS ================= */}

                  <div className="flex flex-wrap gap-2 mt-4">

                    <button
                      onClick={() =>
                        saveFeedback(
                          finding.name,
                          'Accepted'
                        )
                      }
                      className="flex items-center gap-1 bg-green-50 text-green-700 px-3 py-2 rounded-lg text-xs font-medium hover:bg-green-100"
                    >

                      <CheckCircle size={15} />

                      Accept

                    </button>

                    <button
                      onClick={() => {

                        setEditing(finding.name)

                        setEditNote(
                          feedback[finding.name]?.note ?? ''
                        )

                      }}
                      className="flex items-center gap-1 bg-blue-50 text-blue-700 px-3 py-2 rounded-lg text-xs font-medium hover:bg-blue-100"
                    >

                      <Pencil size={15} />

                      Edit

                    </button>

                    <button
                      onClick={() =>
                        saveFeedback(
                          finding.name,
                          'Rejected'
                        )
                      }
                      className="flex items-center gap-1 bg-red-50 text-red-700 px-3 py-2 rounded-lg text-xs font-medium hover:bg-red-100"
                    >

                      <XCircle size={15} />

                      Reject

                    </button>

                    <button
                      onClick={() => {

                        setExpanded(
                          expanded === finding.name
                            ? null
                            : finding.name
                        )

                        addAuditRecord(
                          'EXPLANATION_REQUESTED',
                          finding.name
                        )

                      }}
                      className="flex items-center gap-1 bg-teal-50 text-teal-700 px-3 py-2 rounded-lg text-xs font-medium hover:bg-teal-100"
                    >

                      <HelpCircle size={15} />

                      Why?

                    </button>

                  </div>

                  {/* Explanation */}

                  {expanded === finding.name && (

                    <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 mt-3">

                      <h4 className="font-semibold text-blue-800 text-sm">
                        Explanation
                      </h4>

                      <p className="text-sm text-blue-700 mt-2">

                        This is a fixed demonstration
                        prediction. No image-based evidence
                        or grounded medical explanation
                        is currently available.

                      </p>

                    </div>

                  )}

                  {/* Edit Feedback */}

                  {editing === finding.name && (

                    <div className="mt-4">

                      <textarea
                        value={editNote}
                        onChange={event =>
                          setEditNote(event.target.value)
                        }
                        placeholder="Enter your correction or review note..."
                        className="w-full border rounded-lg p-3 text-sm"
                      />

                      <div className="flex gap-2 mt-2">

                        <button
                          disabled={!editNote.trim()}
                          onClick={() =>
                            saveFeedback(
                              finding.name,
                              'Edited',
                              editNote.trim()
                            )
                          }
                          className="bg-teal-600 text-white px-4 py-2 rounded-lg text-sm disabled:opacity-40"
                        >

                          Save Edit

                        </button>

                        <button
                          onClick={() => {

                            setEditing(null)
                            setEditNote('')

                          }}
                          className="border px-4 py-2 rounded-lg text-sm"
                        >

                          Cancel

                        </button>

                      </div>

                    </div>

                  )}

                  {/* Saved Decision */}

                  {feedback[finding.name] && (

                    <div className={`rounded-lg p-3 mt-3 ${
                      feedback[finding.name].decision === 'Accepted'
                        ? 'bg-green-50 text-green-700'
                        : feedback[finding.name].decision === 'Rejected'
                          ? 'bg-red-50 text-red-700'
                          : 'bg-blue-50 text-blue-700'
                    }`}>

                      <p className="text-sm font-semibold">

                        Doctor decision: {
                          feedback[finding.name].decision
                        }

                      </p>

                      {feedback[finding.name].note && (

                        <p className="text-sm mt-1">

                          {feedback[finding.name].note}

                        </p>

                      )}

                    </div>

                  )}

                </div>

              ))}

            </div>

          </section>

        )}

      </div>

      {/* ================= PREDICTION CHART ================= */}

      {canReveal && assistanceLevel !== 'Concise' && (

        <section className="bg-white border rounded-2xl p-6 mt-6">

          <h2 className="text-xl font-bold mb-2">
            Mock Prediction Distribution
          </h2>

          <p className="text-sm text-slate-500 mb-5">
            Illustrative values, not actual model inference.
          </p>

          <ResponsiveContainer width="100%" height={320}>

            <BarChart
              data={mockFindings}
              layout="vertical"
              margin={{
                top: 10,
                right: 30,
                left: 20,
                bottom: 10
              }}
            >

              <CartesianGrid strokeDasharray="3 3" />

              <XAxis
                type="number"
                domain={[0, 100]}
                unit="%"
              />

              <YAxis
                type="category"
                dataKey="name"
                width={150}
                tick={{ fontSize: 12 }}
              />

              <Tooltip />

              <Bar
                dataKey="probability"
                name="Mock probability"
                fill="#0d9488"
                radius={[0, 5, 5, 0]}
              />

            </BarChart>

          </ResponsiveContainer>

        </section>

      )}

      {/* ================= REVIEW PROGRESS ================= */}

      {canReveal && (

        <div className="bg-slate-900 text-white rounded-2xl p-6 mt-6">

          <div className="flex justify-between items-center gap-4">

            <h2 className="text-xl font-bold">
              Doctor Review Progress
            </h2>

            <span className="text-teal-400 font-bold">

              {Math.round(reviewedCount / 5 * 100)}%

            </span>

          </div>

          <p className="text-slate-300 mt-2">

            {reviewedCount} of 5 findings reviewed

          </p>

          <div className="bg-slate-700 rounded-full h-3 mt-4 overflow-hidden">

            <div
              className="bg-teal-400 h-full rounded-full transition-all"
              style={{
                width: `${reviewedCount / 5 * 100}%`
              }}
            />

          </div>

          {reviewedCount === 5 && (

            <div className="flex items-center gap-2 mt-4 text-teal-300">

              <CheckCircle size={18} />

              All five findings have been reviewed.

            </div>

          )}

        </div>

      )}

      {/* ================= ERROR MESSAGE ================= */}

      {error && (

        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 mt-6 flex items-center gap-3">

          <AlertTriangle size={20} />

          {error}

        </div>

      )}

      {/* ================= NAVIGATION ================= */}

      <div className="flex flex-wrap justify-between gap-4 mt-8">

        <button
          onClick={onBack}
          className="bg-white border px-5 py-3 rounded-lg flex items-center gap-2"
        >

          <ArrowLeft size={18} />

          Back

        </button>

        <button
          disabled={
            !canReveal ||
            reviewedCount !== 5 ||
            editing !== null
          }
          onClick={continueToReview}
          className="bg-teal-600 hover:bg-teal-700 text-white px-6 py-3 rounded-lg flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
        >

          Continue to Doctor Review

          <ArrowRight size={18} />

        </button>

      </div>

      {/* ================= FOOTER ================= */}

      <p className="text-center text-xs text-slate-500 mt-8">

        TriageLens CXR — Research prototype.
        Not for clinical use.

      </p>

    </div>

  )

}

