
const API_BASE_URL = 'http://127.0.0.1:8000'

export interface ReportPayload {
  study_id: string
  image_name: string
  dimensions: string
  quality_status: 'PASS' | 'WARN'
  assistance_level: string
  workflow_mode: string
  feedback: Record<
    string,
    {
      decision: string
      note: string
    }
  >
  final_notes: string
}

export interface ReportResponse {
  status: string
  message: string
  filename: string
  file_path: string
  file_size: number
}

export async function generateBackendReport(
  payload: ReportPayload
): Promise<ReportResponse> {

  let response: Response

  try {

    response = await fetch(
      `${API_BASE_URL}/api/reports/generate`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      }
    )

  } catch {

    throw new Error(
      'Cannot connect to FastAPI. Make sure the backend is running on port 8000.'
    )

  }

  const data = await response.json()

  if (!response.ok) {

    const message =
      typeof data.detail === 'string'
        ? data.detail
        : JSON.stringify(data.detail ?? data)

    throw new Error(message)

  }

  if (
    data.status !== 'success' ||
    !data.file_path ||
    !data.file_size
  ) {

    throw new Error(
      'The backend did not confirm successful file creation.'
    )

  }

  return data as ReportResponse

}

export async function checkBackendHealth() {

  try {

    const response = await fetch(
      `${API_BASE_URL}/api/health`
    )

    if (!response.ok) return false

    const data = await response.json()

    return data.status === 'healthy'

  } catch {

    return false

  }

}
