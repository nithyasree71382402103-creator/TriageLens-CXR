
import {
  Settings,
  FileText,
  List,
  ScanLine,
  CheckCircle,
  Circle,
  ArrowLeft,
  ArrowRight,
  Brain,
  UserRound,
  ShieldCheck,
  Info
} from 'lucide-react'

import { useStudyStore } from '../store/useStudyStore'

import type {
  AssistanceLevel,
  WorkflowMode
} from '../store/useStudyStore'

type Props = {
  onBack: () => void
  onContinue: () => void
}

export default function Preference({
  onBack,
  onContinue
}: Props) {

  const assistanceLevel = useStudyStore(
    state => state.assistanceLevel
  )

  const workflowMode = useStudyStore(
    state => state.workflowMode
  )

  const qualityStatus = useStudyStore(
    state => state.qualityStatus
  )

  const uploadedImage = useStudyStore(
    state => state.uploadedImage
  )

  const setAssistanceLevel = useStudyStore(
    state => state.setAssistanceLevel
  )

  const setWorkflowMode = useStudyStore(
    state => state.setWorkflowMode
  )

  const addAuditRecord = useStudyStore(
    state => state.addAuditRecord
  )

  const levels = [
    {
      name: 'Concise' as AssistanceLevel,
      icon: FileText,
      description:
        'Essential information for quick review.',
      features: [
        'Five AI findings',
        'Prediction probabilities',
        'Confidence and uncertainty',
        'Brief summary'
      ]
    },
    {
      name: 'Standard' as AssistanceLevel,
      icon: List,
      description:
        'Balanced information for routine review.',
      features: [
        'Five AI findings',
        'Confidence and uncertainty',
        'Grad-CAM overlays',
        'Brief explanations'
      ]
    },
    {
      name: 'Detailed' as AssistanceLevel,
      icon: ScanLine,
      description:
        'Comprehensive information for detailed review.',
      features: [
        'All standard features',
        'Extended explanations',
        'Localization evidence',
        'Calibration information',
        'Supporting evidence'
      ]
    }
  ]

  const modes = [
    {
      name: 'Doctor-First' as WorkflowMode,
      icon: Brain,
      description:
        'AI assistance is available during doctor review.'
    },
    {
      name: 'Blind-First' as WorkflowMode,
      icon: UserRound,
      description:
        'Record an independent assessment before viewing AI results.'
    }
  ]

  const canContinue =
    uploadedImage !== null &&
    (
      qualityStatus === 'PASS' ||
      qualityStatus === 'WARN'
    )

  function handleContinue() {

    if (!canContinue) return

    addAuditRecord(
      'PREFERENCES_CONFIRMED',
      `${assistanceLevel} | ${workflowMode}`
    )

    onContinue()
  }

  if (!uploadedImage) {
    return (
      <div className="p-8">

        <div className="bg-white border border-slate-200 rounded-2xl p-8">

          <Info
            size={40}
            className="text-teal-600 mb-4"
          />

          <h2 className="text-2xl font-bold">
            No X-Ray Selected
          </h2>

          <p className="text-slate-500 mt-2 mb-6">
            Upload a sample image and complete the
            Quality Gate before selecting preferences.
          </p>

          <button
            type="button"
            onClick={onBack}
            className="bg-teal-600 text-white px-5 py-3 rounded-lg"
          >
            Back to Quality Gate
          </button>

        </div>

      </div>
    )
  }

  return (
    <div className="p-8">

      {/* Back Navigation */}

      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-2 text-slate-500 hover:text-teal-600 mb-6"
      >
        <ArrowLeft size={18} />
        Back to Quality Gate
      </button>

      {/* Page Heading */}

      <div className="flex items-center gap-3">

        <Settings
          size={32}
          className="text-teal-600"
        />

        <h1 className="text-3xl font-bold text-slate-900">
          Assistance Preferences
        </h1>

      </div>

      <p className="text-slate-500 mt-2 mb-6">
        Customize your AI-assisted review experience.
      </p>

      {/* Workflow Steps */}

      <div className="flex flex-wrap gap-3 mb-8">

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
              index === 2
                ? 'bg-teal-600 text-white'
                : index < 2
                  ? 'bg-green-100 text-green-700'
                  : 'bg-white border border-slate-200 text-slate-500'
            }`}
          >
            {index + 1}. {step}
          </div>

        ))}

      </div>

      {/* Information Banner */}

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-8 flex gap-3">

        <Info className="text-blue-600 shrink-0" />

        <div>

          <h3 className="font-semibold text-blue-800">
            Adaptive AI Assistance
          </h3>

          <p className="text-sm text-blue-700 mt-1">
            Assistance preferences control how
            information is presented, not the
            underlying AI predictions.
            Quality warnings and uncertainty
            remain visible in every mode.
          </p>

        </div>

      </div>

      {/* Quality Status */}

      <div className={`border rounded-xl p-5 mb-8 flex items-center gap-4 ${
        qualityStatus === 'PASS'
          ? 'bg-green-50 border-green-200'
          : qualityStatus === 'WARN'
            ? 'bg-amber-50 border-amber-200'
            : 'bg-red-50 border-red-200'
      }`}>

        <ShieldCheck
          size={32}
          className={
            qualityStatus === 'PASS'
              ? 'text-green-600'
              : qualityStatus === 'WARN'
                ? 'text-amber-600'
                : 'text-red-600'
          }
        />

        <div className="flex-1">

          <p className="font-semibold">
            Demo Quality Gate Status
          </p>

          <p className="text-sm text-slate-600 mt-1">

            {qualityStatus === 'PASS'
              ? 'Demonstration workflow can continue.'
              : qualityStatus === 'WARN'
                ? 'Simulated quality warning remains active.'
                : 'Complete the Quality Gate before continuing.'}

          </p>

        </div>

        <span className={`px-4 py-2 rounded-full text-sm font-bold ${
          qualityStatus === 'PASS'
            ? 'bg-green-100 text-green-700'
            : qualityStatus === 'WARN'
              ? 'bg-amber-100 text-amber-700'
              : 'bg-red-100 text-red-700'
        }`}>
          {qualityStatus}
        </span>

      </div>

      {/* Selected Image */}

      <div className="bg-white border border-slate-200 rounded-xl p-4 mb-8 flex items-center gap-4">

        <img
          src={uploadedImage.preview}
          alt="Selected sample X-ray"
          className="w-20 h-20 object-contain bg-slate-950 rounded-lg"
        />

        <div className="min-w-0">

          <p className="font-semibold break-all">
            {uploadedImage.name}
          </p>

          <p className="text-sm text-slate-500 mt-1">
            {uploadedImage.dimensions}
          </p>

          <p className="text-sm text-slate-500">
            {(uploadedImage.size / 1024 / 1024).toFixed(2)} MB
          </p>

        </div>

      </div>

      {/* Assistance Levels */}

      <h2 className="text-xl font-bold mb-2">
        Select Assistance Level
      </h2>

      <p className="text-slate-500 mb-5">
        Choose your preferred level of AI information.
      </p>

      <div className="grid lg:grid-cols-3 gap-5 mb-10">

        {levels.map(level => {

          const Icon = level.icon

          const selected =
            assistanceLevel === level.name

          return (

            <button
              type="button"
              key={level.name}
              aria-pressed={selected}
              onClick={() =>
                setAssistanceLevel(level.name)
              }
              className={`text-left rounded-2xl border-2 p-6 transition-all ${
                selected
                  ? 'border-teal-600 bg-teal-50 shadow-md'
                  : 'border-slate-200 bg-white hover:border-teal-300'
              }`}
            >

              <div className="flex justify-between items-center mb-5">

                <div className="bg-teal-100 text-teal-700 p-3 rounded-xl">

                  <Icon size={28} />

                </div>

                {selected ? (

                  <CheckCircle className="text-teal-600" />

                ) : (

                  <Circle className="text-slate-300" />

                )}

              </div>

              <h3 className="text-xl font-bold mb-2">
                {level.name}
              </h3>

              <p className="text-sm text-slate-500 mb-5">
                {level.description}
              </p>

              <div className="space-y-3">

                {level.features.map(feature => (

                  <div
                    key={feature}
                    className="flex items-center gap-2 text-sm"
                  >

                    <CheckCircle
                      size={16}
                      className="text-teal-600 shrink-0"
                    />

                    {feature}

                  </div>

                ))}

              </div>

            </button>

          )

        })}

      </div>

      {/* Workflow Mode */}

      <h2 className="text-xl font-bold mb-2">
        Select Review Workflow
      </h2>

      <p className="text-slate-500 mb-5">
        Choose when AI assistance should become visible.
      </p>

      <div className="grid lg:grid-cols-2 gap-5 mb-8">

        {modes.map(mode => {

          const Icon = mode.icon

          const selected =
            workflowMode === mode.name

          return (

            <button
              type="button"
              key={mode.name}
              aria-pressed={selected}
              onClick={() =>
                setWorkflowMode(mode.name)
              }
              className={`text-left p-6 rounded-2xl border-2 transition-all ${
                selected
                  ? 'border-teal-600 bg-teal-50'
                  : 'border-slate-200 bg-white hover:border-teal-300'
              }`}
            >

              <div className="flex items-center gap-3">

                <Icon
                  size={28}
                  className="text-teal-600"
                />

                <h3 className="font-bold text-lg flex-1">
                  {mode.name}
                </h3>

                {selected ? (

                  <CheckCircle className="text-teal-600" />

                ) : (

                  <Circle className="text-slate-300" />

                )}

              </div>

              <p className="text-sm text-slate-500 mt-4">
                {mode.description}
              </p>

            </button>

          )

        })}

      </div>

      {/* Configuration Summary */}

      <div className="bg-slate-900 text-white rounded-2xl p-6">

        <h2 className="text-xl font-bold mb-5">
          Selected Configuration
        </h2>

        <div className="grid md:grid-cols-3 gap-5">

          <div>

            <p className="text-slate-400 text-sm">
              Assistance Level
            </p>

            <p className="text-lg font-semibold mt-1">
              {assistanceLevel}
            </p>

          </div>

          <div>

            <p className="text-slate-400 text-sm">
              Review Workflow
            </p>

            <p className="text-lg font-semibold mt-1">
              {workflowMode}
            </p>

          </div>

          <div>

            <p className="text-slate-400 text-sm">
              Quality Status
            </p>

            <p className={`text-lg font-semibold mt-1 ${
              qualityStatus === 'PASS'
                ? 'text-green-400'
                : qualityStatus === 'WARN'
                  ? 'text-amber-400'
                  : 'text-red-400'
            }`}>
              {qualityStatus}
            </p>

          </div>

        </div>

      </div>

      {/* Navigation Buttons */}

      <div className="flex flex-wrap justify-between gap-4 mt-8">

        <button
          type="button"
          onClick={onBack}
          className="bg-white border border-slate-300 px-5 py-3 rounded-lg flex items-center gap-2 hover:bg-slate-50"
        >
          <ArrowLeft size={18} />
          Back
        </button>

        <button
          type="button"
          disabled={!canContinue}
          onClick={handleContinue}
          className="bg-teal-600 hover:bg-teal-700 text-white px-6 py-3 rounded-lg flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Continue to AI Analysis
          <ArrowRight size={18} />
        </button>

      </div>

      {/* Footer */}

      <p className="text-center text-xs text-slate-500 mt-8">
        TriageLens CXR — Research prototype.
        Not for clinical use.
      </p>

    </div>
  )
}
