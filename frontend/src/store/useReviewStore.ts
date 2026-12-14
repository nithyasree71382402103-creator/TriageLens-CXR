
import { create } from 'zustand'

export type ReviewDecision = {
  decision: string
  note: string
}

type ReviewState = {
  studyId: string
  feedback: Record<string, ReviewDecision>
  finalNotes: string
  completed: boolean

  saveReview: (
    studyId: string,
    feedback: Record<string, ReviewDecision>
  ) => void

  completeReview: (notes: string) => void

  resetReview: () => void
}

export const useReviewStore = create<ReviewState>(set => ({
  studyId: '',
  feedback: {},
  finalNotes: '',
  completed: false,

  saveReview: (studyId, feedback) =>
    set({
      studyId,
      feedback,
      finalNotes: '',
      completed: false
    }),

  completeReview: notes =>
    set({
      finalNotes: notes,
      completed: true
    }),

  resetReview: () =>
    set({
      studyId: '',
      feedback: {},
      finalNotes: '',
      completed: false
    })
}))
