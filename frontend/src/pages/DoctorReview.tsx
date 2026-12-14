
import { useState, useEffect } from 'react'

import {
  ArrowLeft,
  FileText,
  CheckCircle,
  AlertTriangle,
  ShieldCheck,
  Save,
  Loader2,
  Server,
  FolderOpen,
  RefreshCw
} from 'lucide-react'

import { useStudyStore } from '../store/useStudyStore'
import { useReviewStore } from '../store/useReviewStore'

import {
  generateBackendReport,
  checkBackendHealth
} from '../services/reportApi'

import type {
  ReportResponse
} from '../services/reportApi'

type Props = {
  onBack: () => void
  onContinue: () => void
}

const findings = [
  'Pneumothorax',
  'Pleural Effusion',
  'Consolidation',
  'Pulmonary Oedema',
  'Cardiomegaly'
]

export default function DoctorReview({
  onBack,
  onContinue
}: Props) {

  const study = useStudyStore()
  const review = useReviewStore()

  const [notes, setNotes] = useState(
    review.finalNotes
  )

  const [confirmed, setConfirmed] = useState(
    review.completed
  )

  const [backendConnected, setBackendConnected] =
    useState(false)

  const [checkingBackend, setCheckingBackend] =
    useState(true)

  const [generating, setGenerating] =
    useState(false)

  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [report, setReport] =
    useState<ReportResponse | null>(null)

  const validReview =
    Boolean(study.studyId) &&
    study.uploadedImage !== null &&
    study.studyId === review.studyId &&
    (
      study.qualityStatus === 'PASS' ||
      study.qualityStatus === 'WARN'
    ) &&
    findings.every(name =>
      Boolean(review.feedback[name])
    )

  const accepted = findings.filter(name =>
    review.feedback[name]?.decision === 'Accepted'
  ).length

  const edited = findings.filter(name =>
    review.feedback[name]?.decision === 'Edited'
  ).length

  const rejected = findings.filter(name =>
    review.feedback[name]?.decision === 'Rejected'
  ).length

  useEffect(() => {

    let active = true

    checkBackendHealth().then(connected => {

      if (active) {

        setBackendConnected(connected)
        setCheckingBackend(false)

      }

    })

    return () => {
      active = false
    }

  }, [])

  async function refreshBackend() {

    setCheckingBackend(true)

    const connected = await checkBackendHealth()

    setBackendConnected(connected)
    setCheckingBackend(false)

  }

  function finalizeReview() {

    setError('')
    setMessage('')

    if (!validReview) {

      setError('Complete all five findings first.')
      return

    }

    if (!notes.trim()) {

      setError('Enter final review notes.')
      return

    }

    if (!confirmed) {

      setError('Tick the confirmation checkbox.')
      return

    }

    if (review.completed) return

    try {

      review.completeReview(notes.trim())

      study.addAuditRecord(
        'DOCTOR_REVIEW_FINALIZED',
        'Research demonstration review completed.'
      )

      setMessage('Doctor review finalized successfully.')

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : 'Review finalization failed.'
      )

    }

  }

  async function savePDFReport() {

    if (generating) return

    setError('')
    setMessage('')
    setReport(null)

    const currentStudy = useStudyStore.getState()
    const currentReview = useReviewStore.getState()

    if (
      !currentStudy.uploadedImage ||
      !currentStudy.studyId ||
      !currentReview.completed ||
      currentStudy.studyId !== currentReview.studyId
    ) {

      setError('Finalize the current review first.')
      return

    }

    if (
      currentStudy.qualityStatus !== 'PASS' &&
      currentStudy.qualityStatus !== 'WARN'
    ) {

      setError('Quality Gate approval is required.')
      return

    }

    if (!findings.every(name =>
      Boolean(currentReview.feedback[name])
    )) {

      setError('All five findings must be reviewed.')
      return

    }

    setGenerating(true)

    try {

      const connected = await checkBackendHealth()

      setBackendConnected(connected)

      if (!connected) {

        throw new Error(
          'FastAPI is not running. Start the backend on port 8000.'
        )

      }

      const result = await generateBackendReport({

        study_id: currentStudy.studyId,

        image_name:
          currentStudy.uploadedImage.name,

        dimensions:
          currentStudy.uploadedImage.dimensions,

        quality_status:
          currentStudy.qualityStatus,

        assistance_level:
          currentStudy.assistanceLevel,

        workflow_mode:
          currentStudy.workflowMode,

        feedback: currentReview.feedback,

        final_notes:
          currentReview.finalNotes

      })

      setReport(result)

      setMessage(
        'PDF report generated and saved successfully.'
      )

      try {

        if (
          useStudyStore.getState().studyId ===
          currentStudy.studyId
        ) {

          useStudyStore.getState().addAuditRecord(
            'REPORT_EXPORTED',
            `Backend PDF saved: ${result.filename}`
          )

        }

      } catch (auditError) {

        console.error(auditError)

        setError(
          'PDF saved, but the audit event could not be recorded.'
        )

      }

    } catch (err) {

      console.error(
        'Backend report error:',
        err
      )

      setError(
        err instanceof Error
          ? err.message
          : 'PDF generation failed.'
      )

    } finally {

      setGenerating(false)

    }

  }

  async function copyFilePath() {

    if (!report) return

    try {

      await navigator.clipboard.writeText(
        report.file_path
      )

      setMessage(
        'File path copied. Paste it into File Explorer.'
      )

    } catch {

      setError(
        'Unable to copy automatically. Select and copy the file path manually.'
      )

    }

  }

  if (!validReview) {

    return (

      <div className="p-8">

        <div className="bg-white border rounded-2xl p-8">

          <AlertTriangle
            size={40}
            className="text-amber-500 mb-4"
          />

          <h2 className="text-2xl font-bold">
            Review Unavailable
          </h2>

          <p className="text-slate-500 mt-3 mb-6">
            Complete the Quality Gate and review
            all five simulated AI findings.
          </p>

          <button
            onClick={onBack}
            className="bg-teal-600 text-white px-5 py-3 rounded-xl"
          >
            Go Back
          </button>

        </div>

      </div>

    )

  }

  return (

    <div className="p-8">

      <button
        onClick={onBack}
        disabled={generating}
        className="flex items-center gap-2 text-slate-500 mb-6 disabled:opacity-50"
      >
        <ArrowLeft size={18} />
        Back
      </button>

      <div className="flex items-center gap-3">

        <FileText
          size={36}
          className="text-teal-600"
        />

        <h1 className="text-3xl font-bold text-slate-900">
          Doctor Review
        </h1>

      </div>

      <p className="text-slate-500 mt-2 mb-6">
        Finalize the study and generate the PDF report.
      </p>

      {/* Backend Connection */}

      <section className="bg-white border rounded-2xl p-5 mb-6">

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div className="flex items-center gap-4">

            <Server
              size={32}
              className="text-teal-600"
            />

            <div>

              <h3 className="font-bold">
                FastAPI Backend
              </h3>

              <p className={`text-sm mt-1 ${
                backendConnected
                  ? 'text-green-600'
                  : 'text-red-600'
              }`}>

                {checkingBackend
                  ? 'Checking connection...'
                  : backendConnected
                    ? 'Backend Connected'
                    : 'Backend Disconnected'}

              </p>

              <p className="text-xs text-slate-500 mt-1">
                http://127.0.0.1:8000
              </p>

            </div>

          </div>

          <button
            onClick={refreshBackend}
            disabled={checkingBackend || generating}
            className="flex items-center gap-2 border rounded-xl px-4 py-2 disabled:opacity-50"
          >

            <RefreshCw
              size={18}
              className={
                checkingBackend
                  ? 'animate-spin'
                  : ''
              }
            />

            Refresh Connection

          </button>

        </div>

      </section>

      {/* Research Warning */}

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 mb-6">

        <h3 className="font-bold text-amber-800">
          Research Demonstration Mode
        </h3>

        <p className="text-amber-700 mt-2">
          All AI findings are simulated.
          This system is not for clinical diagnosis.
        </p>

      </div>

      {message && (

        <div
          role="status"
          className="bg-green-50 border border-green-200 text-green-700 p-4 rounded-xl mb-6"
        >
          {message}
        </div>

      )}

      {error && (

        <div
          role="alert"
          className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl mb-6 break-words"
        >
          {error}
        </div>

      )}

      {/* Review Statistics */}

      <div className="grid md:grid-cols-3 gap-5 mb-6">

        {[
          {
            label: 'Accepted Findings',
            count: accepted,
            color: 'text-green-600'
          },
          {
            label: 'Edited Findings',
            count: edited,
            color: 'text-blue-600'
          },
          {
            label: 'Rejected Findings',
            count: rejected,
            color: 'text-red-600'
          }
        ].map(item => (

          <div
            key={item.label}
            className="bg-white border rounded-2xl p-6"
          >

            <p className="text-slate-500">
              {item.label}
            </p>

            <h2 className={`text-4xl font-bold mt-3 ${item.color}`}>
              {item.count}
            </h2>

          </div>

        ))}

      </div>

      {/* Study Information */}

      <section className="bg-white border rounded-2xl p-6 mb-6">

        <h2 className="text-xl font-bold mb-5">
          Study Information
        </h2>

        <div className="grid md:grid-cols-2 gap-6">

          <img
            src={study.uploadedImage?.preview}
            alt="Sample chest X-ray"
            className="w-full h-72 object-contain bg-slate-950 rounded-xl"
          />

          <div className="space-y-4">

            {[
              ['Study ID', study.studyId],
              ['Image Name', study.uploadedImage?.name],
              ['Resolution', study.uploadedImage?.dimensions],
              ['Quality Status', study.qualityStatus],
              ['Assistance Level', study.assistanceLevel],
              ['Workflow Mode', study.workflowMode]
            ].map(([label, value]) => (

              <div key={label}>

                <p className="text-sm text-slate-500">
                  {label}
                </p>

                <p className="font-semibold break-all">
                  {value}
                </p>

              </div>

            ))}

          </div>

        </div>

      </section>

      {/* Doctor Feedback */}

      <section className="bg-white border rounded-2xl p-6 mb-6">

        <h2 className="text-xl font-bold mb-5">
          Doctor Feedback Summary
        </h2>

        <div className="space-y-4">

          {findings.map(name => {

            const feedback = review.feedback[name]

            return (

              <div
                key={name}
                className="border rounded-xl p-4"
              >

                <div className="flex justify-between gap-3">

                  <h3 className="font-semibold">
                    {name}
                  </h3>

                  <span className={`font-semibold ${
                    feedback?.decision === 'Accepted'
                      ? 'text-green-600'
                      : feedback?.decision === 'Edited'
                        ? 'text-blue-600'
                        : 'text-red-600'
                  }`}>

                    {feedback?.decision}

                  </span>

                </div>

                <p className="text-sm text-slate-500 mt-3 break-words">

                  {feedback?.note ||
                    'No additional notes'}

                </p>

              </div>

            )

          })}

        </div>

      </section>

      {/* Final Review */}

      <section className="bg-white border rounded-2xl p-6 mb-6">

        <h2 className="text-xl font-bold mb-4">
          Final Review Notes
        </h2>

        <textarea
          value={
            review.completed
              ? review.finalNotes
              : notes
          }
          onChange={event =>
            setNotes(event.target.value)
          }
          disabled={review.completed}
          maxLength={10000}
          placeholder="Enter final review notes..."
          className="w-full border rounded-xl p-4 min-h-[150px] disabled:bg-slate-50"
        />

        <label className="flex items-start gap-3 mt-5">

          <input
            type="checkbox"
            checked={review.completed || confirmed}
            disabled={review.completed}
            onChange={event =>
              setConfirmed(event.target.checked)
            }
            className="w-5 h-5 accent-teal-600"
          />

          <span>
            I confirm that all five simulated findings
            have been reviewed for research purposes.
          </span>

        </label>

        <button
          type="button"
          onClick={finalizeReview}
          disabled={review.completed}
          className="mt-5 flex items-center gap-2 bg-teal-600 text-white px-6 py-3 rounded-xl disabled:opacity-50"
        >

          <ShieldCheck size={20} />

          {review.completed
            ? 'Review Finalized'
            : 'Finalize Review'}

        </button>

      </section>

      {/* Report Generation */}

      <section className="bg-slate-900 text-white rounded-2xl p-6 mb-6">

        <h2 className="text-2xl font-bold mb-3">
          Generate Final Report
        </h2>

        <p className="text-slate-300 mb-6">
          Generate a PDF using FastAPI and save it
          directly to the local reports folder.
        </p>

        <div className="flex flex-wrap gap-4">

          <button
            type="button"
            onClick={savePDFReport}
            disabled={
              !review.completed ||
              generating ||
              checkingBackend
            }
            className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 px-6 py-3 rounded-xl disabled:opacity-40"
          >

            {generating
              ? <Loader2 size={20} className="animate-spin" />
              : <Save size={20} />}

            {generating
              ? 'Generating PDF...'
              : 'Generate & Save PDF Report'}

          </button>

          <button
            type="button"
            onClick={onContinue}
            disabled={!review.completed || generating}
            className="flex items-center gap-2 bg-white text-slate-900 px-6 py-3 rounded-xl disabled:opacity-40"
          >

            <CheckCircle size={20} />

            Finish Review

          </button>

        </div>

      </section>

      {/* Saved Report Information */}

      {report && (

        <section className="bg-green-50 border border-green-200 rounded-2xl p-6 mb-6">

          <div className="flex items-center gap-3">

            <CheckCircle
              size={32}
              className="text-green-600"
            />

            <h2 className="text-xl font-bold text-green-800">
              Report Saved Successfully
            </h2>

          </div>

          <div className="space-y-4 mt-5">

            <div>

              <p className="text-sm text-slate-500">
                Filename
              </p>

              <p className="font-semibold break-all">
                {report.filename}
              </p>

            </div>

            <div>

              <p className="text-sm text-slate-500">
                File Size
              </p>

              <p className="font-semibold">
                {(report.file_size / 1024).toFixed(2)} KB
              </p>

            </div>

            <div>

              <p className="text-sm text-slate-500">
                Saved File Location
              </p>

              <p className="bg-white border rounded-xl p-4 font-mono text-sm break-all mt-2">

                {report.file_path}

              </p>

            </div>

            <button
              type="button"
              onClick={copyFilePath}
              className="flex items-center gap-2 bg-green-700 text-white px-5 py-3 rounded-xl"
            >

              <FolderOpen size={20} />

              Copy File Location

            </button>

            <p className="text-sm text-green-800">

              Open Windows File Explorer and paste
              the copied path into the address bar.

            </p>

          </div>

        </section>

      )}

      <p className="text-center text-xs text-slate-500 mt-8">
        TriageLens CXR — Research prototype.
        Not for clinical use.
      </p>

    </div>

  )

}
