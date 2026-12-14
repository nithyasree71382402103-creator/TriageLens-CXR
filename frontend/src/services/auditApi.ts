
const API_BASE_URL = 'http://127.0.0.1:8000'


export interface AuditRecord {

  id: string

  studyId: string

  timestamp: string

  action: string

  details: string

  previousHash: string

  hash: string

}


export interface AuditVerification {

  valid: boolean

  totalRecords: number

  verifiedRecords: number

  invalidRecordIndex: number | null

  message: string

}


export interface AuditSaveResponse {

  status: string

  studyId: string

  savedRecords: number

  totalRecords: number

  verification: AuditVerification

}


export interface AuditHistoryResponse {

  status: string

  studyId: string

  totalRecords: number

  verification: AuditVerification

  records: AuditRecord[]

}


async function apiRequest<T>(
  path: string,
  options?: RequestInit
): Promise<T> {

  let response: Response

  try {

    response = await fetch(
      `${API_BASE_URL}${path}`,
      options
    )

  } catch {

    throw new Error(
      'Cannot connect to FastAPI backend. ' +
      'Make sure port 8000 is running.'
    )

  }

  const data = await response.json()

  if (!response.ok) {

    const message =
      typeof data.detail === 'string'
        ? data.detail
        : JSON.stringify(
            data.detail ?? data
          )

    throw new Error(message)

  }

  return data as T

}


// Save audit records permanently

export async function saveAuditRecords(
  studyId: string,
  records: AuditRecord[]
): Promise<AuditSaveResponse> {

  if (!studyId) {

    throw new Error(
      'No active study available.'
    )

  }

  if (records.length === 0) {

    throw new Error(
      'No audit records available.'
    )

  }

  const result =
    await apiRequest<AuditSaveResponse>(
      '/api/audit/save',
      {
        method: 'POST',

        headers: {
          'Content-Type': 'application/json'
        },

        body: JSON.stringify({
          studyId,
          records
        })
      }
    )

  if (
    result.status !== 'success' ||
    !result.verification.valid ||
    result.studyId !== studyId ||
    result.totalRecords !== records.length
  ) {

    throw new Error(
      'Backend audit verification failed.'
    )

  }

  return result

}


// Retrieve saved audit history

export async function getAuditHistory(
  studyId: string
): Promise<AuditHistoryResponse> {

  return apiRequest<AuditHistoryResponse>(
    `/api/audit/history/${encodeURIComponent(studyId)}`
  )

}


// Verify stored audit integrity

export async function verifyBackendAudit(
  studyId: string
): Promise<AuditVerification> {

  return apiRequest<AuditVerification>(
    `/api/audit/verify/${encodeURIComponent(studyId)}`
  )

}
