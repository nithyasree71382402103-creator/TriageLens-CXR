
const API_BASE_URL = 'http://127.0.0.1:8000'

export interface DoctorFeedback {
  decision: string
  note: string
}

export interface SavedReview {
  review_id: number
  study_id: string
  image_name: string
  quality_status: string
  assistance_level: string
  workflow_mode: string
  feedback: Record<string, DoctorFeedback>
  final_notes: string
  created_at: string
}

export interface ReviewHistoryResponse {
  status: string
  total_reviews: number
  reviews: SavedReview[]
}

export async function getReviewHistory():
  Promise<ReviewHistoryResponse> {

  let response: Response

  try {
    response = await fetch(
      `${API_BASE_URL}/api/reports/history`
    )
  } catch {
    throw new Error(
      'Cannot connect to FastAPI backend. ' +
      'Make sure port 8000 is running.'
    )
  }

  const data = await response.json()

  if (!response.ok) {
    throw new Error(
      typeof data.detail === 'string'
        ? data.detail
        : 'Failed to retrieve review history.'
    )
  }

  if (
    data.status !== 'success' ||
    !Array.isArray(data.reviews)
  ) {
    throw new Error(
      'Invalid review history response.'
    )
  }

  return data as ReviewHistoryResponse
}
