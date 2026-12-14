import { authenticatedFetch } from './apiClient'
const API_BASE_URL = 'http://127.0.0.1:8000'

export interface DicomMetadata {
  modality: string
  rows: number
  columns: number
  view_position: string
  body_part: string
  bits_allocated: number
  bits_stored: number
  photometric_interpretation: string
  burned_in_annotation: string
}

export interface DicomPrivacy {
  patient_metadata_returned: boolean
  original_dicom_saved: boolean
  deidentification_verified: boolean
  pixel_privacy_verified: boolean
}

export interface QualityCheck {
  name: string
  status: 'PASS' | 'WARN' | 'FAIL'
  value: string | number | Record<string, number>
  message: string
}

export interface QualityAssessment {
  status: 'PASS' | 'WARN' | 'FAIL'
  quality_score: number
  message: string
  total_checks: number
  passed_checks: number
  warning_checks: number
  failed_checks: number
  checks: QualityCheck[]
  requires_manual_review: boolean
  processing_allowed: boolean
  clinical_quality_validated: boolean
  research_only: boolean
}

export interface DicomProcessResponse {
  status: 'success'
  processing_id: string
  metadata: DicomMetadata
  dimensions: string
  preview: string
  png_size: number
  privacy: DicomPrivacy
  warnings: string[]
  quality: QualityAssessment
  research_only: boolean
}

export async function checkDicomHealth(): Promise<boolean> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/dicom/health`
    )

    if (!response.ok) {
      return false
    }

    const data = await response.json()

    return data.status === 'healthy'
  } catch {
    return false
  }
}

export async function processDicom(
  file: File
): Promise<DicomProcessResponse> {

  const maximumSize = 50 * 1024 * 1024

  if (file.size === 0) {
    throw new Error('The selected DICOM file is empty.')
  }

  if (file.size > maximumSize) {
    throw new Error('DICOM file must not exceed 50 MB.')
  }

  const formData = new FormData()

  formData.append('file', file, 'study.dcm')

  let response: Response

  try {
    response = await authenticatedFetch('/api/dicom/process',
      {
        method: 'POST',
        body: formData
      }
    )
  } catch {
    throw new Error(
      'Cannot connect to DICOM backend. ' +
      'Make sure FastAPI is running on port 8000.'
    )
  }

  const data = await response.json()

  if (!response.ok) {
    throw new Error(
      typeof data.detail === 'string'
        ? data.detail
        : 'DICOM processing failed.'
    )
  }

  if (
    data.status !== 'success' ||
    typeof data.preview !== 'string' ||
    !data.preview.startsWith('data:image/png;base64,') ||
    !data.metadata ||
    !data.quality ||
    !data.privacy ||
    !['PASS', 'WARN', 'FAIL'].includes(data.quality.status) ||
    !Array.isArray(data.quality.checks)
  ) {
    throw new Error('Invalid DICOM backend response.')
  }

  return data as DicomProcessResponse
}
