import { useRef, useState, useEffect } from 'react'

import {
  ArrowLeft,
  ArrowRight,
  UploadCloud,
  FileImage,
  ShieldCheck,
  AlertTriangle,
  Loader2,
  X
} from 'lucide-react'

import { useStudyStore } from '../store/useStudyStore'
import type { StudyImage } from '../store/useStudyStore'
import { processDicom } from '../services/dicomApi'

type Props = {
  onBack: () => void
  onContinue: () => void
}

export default function Upload({
  onBack,
  onContinue
}: Props) {

  const setUploadedImage = useStudyStore(
    state => state.setUploadedImage
  )

  const resetStudy = useStudyStore(
    state => state.resetStudy
  )

  const [image, setImage] =
    useState<StudyImage | null>(null)

  const [loading, setLoading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')

  const inputRef = useRef<HTMLInputElement>(null)
  const requestRef = useRef(0)

  useEffect(() => {
    return () => {
      requestRef.current += 1
    }
  }, [])

  async function handleFile(file: File) {

    const requestId = ++requestRef.current

    setError('')
    setImage(null)
    setLoading(false)
    resetStudy()

    const extension =
      file.name.split('.').pop()?.toLowerCase()

    const isDicom =
      extension === 'dcm' ||
      extension === 'dicom'

    const isImage =
      extension === 'jpg' ||
      extension === 'jpeg' ||
      extension === 'png'

    if (!isDicom && !isImage) {
      setError('Only DICOM, JPG and PNG files are supported.')
      return
    }

    if (file.size === 0) {
      setError('The selected file is empty.')
      return
    }

    const maximumSize =
      (isDicom ? 50 : 20) * 1024 * 1024

    if (file.size > maximumSize) {
      setError(
        isDicom
          ? 'DICOM file must not exceed 50 MB.'
          : 'Image must not exceed 20 MB.'
      )
      return
    }

    setLoading(true)

    try {

      if (isDicom) {

        const result = await processDicom(file)

        if (requestId !== requestRef.current) return

        setImage({
          name: `DICOM_${result.processing_id.slice(0, 8)}.dcm`,
          preview: result.preview,
          size: file.size,
          dimensions: result.dimensions,
          sourceType: 'DICOM',
          processingId: result.processing_id,
          dicomMetadata: result.metadata,
          dicomPrivacy: result.privacy,
          qualityAssessment: result.quality,
          processingWarnings: result.warnings
        })

      } else {

        const preview = await new Promise<string>(
          (resolve, reject) => {

            const reader = new FileReader()

            reader.onload = () =>
              resolve(String(reader.result))

            reader.onerror = () =>
              reject(new Error('Unable to read image.'))

            reader.readAsDataURL(file)
          }
        )

        const dimensions = await new Promise<string>(
          (resolve, reject) => {

            const img = new Image()

            img.onload = () =>
              resolve(
                `${img.naturalWidth} x ${img.naturalHeight}`
              )

            img.onerror = () =>
              reject(new Error('Invalid image file.'))

            img.src = preview
          }
        )

        if (requestId !== requestRef.current) return

        setImage({
          name: `Sample_${crypto.randomUUID().slice(0, 8)}.${extension}`,
          preview,
          size: file.size,
          dimensions,
          sourceType: 'IMAGE'
        })
      }

    } catch (err) {

      if (requestId !== requestRef.current) return

      setError(
        err instanceof Error
          ? err.message
          : 'Image processing failed.'
      )

    } finally {

      if (requestId === requestRef.current) {
        setLoading(false)
      }
    }
  }

  function removeImage() {

    requestRef.current += 1

    setImage(null)
    setError('')
    setLoading(false)
    resetStudy()

    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  function handleContinue() {

    if (!image || loading) return

    setUploadedImage(image)
    onContinue()
  }

  const assessment = image?.qualityAssessment

  return (

    <div className="p-8">

      <button
        onClick={onBack}
        className="flex items-center gap-2 text-slate-500 mb-6"
      >
        <ArrowLeft size={18} />
        Back to Dashboard
      </button>

      <h1 className="text-3xl font-bold text-slate-900">
        Upload Chest X-Ray
      </h1>

      <p className="text-slate-500 mt-2 mb-6">
        Upload a research DICOM, JPG or PNG image.
      </p>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 mb-6 flex gap-3">

        <ShieldCheck className="text-blue-600 shrink-0" />

        <div>

          <h3 className="font-semibold text-blue-800">
            Research and Privacy Notice
          </h3>

          <p className="text-sm text-blue-700 mt-2">
            Use synthetic or appropriately de-identified
            research images only. Complete de-identification
            and clinical validation are not yet available.
          </p>

        </div>

      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".dcm,.dicom,.jpg,.jpeg,.png"
        className="hidden"
        onChange={event => {
          const file = event.target.files?.[0]
          if (file) void handleFile(file)
          event.target.value = ''
        }}
      />

      <div
        onDragOver={event => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={event => {
          event.preventDefault()
          setDragging(false)
          const file = event.dataTransfer.files[0]
          if (file) void handleFile(file)
        }}
        className={`border-2 border-dashed rounded-2xl p-12 text-center ${
          dragging
            ? 'border-teal-600 bg-teal-50'
            : 'border-slate-300 bg-white'
        }`}
      >

        <UploadCloud
          size={52}
          className="mx-auto text-teal-600 mb-4"
        />

        <h2 className="text-xl font-semibold">
          Drag and Drop Chest X-Ray
        </h2>

        <p className="text-slate-500 mt-2">
          DICOM, JPG and PNG supported
        </p>

        <button
          onClick={() => inputRef.current?.click()}
          disabled={loading}
          className="bg-teal-600 text-white px-6 py-3 rounded-lg mt-5 disabled:opacity-50"
        >
          Browse Files
        </button>

        <p className="text-xs text-slate-500 mt-4">
          DICOM: 50 MB maximum | JPG/PNG: 20 MB maximum
        </p>

      </div>

      {loading && (

        <div className="mt-6 bg-teal-50 border border-teal-200 rounded-xl p-5 flex items-center gap-3">

          <Loader2 className="animate-spin text-teal-600" />

          <span>
            Processing image and preparing preview...
          </span>

        </div>

      )}

      {error && (

        <div className="mt-6 bg-red-50 border border-red-200 rounded-xl p-5 flex gap-3 text-red-700">

          <AlertTriangle className="shrink-0" />

          {error}

        </div>

      )}

      {image && (

        <div className="mt-6 space-y-6">

          <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center gap-4">

            <FileImage className="text-teal-600 shrink-0" />

            <div className="flex-1 min-w-0">

              <h3 className="font-semibold break-all">
                {image.name}
              </h3>

              <p className="text-sm text-slate-500">
                {(image.size / 1024 / 1024).toFixed(2)} MB
              </p>

            </div>

            <button
              onClick={removeImage}
              aria-label="Remove image"
              className="text-red-600 p-2"
            >
              <X size={20} />
            </button>

          </div>

          <div className="grid xl:grid-cols-2 gap-6">

            <section className="bg-white border border-slate-200 rounded-2xl p-6">

              <h2 className="text-xl font-semibold mb-4">
                Image Preview
              </h2>

              <div className="bg-slate-950 rounded-xl overflow-hidden">

                <img
                  src={image.preview}
                  alt="Research image preview"
                  className="w-full h-[450px] object-contain"
                />

              </div>

              <p className="mt-4 text-sm">
                Format: {image.sourceType}
              </p>

              <p className="mt-2 text-sm">
                Resolution: {image.dimensions}
              </p>

            </section>

            <section className="bg-white border border-slate-200 rounded-2xl p-6">

              <h2 className="text-xl font-semibold mb-5">
                Image Information
              </h2>

              {image.dicomMetadata && (

                <div className="grid grid-cols-2 gap-3">

                  {Object.entries(image.dicomMetadata).map(
                    ([key, value]) => (

                      <div
                        key={key}
                        className="bg-slate-50 rounded-lg p-3"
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

              {assessment && (

                <div className="mt-6">

                  <h3 className="font-semibold">
                    Automatic Quality Assessment
                  </h3>

                  <p className="text-4xl font-bold text-teal-600 mt-4">
                    {assessment.quality_score}%
                  </p>

                  <p className="text-sm text-slate-500 mt-1">
                    Heuristic quality score
                  </p>

                  <div className={`mt-4 p-4 rounded-lg font-semibold ${
                    assessment.status === 'PASS'
                      ? 'bg-green-50 text-green-700'
                      : assessment.status === 'WARN'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-red-50 text-red-700'
                  }`}>

                    Status: {assessment.status}

                  </div>

                  <div className="grid grid-cols-3 gap-3 mt-4">

                    <div className="bg-green-50 p-3 rounded-lg">

                      <p className="text-xl font-bold text-green-700">
                        {assessment.passed_checks}
                      </p>

                      <p className="text-xs">Passed</p>

                    </div>

                    <div className="bg-amber-50 p-3 rounded-lg">

                      <p className="text-xl font-bold text-amber-700">
                        {assessment.warning_checks}
                      </p>

                      <p className="text-xs">Warnings</p>

                    </div>

                    <div className="bg-red-50 p-3 rounded-lg">

                      <p className="text-xl font-bold text-red-700">
                        {assessment.failed_checks}
                      </p>

                      <p className="text-xs">Failed</p>

                    </div>

                  </div>

                  <p className="text-sm text-slate-600 mt-4">
                    {assessment.message}
                  </p>

                  {!assessment.processing_allowed && (

                    <p className="text-red-700 text-sm mt-3 font-semibold">
                      AI analysis is blocked. Review the
                      failed checks in the Quality Gate.
                    </p>

                  )}

                </div>

              )}

              {image.sourceType === 'IMAGE' && (

                <div className="bg-blue-50 text-blue-700 rounded-lg p-4">

                  JPG and PNG images use the simulated
                  Quality Gate for demonstration.

                </div>

              )}

            </section>

          </div>

          {image.dicomPrivacy && (

            <div className="bg-white border border-slate-200 rounded-xl p-6">

              <h2 className="font-semibold mb-4">
                DICOM Privacy Information
              </h2>

              <div className="space-y-3 text-sm">

                <p>
                  Patient metadata returned:
                  {' '}
                  <strong>
                    {image.dicomPrivacy.patient_metadata_returned
                      ? 'Yes'
                      : 'No'}
                  </strong>
                </p>

                <p>
                  Complete de-identification:
                  {' '}
                  <strong>
                    {image.dicomPrivacy.deidentification_verified
                      ? 'Verified'
                      : 'Not verified'}
                  </strong>
                </p>

                <p>
                  Pixel privacy:
                  {' '}
                  <strong>
                    {image.dicomPrivacy.pixel_privacy_verified
                      ? 'Verified'
                      : 'Not verified'}
                  </strong>
                </p>

              </div>

              {image.processingWarnings?.map(
                (warning, index) => (

                  <p
                    key={index}
                    className="text-amber-700 text-sm mt-3"
                  >
                    {warning}
                  </p>

                )
              )}

            </div>

          )}

        </div>

      )}

      <div className="flex justify-between gap-4 mt-8">

        <button
          onClick={onBack}
          className="border bg-white px-5 py-3 rounded-lg flex items-center gap-2"
        >
          <ArrowLeft size={18} />
          Back
        </button>

        <button
          disabled={!image || loading}
          onClick={handleContinue}
          className="bg-teal-600 text-white px-6 py-3 rounded-lg flex items-center gap-2 disabled:opacity-40"
        >
          Continue to Quality Gate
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
