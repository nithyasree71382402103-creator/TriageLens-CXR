import { useState } from 'react'

import {
  ShieldCheck,
  CheckCircle,
  AlertTriangle,
  XCircle,
  ArrowLeft,
  ArrowRight,
  Info
} from 'lucide-react'

import { useStudyStore } from '../store/useStudyStore'

type Props = {
  onBack: () => void
  onContinue: () => void
}

type Status = 'PASS' | 'WARN' | 'FAIL'

const colors = {
  PASS: 'bg-green-50 text-green-700 border-green-200',
  WARN: 'bg-amber-50 text-amber-700 border-amber-200',
  FAIL: 'bg-red-50 text-red-700 border-red-200'
}

export default function QualityGate({
  onBack,
  onContinue
}: Props) {

  const image = useStudyStore(
    state => state.uploadedImage
  )

  const setQualityStatus = useStudyStore(
    state => state.setQualityStatus
  )

  const addAuditRecord = useStudyStore(
    state => state.addAuditRecord
  )

  const [demoStatus, setDemoStatus] =
    useState<Status>('PASS')

  const [acknowledged, setAcknowledged] =
    useState(false)

  const [error, setError] = useState('')

  const isDicom = image?.sourceType === 'DICOM'

  const assessment = image?.qualityAssessment

  const status: Status = isDicom
    ? (
        !assessment ||
        !assessment.processing_allowed
          ? 'FAIL'
          : assessment.status
      )
    : demoStatus

  const checks = isDicom
    ? assessment?.checks.map(check => ({
        name: check.name,
        result: check.status,
        description: check.message,
        value: typeof check.value === 'object'
          ? JSON.stringify(check.value)
          : String(check.value)
      })) || [
        {
          name: 'Backend Assessment',
          result: 'FAIL' as const,
          description: 'Assessment unavailable.',
          value: 'Unavailable'
        }
      ]
    : [
        {
          name: 'File Readability',
          result: 'PASS' as const,
          description: 'Browser preview available.',
          value: 'Loaded'
        },
        {
          name: 'Simulated Image Quality',
          result: demoStatus,
          description: 'Manually selected demo result.',
          value: 'Demo only'
        },
        {
          name: 'Privacy Verification',
          result: 'WARN' as const,
          description: 'Patient privacy not verified.',
          value: 'Not verified'
        }
      ]

  const canContinue =
    image !== null &&
    (!isDicom || assessment?.processing_allowed === true) &&
    (
      status === 'PASS' ||
      (status === 'WARN' && acknowledged)
    )

  function selectScenario(item: Status) {

    if (isDicom) return

    setDemoStatus(item)
    setAcknowledged(false)
    setError('')

    setQualityStatus(
      item === 'FAIL' ? 'FAIL' : 'PENDING'
    )
  }

  function handleContinue() {

    if (!canContinue) return

    setError('')

    if (status === 'WARN') {

      addAuditRecord(
        'WARNING_ACKNOWLEDGED',
        isDicom
          ? 'DICOM quality warnings acknowledged'
          : 'Demo quality warning acknowledged'
      )
    }

    setQualityStatus(status)

    if (
      useStudyStore.getState().qualityStatus !== status
    ) {

      setError('Quality approval was blocked.')
      return
    }

    onContinue()
  }

  if (!image) {

    return (
      <div className="p-8">

        <h2 className="text-xl font-bold">
          No Image Selected
        </h2>

        <button
          onClick={onBack}
          className="mt-5 bg-teal-600 text-white px-5 py-3 rounded-lg"
        >
          Back to Upload
        </button>

      </div>
    )
  }

  return (

    <div className="p-8">

      <button
        onClick={onBack}
        className="flex items-center gap-2 text-slate-500 mb-6"
      >
        <ArrowLeft size={18} />
        Back to Upload
      </button>

      <h1 className="text-3xl font-bold text-slate-900">
        Image Quality Gate
      </h1>

      <p className="text-slate-500 mt-2 mb-6">
        Review image quality before AI analysis.
      </p>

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
              index === 1
                ? 'bg-teal-600 text-white'
                : index === 0
                  ? 'bg-green-100 text-green-700'
                  : 'bg-white border text-slate-500'
            }`}
          >
            {index + 1}. {step}
          </div>

        ))}

      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 mb-6 flex gap-3">

        <Info className="text-blue-600 shrink-0" />

        <div>

          <h3 className="font-semibold text-blue-800">

            {isDicom
              ? 'Automatic DICOM Assessment'
              : 'Simulated Quality Assessment'}

          </h3>

          <p className="text-sm text-blue-700 mt-2">

            {isDicom
              ? 'Quality results are received from FastAPI. Manual status overrides are disabled.'
              : 'JPG and PNG images use simulated quality scenarios.'}

          </p>

          <p className="text-sm text-blue-700 mt-2">

            Research only. Clinical accuracy, complete
            de-identification and pixel privacy have
            not been validated.

          </p>

        </div>

      </div>

      {!isDicom && (

        <div className="bg-white border rounded-xl p-5 mb-6">

          <h2 className="font-semibold mb-4">
            Select Demo Test Scenario
          </h2>

          <div className="flex flex-wrap gap-3">

            {(['PASS', 'WARN', 'FAIL'] as const).map(item => (

              <button
                key={item}
                onClick={() => selectScenario(item)}
                aria-pressed={status === item}
                className={`px-6 py-2 rounded-lg border font-semibold ${
                  status === item
                    ? colors[item] + ' ring-2 ring-slate-400'
                    : 'bg-white text-slate-500'
                }`}
              >
                {item}
              </button>

            ))}

          </div>

        </div>

      )}

      <div className={`p-6 rounded-xl border mb-6 ${colors[status]}`}>

        <div className="flex items-center gap-4">

          {status === 'PASS' ? (

            <CheckCircle size={42} />

          ) : status === 'WARN' ? (

            <AlertTriangle size={42} />

          ) : (

            <XCircle size={42} />

          )}

          <div>

            <h2 className="text-2xl font-bold">

              {isDicom ? 'DICOM' : 'Demo'} Quality Status: {status}

            </h2>

            <p className="text-sm mt-2">

              {status === 'PASS'
                ? 'Research workflow can continue.'
                : status === 'WARN'
                  ? 'Warning acknowledgement required.'
                  : 'Analysis blocked. Upload another image.'}

            </p>

            {assessment && (

              <p className="text-sm mt-2">
                {assessment.message}
              </p>

            )}

          </div>

        </div>

      </div>

      {isDicom && assessment && (

        <div className="bg-white border rounded-2xl p-6 mb-6">

          <h2 className="text-xl font-semibold">
            Automatic Quality Score
          </h2>

          <p className="text-4xl font-bold text-teal-600 mt-4">
            {assessment.quality_score}%
          </p>

          <p className="text-sm text-slate-500 mt-2">
            Heuristic assessment score
          </p>

          <div className="h-3 bg-slate-100 rounded-full mt-4 overflow-hidden">

            <div
              className="h-full bg-teal-600 rounded-full"
              style={{
                width: `${Math.max(0, Math.min(100, assessment.quality_score))}%`
              }}
            />

          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">

            {[
              {
                label: 'Total Checks',
                value: assessment.total_checks,
                color: 'bg-slate-50 text-slate-700'
              },
              {
                label: 'Passed',
                value: assessment.passed_checks,
                color: 'bg-green-50 text-green-700'
              },
              {
                label: 'Warnings',
                value: assessment.warning_checks,
                color: 'bg-amber-50 text-amber-700'
              },
              {
                label: 'Failed',
                value: assessment.failed_checks,
                color: 'bg-red-50 text-red-700'
              }
            ].map(item => (

              <div
                key={item.label}
                className={`p-4 rounded-xl ${item.color}`}
              >

                <p className="text-2xl font-bold">
                  {item.value}
                </p>

                <p className="text-sm">
                  {item.label}
                </p>

              </div>

            ))}

          </div>

        </div>

      )}

      <div className="grid xl:grid-cols-2 gap-6">

        <section className="bg-white border rounded-2xl p-6">

          <h2 className="text-xl font-semibold mb-5">
            Chest X-Ray Preview
          </h2>

          <div className="bg-slate-950 rounded-xl overflow-hidden">

            <img
              src={image.preview}
              alt="Research image preview"
              className="w-full h-[450px] object-contain"
            />

          </div>

          <div className="bg-slate-50 rounded-xl p-4 mt-5">

            <p className="font-semibold break-all">
              {image.name}
            </p>

            <p className="text-sm text-slate-500 mt-2">
              Format: {image.sourceType || 'IMAGE'}
            </p>

            <p className="text-sm text-slate-500 mt-1">
              Resolution: {image.dimensions}
            </p>

            <p className="text-sm text-slate-500 mt-1">
              Size: {(image.size / 1024 / 1024).toFixed(2)} MB
            </p>

          </div>

          {image.dicomMetadata && (

            <div className="grid grid-cols-2 gap-3 mt-5">

              {Object.entries(image.dicomMetadata).map(
                ([key, value]) => (

                  <div
                    key={key}
                    className="bg-slate-50 p-3 rounded-lg"
                  >

                    <p className="text-xs text-slate-500 capitalize">
                      {key.replace(/_/g, ' ')}
                    </p>

                    <p className="font-semibold mt-1 break-words">
                      {String(value)}
                    </p>

                  </div>

                )
              )}

            </div>

          )}

        </section>

        <section className="bg-white border rounded-2xl p-6">

          <h2 className="text-xl font-semibold mb-5 flex items-center gap-2">

            <ShieldCheck className="text-teal-600" />

            Validation Results

          </h2>

          <div className="space-y-3">

            {checks.map((check, index) => (

              <div
                key={`${check.name}-${index}`}
                className="border rounded-xl p-4 flex items-start gap-3"
              >

                {check.result === 'PASS' ? (

                  <CheckCircle className="text-green-600 shrink-0" />

                ) : check.result === 'WARN' ? (

                  <AlertTriangle className="text-amber-600 shrink-0" />

                ) : (

                  <XCircle className="text-red-600 shrink-0" />

                )}

                <div className="flex-1 min-w-0">

                  <h3 className="font-semibold text-sm">
                    {check.name}
                  </h3>

                  <p className="text-xs text-slate-500 mt-1">
                    {check.description}
                  </p>

                  <p className="text-xs text-slate-600 mt-2 break-words">
                    Value: {check.value}
                  </p>

                </div>

                <span className={`px-3 py-1 rounded-full text-xs font-bold border ${colors[check.result]}`}>

                  {check.result}

                </span>

              </div>

            ))}

          </div>

        </section>

      </div>

      {isDicom && (

        <div className="mt-6 bg-white border rounded-xl p-6">

          <h2 className="font-semibold flex items-center gap-2 mb-4">

            <ShieldCheck className="text-teal-600" />

            DICOM Privacy Information

          </h2>

          <div className="space-y-3 text-sm">

            <p>
              Patient metadata returned:
              {' '}
              <strong>
                {image.dicomPrivacy
                  ? image.dicomPrivacy.patient_metadata_returned
                    ? 'Yes'
                    : 'No'
                  : 'Unknown'}
              </strong>
            </p>

            <p>
              Complete de-identification:
              {' '}
              <strong>
                {image.dicomPrivacy?.deidentification_verified
                  ? 'Verified'
                  : 'Not verified'}
              </strong>
            </p>

            <p>
              Pixel privacy:
              {' '}
              <strong>
                {image.dicomPrivacy?.pixel_privacy_verified
                  ? 'Verified'
                  : 'Not verified'}
              </strong>
            </p>

          </div>

          {image.processingWarnings?.map((warning, index) => (

            <p
              key={index}
              className="mt-3 text-sm text-amber-700"
            >
              {warning}
            </p>

          ))}

        </div>

      )}

      {status === 'WARN' && (

        <div className="mt-6 bg-amber-50 border border-amber-200 rounded-xl p-5">

          <h3 className="font-semibold text-amber-800 mb-3">
            Manual Warning Acknowledgement
          </h3>

          <label className="flex items-start gap-3 text-amber-800">

            <input
              type="checkbox"
              checked={acknowledged}
              onChange={event => {

                setAcknowledged(event.target.checked)
                setQualityStatus('PENDING')

              }}
              className="w-5 h-5 accent-amber-600 shrink-0"
            />

            <span>
              I have reviewed the quality warnings
              and understand this image is for
              research demonstration only.
            </span>

          </label>

        </div>

      )}

      {status === 'FAIL' && (

        <div className="mt-6 bg-red-50 border border-red-200 rounded-xl p-5 flex gap-3 text-red-700">

          <XCircle className="shrink-0" />

          <div>

            <h3 className="font-bold">
              Analysis Blocked
            </h3>

            <p className="text-sm mt-2">

              {isDicom
                ? 'Automatic DICOM failure cannot be overridden.'
                : 'The selected demo scenario blocks analysis.'}

            </p>

          </div>

        </div>

      )}

      {error && (

        <div className="mt-5 bg-red-50 border border-red-200 p-4 rounded-xl text-red-700">
          {error}
        </div>

      )}

      <div className="flex flex-wrap justify-between gap-4 mt-8">

        <button
          onClick={onBack}
          className="bg-white border px-5 py-3 rounded-lg flex items-center gap-2"
        >

          <ArrowLeft size={18} />

          Re-upload Image

        </button>

        <button
          disabled={!canContinue}
          onClick={handleContinue}
          className="bg-teal-600 text-white px-6 py-3 rounded-lg flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
        >

          Continue to Assistance Preference

          <ArrowRight size={18} />

        </button>

      </div>

      <p className="text-center text-xs text-slate-500 mt-8">
        TriageLens CXR - Research prototype.
        Not for clinical use.
      </p>

    </div>

  )
}
