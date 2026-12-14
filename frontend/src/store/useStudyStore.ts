import { create } from 'zustand'
import {
  createLedgerRecord,
  verifyAuditChain,
  GENESIS_HASH
} from '../utils/auditLedger'

import type {
  LedgerRecord,
  VerificationResult
} from '../utils/auditLedger'

import type {
  DicomMetadata,
  DicomPrivacy,
  QualityAssessment
} from '../services/dicomApi'

export type QualityStatus =
  'PENDING' | 'PASS' | 'WARN' | 'FAIL'

export type AssistanceLevel =
  'Concise' | 'Standard' | 'Detailed'

export type WorkflowMode =
  'Doctor-First' | 'Blind-First'

export type ReviewDecision =
  'Pending' | 'Accepted' | 'Edited' | 'Rejected'

export interface StudyImage {
  name: string
  preview: string
  size: number
  dimensions: string
  sourceType?: 'IMAGE' | 'DICOM'
  processingId?: string
  dicomMetadata?: DicomMetadata
  dicomPrivacy?: DicomPrivacy
  qualityAssessment?: QualityAssessment
  processingWarnings?: string[]
}

export interface Finding {
  id: string
  name: string
  probability: number
  confidence: number
  uncertainty: 'Low' | 'Moderate' | 'High'
  explanation: string
  gradCamUrl?: string
  decision: ReviewDecision
  doctorNote: string
}

export type AuditRecord = LedgerRecord

interface StudyState {
  studyId: string
  uploadedImage: StudyImage | null
  qualityStatus: QualityStatus
  assistanceLevel: AssistanceLevel
  workflowMode: WorkflowMode
  findings: Finding[]
  auditHistory: AuditRecord[]

  setUploadedImage: (image: StudyImage) => void
  setQualityStatus: (status: QualityStatus) => void
  setAssistanceLevel: (level: AssistanceLevel) => void
  setWorkflowMode: (mode: WorkflowMode) => void
  setFindings: (findings: Finding[]) => void
  updateDecision: (
    id: string,
    decision: ReviewDecision,
    note?: string
  ) => void
  addAuditRecord: (
    action: string,
    details: string
  ) => void
  verifyIntegrity: () => VerificationResult
  resetStudy: () => void
}

export const useStudyStore = create<StudyState>((set, get) => ({

  studyId: '',
  uploadedImage: null,
  qualityStatus: 'PENDING',
  assistanceLevel: 'Standard',
  workflowMode: 'Doctor-First',
  findings: [],
  auditHistory: [],

  setUploadedImage: image => {

    const assessment = image.qualityAssessment

    const initialQuality: QualityStatus =
      image.sourceType === 'DICOM' &&
      (
        !assessment ||
        assessment.status === 'FAIL' ||
        !assessment.processing_allowed
      )
        ? 'FAIL'
        : 'PENDING'

    set({
      studyId: crypto.randomUUID(),
      uploadedImage: image,
      qualityStatus: initialQuality,
      assistanceLevel: 'Standard',
      workflowMode: 'Doctor-First',
      findings: [],
      auditHistory: []
    })

    get().addAuditRecord(
      'IMAGE_UPLOADED',
      image.sourceType === 'DICOM'
        ? 'DICOM research image selected'
        : 'Sample image selected'
    )

    if (image.sourceType === 'DICOM') {

      get().addAuditRecord(
        'DICOM_PROCESSED',
        'DICOM preview and selected metadata received'
      )

      if (assessment) {
        get().addAuditRecord(
          'AUTOMATIC_QUALITY_ASSESSMENT',
          `Status: ${assessment.status} | Score: ${assessment.quality_score}`
        )
      }
    }
  },

  setQualityStatus: status => {

    const image = get().uploadedImage
    const assessment = image?.qualityAssessment

    if (image?.sourceType === 'DICOM') {

      if (
        !assessment ||
        !assessment.processing_allowed ||
        assessment.status === 'FAIL'
      ) {

        set({ qualityStatus: 'FAIL' })

        get().addAuditRecord(
          'QUALITY_OVERRIDE_BLOCKED',
          'Failed DICOM assessment cannot be overridden'
        )

        return
      }

      if (
        (status === 'PASS' || status === 'WARN') &&
        status !== assessment.status
      ) {

        get().addAuditRecord(
          'QUALITY_OVERRIDE_BLOCKED',
          'Requested status differs from backend assessment'
        )

        return
      }
    }

    set({ qualityStatus: status })

    get().addAuditRecord(
      'QUALITY_GATE',
      `Quality status: ${status}`
    )
  },

  setAssistanceLevel: level => {

    set({ assistanceLevel: level })

    get().addAuditRecord(
      'ASSISTANCE_UPDATED',
      `Assistance level: ${level}`
    )
  },

  setWorkflowMode: mode => {

    set({ workflowMode: mode })

    get().addAuditRecord(
      'WORKFLOW_UPDATED',
      `Workflow mode: ${mode}`
    )
  },

  setFindings: findings => {

    set({ findings })

    get().addAuditRecord(
      'ANALYSIS_LOADED',
      `${findings.length} findings loaded`
    )
  },

  updateDecision: (id, decision, note = '') => {

    const finding = get().findings.find(
      item => item.id === id
    )

    if (!finding) return

    set(state => ({
      findings: state.findings.map(item =>
        item.id === id
          ? {
              ...item,
              decision,
              doctorNote: note
            }
          : item
      )
    }))

    get().addAuditRecord(
      'DOCTOR_REVIEW',
      `${finding.name}: ${decision}`
    )
  },

  addAuditRecord: (action, details) => {

    set(state => {

      if (!state.studyId) return state

      const previousRecord =
        state.auditHistory[state.auditHistory.length - 1]

      const previousHash =
        previousRecord?.hash || GENESIS_HASH

      const record = createLedgerRecord(
        state.studyId,
        action,
        details,
        previousHash
      )

      return {
        auditHistory: [...state.auditHistory, record]
      }
    })
  },

  verifyIntegrity: () =>
    verifyAuditChain(get().auditHistory),

  resetStudy: () => set({
    studyId: '',
    uploadedImage: null,
    qualityStatus: 'PENDING',
    assistanceLevel: 'Standard',
    workflowMode: 'Doctor-First',
    findings: [],
    auditHistory: []
  })

}))
