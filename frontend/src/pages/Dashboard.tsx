
import { useState, useEffect } from 'react'

import {
  Activity,
  LayoutDashboard,
  UploadCloud,
  ShieldCheck,
  Settings,
  ScanLine,
  FileText,
  History,
  LogOut,
  Bell,
  ArrowRight,
  CheckCircle,
  AlertTriangle,
  Database,
  RefreshCw,
  Search,
  Loader2,
  ChevronDown,
  ChevronUp
} from 'lucide-react'

import UserProfile from '../components/UserProfile'
import type { AuthUser } from '../services/authApi'
import Upload from './Upload'
import QualityGate from './QualityGate'
import Preference from './Preference'
import Analysis from './Analysis'
import DoctorReview from './DoctorReview'
import AuditHistory from './AuditHistory'

import { useStudyStore } from '../store/useStudyStore'
import { useReviewStore } from '../store/useReviewStore'

import { getReviewHistory } from '../services/reviewApi'
import type { SavedReview } from '../services/reviewApi'


type DashboardProps = {
  user: AuthUser
  onLogout: () => void
}


export default function Dashboard({
  user, onLogout
}: DashboardProps) {

  const [activePage, setActivePage] =
    useState('Dashboard')

  const [confirmedStudyId, setConfirmedStudyId] =
    useState<string | null>(null)

  const [savedReviews, setSavedReviews] =
    useState<SavedReview[]>([])

  const [loadingHistory, setLoadingHistory] =
    useState(true)

  const [historyError, setHistoryError] =
    useState('')

  const [historyLoaded, setHistoryLoaded] =
    useState(false)

  const [refreshKey, setRefreshKey] =
    useState(0)

  const [search, setSearch] =
    useState('')

  const [qualityFilter, setQualityFilter] =
    useState('All')

  const [expandedReview, setExpandedReview] =
    useState<number | null>(null)


  const uploadedImage = useStudyStore(
    state => state.uploadedImage
  )

  const qualityStatus = useStudyStore(
    state => state.qualityStatus
  )

  const studyId = useStudyStore(
    state => state.studyId
  )

  const resetStudy = useStudyStore(
    state => state.resetStudy
  )

  const reviewStudyId = useReviewStore(
    state => state.studyId
  )

  const feedback = useReviewStore(
    state => state.feedback
  )

  const completed = useReviewStore(
    state => state.completed
  )

  const resetReview = useReviewStore(
    state => state.resetReview
  )


  const qualityApproved =
    qualityStatus === 'PASS' ||
    qualityStatus === 'WARN'

  const analysisReady =
    !!uploadedImage &&
    qualityApproved &&
    confirmedStudyId === studyId

  const requiredFindings = [
    'Pneumothorax',
    'Pleural Effusion',
    'Consolidation',
    'Pulmonary Oedema',
    'Cardiomegaly'
  ]

  const reviewReady =
    analysisReady &&
    reviewStudyId === studyId &&
    requiredFindings.every(
      name => Boolean(feedback[name])
    )

  const reviewCompleted =
    reviewReady && completed


  // Retrieve permanent review history

  useEffect(() => {

    if (activePage !== 'Dashboard') return

    let active = true

    async function loadHistory() {

      setLoadingHistory(true)
      setHistoryError('')

      try {

        const result = await getReviewHistory()

        if (!active) return

        setSavedReviews(result.reviews)
        setHistoryLoaded(true)

      } catch (err) {

        if (!active) return

        setHistoryError(
          err instanceof Error
            ? err.message
            : 'Unable to retrieve saved reviews.'
        )

      } finally {

        if (active) {
          setLoadingHistory(false)
        }

      }

    }

    void loadHistory()

    return () => {
      active = false
    }

  }, [activePage, refreshKey])


  // Database statistics

  const savedStudyCount =
    new Set(
      savedReviews.map(review => review.study_id)
    ).size

  const qualityPassedCount =
    savedReviews.filter(
      review => review.quality_status === 'PASS'
    ).length

  const qualityWarningCount =
    savedReviews.filter(
      review =>
        review.quality_status === 'WARN' ||
        review.quality_status === 'FAIL'
    ).length

  const currentStudySaved =
    savedReviews.some(
      review => review.study_id === studyId
    )


  // Search and filter

  const filteredReviews = savedReviews.filter(review => {

    const query = search.trim().toLowerCase()

    const matchesSearch = [
      review.image_name,
      review.study_id,
      String(review.review_id),
      review.final_notes,
      review.assistance_level,
      review.workflow_mode
    ].some(value =>
      value.toLowerCase().includes(query)
    )

    const matchesQuality =
      qualityFilter === 'All' ||
      review.quality_status === qualityFilter

    return matchesSearch && matchesQuality

  })


  // Sidebar menu

  const menuItems = [
    {
      name: 'Dashboard',
      icon: LayoutDashboard
    },
    {
      name: 'Upload X-Ray',
      icon: UploadCloud
    },
    {
      name: 'Quality Gate',
      icon: ShieldCheck
    },
    {
      name: 'Assistance Preference',
      icon: Settings
    },
    {
      name: 'AI Analysis',
      icon: ScanLine
    },
    {
      name: 'Doctor Review',
      icon: FileText
    },
    {
      name: 'Audit History',
      icon: History
    }
  ]


  const stats = [
    {
      name: 'Saved Studies',
      value: savedStudyCount,
      icon: Database,
      color: 'text-blue-600 bg-blue-50'
    },
    {
      name: 'Completed Reviews',
      value: savedReviews.length,
      icon: CheckCircle,
      color: 'text-green-600 bg-green-50'
    },
    {
      name: 'Quality Passed',
      value: qualityPassedCount,
      icon: ShieldCheck,
      color: 'text-teal-600 bg-teal-50'
    },
    {
      name: 'Quality Warnings',
      value: qualityWarningCount,
      icon: AlertTriangle,
      color: 'text-amber-600 bg-amber-50'
    }
  ]


  function navigateTo(page: string) {

    if (
      page === 'Upload X-Ray' ||
      page === 'Quality Gate' ||
      page === 'Assistance Preference'
    ) {

      setConfirmedStudyId(null)
      resetReview()

    }

    setActivePage(page)

    window.scrollTo({
      top: 0,
      behavior: 'auto'
    })

  }


  function handleLogout() {

    setConfirmedStudyId(null)

    resetReview()
    resetStudy()

    onLogout()

  }


  function qualityColor(status: string) {

    if (status === 'PASS') {
      return 'bg-green-100 text-green-700'
    }

    if (status === 'WARN') {
      return 'bg-amber-100 text-amber-700'
    }

    if (status === 'FAIL') {
      return 'bg-red-100 text-red-700'
    }

    return 'bg-slate-200 text-slate-600'

  }


  function decisionColor(decision: string) {

    if (decision === 'Accepted') {
      return 'bg-green-100 text-green-700'
    }

    if (decision === 'Edited') {
      return 'bg-blue-100 text-blue-700'
    }

    if (decision === 'Rejected') {
      return 'bg-red-100 text-red-700'
    }

    return 'bg-slate-100 text-slate-600'

  }


  return (

    <div className="flex min-h-screen bg-slate-100">

      {/* SIDEBAR */}

      <aside className="w-64 shrink-0 bg-slate-950 text-white h-screen sticky top-0 flex flex-col">

        <div className="p-6 border-b border-slate-800">

          <div className="flex items-center gap-3">

            <Activity
              size={32}
              className="text-teal-400"
            />

            <h1 className="text-xl font-bold">

              TriageLens{' '}

              <span className="text-teal-400">
                CXR
              </span>

            </h1>

          </div>

          <p className="text-xs text-slate-400 mt-3">

            Clinical Assistance Workspace

          </p>

        </div>


        <div className="px-4 py-6 flex-1 overflow-y-auto">

          <p className="text-xs text-slate-500 mb-4">
            WORKSPACE
          </p>

          <nav className="space-y-2">

            {menuItems.map((item, index) => {

              const Icon = item.icon

              const disabled =
                (index === 2 && !uploadedImage) ||
                (
                  index === 3 &&
                  (!uploadedImage || !qualityApproved)
                ) ||
                (
                  index === 4 &&
                  (!analysisReady || reviewCompleted)
                ) ||
                (index === 5 && !reviewReady)

              return (

                <button
                  type="button"
                  key={item.name}
                  disabled={disabled}
                  onClick={() => navigateTo(item.name)}
                  className={`w-full flex items-center gap-3 px-4 py-4 rounded-xl text-sm transition-all ${
                    activePage === item.name
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-400 hover:bg-slate-800'
                  } disabled:opacity-40 disabled:cursor-not-allowed`}
                >

                  <Icon size={20} />

                  {item.name}

                  {item.name === 'Doctor Review' &&
                    reviewCompleted && (

                      <CheckCircle
                        size={16}
                        className="ml-auto text-green-400"
                      />

                    )}

                </button>

              )

            })}

          </nav>

        </div>


        <div className="p-4 border-t border-slate-800">

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-4 py-4 text-slate-300 hover:bg-slate-800 rounded-xl"
          >

            <LogOut size={20} />

            Logout

          </button>

        </div>

      </aside>


      {/* MAIN WORKSPACE */}

      <main className="flex-1 min-w-0">

        <header className="bg-white border-b border-slate-200 px-8 py-5 flex items-center justify-between gap-4">

          <div>

            <h2 className="text-2xl font-bold text-slate-900">
              {activePage}
            </h2>

            <p className="text-sm text-slate-500">
              Chest X-Ray Assistance Workflow
            </p>

          </div>

          <div className="flex items-center gap-5">

            <Bell
              size={24}
              className="text-slate-500"
            />

            <UserProfile user={user} onLogout={onLogout} />

          </div>

        </header>


        {/* PAGE NAVIGATION */}

        {activePage === 'Upload X-Ray' ? (

          <Upload
            onBack={() => navigateTo('Dashboard')}
            onContinue={() => navigateTo('Quality Gate')}
          />

        ) : activePage === 'Quality Gate' ? (

          <QualityGate
            onBack={() => navigateTo('Upload X-Ray')}
            onContinue={() =>
              navigateTo('Assistance Preference')
            }
          />

        ) : activePage === 'Assistance Preference' ? (

          <Preference
            onBack={() => navigateTo('Quality Gate')}
            onContinue={() => {

              if (!uploadedImage || !qualityApproved) {
                return
              }

              setConfirmedStudyId(studyId)

              navigateTo('AI Analysis')

            }}
          />

        ) : activePage === 'AI Analysis' ? (

          analysisReady ? (

            <Analysis
              key={studyId}
              onBack={() =>
                navigateTo('Assistance Preference')
              }
              onContinue={() =>
                navigateTo('Doctor Review')
              }
            />

          ) : (

            <div className="p-8">

              <div className="bg-white border rounded-2xl p-8">

                <AlertTriangle
                  size={40}
                  className="text-amber-500 mb-4"
                />

                <h2 className="text-2xl font-bold">
                  Analysis Unavailable
                </h2>

                <p className="text-slate-500 mt-3 mb-6">

                  Complete image upload, Quality Gate
                  and assistance preferences first.

                </p>

                <button
                  onClick={() =>
                    navigateTo(
                      !uploadedImage
                        ? 'Upload X-Ray'
                        : !qualityApproved
                          ? 'Quality Gate'
                          : 'Assistance Preference'
                    )
                  }
                  className="bg-teal-600 text-white px-5 py-3 rounded-lg"
                >

                  Continue Setup

                </button>

              </div>

            </div>

          )

        ) : activePage === 'Audit History' ? (

          <AuditHistory
            onBack={() => navigateTo('Dashboard')}
          />

        ) : activePage === 'Doctor Review' ? (

          reviewReady ? (

            <DoctorReview
              key={studyId}
              onBack={() =>
                navigateTo(
                  reviewCompleted
                    ? 'Dashboard'
                    : 'AI Analysis'
                )
              }
              onContinue={() =>
                navigateTo('Dashboard')
              }
            />

          ) : (

            <div className="p-8">

              <div className="bg-white border rounded-2xl p-8">

                <AlertTriangle
                  size={40}
                  className="text-amber-500 mb-4"
                />

                <h2 className="text-xl font-bold">
                  Doctor Review Unavailable
                </h2>

                <p className="text-slate-500 mt-3 mb-6">

                  Complete all five AI finding reviews
                  before opening Doctor Review.

                </p>

                <button
                  onClick={() =>
                    navigateTo(
                      analysisReady
                        ? 'AI Analysis'
                        : 'Dashboard'
                    )
                  }
                  className="bg-teal-600 text-white px-5 py-3 rounded-lg"
                >

                  Return to Workspace

                </button>

              </div>

            </div>

          )

        ) : (

          <div className="p-8">


            {/* WELCOME BANNER */}

            <section className="bg-gradient-to-r from-slate-950 to-teal-800 rounded-2xl p-8 text-white mb-8">

              <p className="text-teal-300 text-sm mb-3">

                TRIAGELENS CXR

              </p>

              <h1 className="text-3xl font-bold mb-3">

                Welcome, {user.name}

              </h1>

              <p className="text-slate-300 max-w-xl mb-6">

                Review chest X-ray studies with adaptive
                AI assistance, quality validation,
                uncertainty awareness and structured
                doctor feedback.

              </p>

              <button
                onClick={() => navigateTo('Upload X-Ray')}
                className="bg-teal-500 hover:bg-teal-600 text-white px-6 py-3 rounded-lg flex items-center gap-3"
              >

                New X-Ray Analysis

                <ArrowRight size={18} />

              </button>

            </section>


            {/* DATABASE CONNECTION STATUS */}

            <section className="bg-white border border-slate-200 rounded-2xl p-5 mb-6">

              <div className="flex flex-wrap justify-between items-center gap-4">

                <div className="flex items-center gap-3">

                  <Database
                    size={28}
                    className="text-teal-600"
                  />

                  <div>

                    <h2 className="font-bold">
                      Persistent Review Database
                    </h2>

                    <p className="text-sm text-slate-500">

                      FastAPI + SQLite

                    </p>

                  </div>

                </div>

                <span className={`px-4 py-2 rounded-full text-xs font-bold ${
                  loadingHistory
                    ? 'bg-blue-100 text-blue-700'
                    : historyError
                      ? 'bg-red-100 text-red-700'
                      : historyLoaded
                        ? 'bg-green-100 text-green-700'
                        : 'bg-slate-100 text-slate-600'
                }`}>

                  {loadingHistory
                    ? 'Loading'
                    : historyError
                      ? 'Retrieval Failed'
                      : historyLoaded
                        ? 'Connected'
                        : 'Not Checked'}

                </span>

                <button
                  onClick={() =>
                    setRefreshKey(value => value + 1)
                  }
                  disabled={loadingHistory}
                  className="flex items-center gap-2 border px-4 py-3 rounded-xl hover:bg-slate-50 disabled:opacity-40"
                >

                  <RefreshCw
                    size={18}
                    className={
                      loadingHistory
                        ? 'animate-spin'
                        : ''
                    }
                  />

                  Refresh Database

                </button>

              </div>

              {historyError && (

                <div
                  role="alert"
                  className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl mt-4"
                >

                  {historyError}

                  {historyLoaded && (

                    <p className="text-xs mt-2">
                      Showing the last successfully retrieved data.
                    </p>

                  )}

                </div>

              )}

            </section>


            {/* PERSISTENT STATISTICS */}

            <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">

              {stats.map(stat => {

                const Icon = stat.icon

                return (

                  <div
                    key={stat.name}
                    className="bg-white border border-slate-200 rounded-2xl p-5 hover:shadow-md transition-shadow"
                  >

                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${stat.color}`}>

                      <Icon size={24} />

                    </div>

                    <p className="text-sm text-slate-500">

                      {stat.name}

                    </p>

                    <p className="text-3xl font-bold text-slate-900 mt-2">

                      {historyLoaded
                        ? stat.value
                        : loadingHistory
                          ? '...'
                          : '—'}

                    </p>

                    <p className="text-xs text-slate-400 mt-2">

                      Saved review records

                    </p>

                  </div>

                )

              })}

            </div>


            {/* CURRENT ACTIVE STUDY */}

            <section className="bg-white border border-slate-200 rounded-2xl p-6 mb-8">

              <div className="flex justify-between items-center mb-5">

                <h2 className="text-xl font-bold">

                  Current Active Study

                </h2>

                <span className="text-sm text-slate-500">

                  {uploadedImage ? 1 : 0} Study

                </span>

              </div>

              {uploadedImage ? (

                <div className="flex flex-wrap items-center gap-4 bg-slate-50 rounded-xl p-5">

                  <img
                    src={uploadedImage.preview}
                    alt="Sample chest X-ray"
                    className="w-24 h-24 object-contain bg-slate-950 rounded-lg"
                  />

                  <div className="flex-1 min-w-0">

                    <p className="font-semibold break-all">

                      {uploadedImage.name}

                    </p>

                    <p className="text-xs text-slate-500 break-all mt-2">

                      Study ID: {studyId}

                    </p>

                    <p className="text-sm text-slate-500 mt-1">

                      Resolution: {uploadedImage.dimensions}

                    </p>

                    <div className="flex flex-wrap gap-2 mt-3">

                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${qualityColor(qualityStatus)}`}>

                        Quality: {qualityStatus}

                      </span>

                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        reviewCompleted
                          ? 'bg-green-100 text-green-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}>

                        {reviewCompleted
                          ? 'Review Completed'
                          : 'Review Pending'}

                      </span>

                      {currentStudySaved && (

                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">

                          Saved Review Exists

                        </span>

                      )}

                    </div>

                  </div>

                  <button
                    onClick={() =>
                      navigateTo(
                        reviewReady
                          ? 'Doctor Review'
                          : analysisReady
                            ? 'AI Analysis'
                            : qualityApproved
                              ? 'Assistance Preference'
                              : 'Quality Gate'
                      )
                    }
                    className="bg-teal-600 hover:bg-teal-700 text-white px-5 py-3 rounded-lg flex items-center gap-2"
                  >

                    {reviewCompleted
                      ? 'View Report'
                      : 'Continue Review'}

                    <ArrowRight size={16} />

                  </button>

                </div>

              ) : (

                <div className="text-center py-10">

                  <ScanLine
                    size={48}
                    className="text-slate-300 mx-auto mb-4"
                  />

                  <h3 className="font-semibold">

                    No active study

                  </h3>

                  <p className="text-sm text-slate-500 mt-2 mb-5">

                    Upload a sample chest X-ray to begin.

                    Previously saved reviews remain available below.

                  </p>

                  <button
                    onClick={() => navigateTo('Upload X-Ray')}
                    className="bg-teal-600 text-white px-5 py-3 rounded-lg"
                  >

                    Upload X-Ray

                  </button>

                </div>

              )}

            </section>


            {/* SAVED REVIEW HISTORY */}

            <section className="bg-white border border-slate-200 rounded-2xl p-6 mb-8">

              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">

                <div>

                  <div className="flex items-center gap-3">

                    <History
                      size={26}
                      className="text-teal-600"
                    />

                    <h2 className="text-xl font-bold">

                      Saved Doctor Review History

                    </h2>

                  </div>

                  <p className="text-sm text-slate-500 mt-2">

                    Previously saved research reviews
                    retrieved from SQLite.

                  </p>

                </div>

                <span className="bg-teal-50 text-teal-700 px-4 py-2 rounded-xl text-sm font-bold">

                  {historyLoaded
                    ? `${savedReviews.length} Reviews`
                    : 'Not Loaded'}

                </span>

              </div>


              {/* SEARCH AND FILTER */}

              <div className="flex flex-wrap gap-4 mb-6">

                <div className="flex-1 min-w-[200px] flex items-center gap-3 border rounded-xl px-4 py-3">

                  <Search
                    size={20}
                    className="text-slate-400"
                  />

                  <input
                    value={search}
                    onChange={event =>
                      setSearch(event.target.value)
                    }
                    placeholder="Search image, Study ID or review notes..."
                    className="w-full outline-none text-sm"
                  />

                </div>

                <select
                  value={qualityFilter}
                  onChange={event =>
                    setQualityFilter(event.target.value)
                  }
                  className="border rounded-xl px-4 py-3 text-sm bg-white"
                >

                  <option value="All">
                    All Quality Status
                  </option>

                  <option value="PASS">
                    PASS
                  </option>

                  <option value="WARN">
                    WARN
                  </option>

                  <option value="FAIL">
                    FAIL
                  </option>

                </select>

              </div>


              {loadingHistory && (

                <div className="flex justify-center items-center gap-3 py-8 text-teal-600">

                  <Loader2
                    size={24}
                    className="animate-spin"
                  />

                  Loading saved reviews...

                </div>

              )}


              {!loadingHistory &&
                historyLoaded &&
                filteredReviews.length === 0 && (

                  <div className="text-center py-10">

                    <FileText
                      size={42}
                      className="mx-auto text-slate-300 mb-3"
                    />

                    <p className="text-slate-500">

                      {savedReviews.length === 0
                        ? 'No saved reviews available.'
                        : 'No reviews match your search.'}

                    </p>

                  </div>

                )}


              <div className="space-y-4">

                {filteredReviews.map(review => {

                  const expanded =
                    expandedReview === review.review_id

                  const decisions =
                    Object.values(review.feedback)

                  const accepted = decisions.filter(
                    item => item.decision === 'Accepted'
                  ).length

                  const edited = decisions.filter(
                    item => item.decision === 'Edited'
                  ).length

                  const rejected = decisions.filter(
                    item => item.decision === 'Rejected'
                  ).length

                  return (

                    <div
                      key={review.review_id}
                      className="border border-slate-200 rounded-2xl overflow-hidden"
                    >

                      <div className="flex flex-wrap items-center gap-4 p-5 bg-slate-50">

                        <div className="bg-teal-100 text-teal-700 rounded-xl p-4">

                          <FileText size={25} />

                        </div>

                        <div className="flex-1 min-w-0">

                          <p className="font-bold break-all">

                            {review.image_name}

                          </p>

                          <p className="text-xs text-slate-500 break-all mt-1">

                            Study ID: {review.study_id}

                          </p>

                          <p className="text-xs text-slate-500 mt-2">

                            Review #{review.review_id}

                            {' · '}

                            {new Date(
                              review.created_at
                            ).toLocaleString()}

                          </p>

                        </div>

                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${qualityColor(review.quality_status)}`}>

                          {review.quality_status}

                        </span>

                        <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold">

                          Completed

                        </span>

                        <button
                          onClick={() =>
                            setExpandedReview(
                              expanded
                                ? null
                                : review.review_id
                            )
                          }
                          className="flex items-center gap-2 bg-white border px-4 py-3 rounded-xl text-sm"
                        >

                          {expanded
                            ? 'Hide Details'
                            : 'View Details'}

                          {expanded
                            ? <ChevronUp size={18} />
                            : <ChevronDown size={18} />}

                        </button>

                      </div>


                      {expanded && (

                        <div className="p-6">


                          {/* REVIEW METADATA */}

                          <div className="grid sm:grid-cols-2 gap-4 mb-6">

                            <div className="bg-slate-50 rounded-xl p-4">

                              <p className="text-xs text-slate-500">

                                Assistance Level

                              </p>

                              <p className="font-semibold mt-1">

                                {review.assistance_level}

                              </p>

                            </div>

                            <div className="bg-slate-50 rounded-xl p-4">

                              <p className="text-xs text-slate-500">

                                Workflow Mode

                              </p>

                              <p className="font-semibold mt-1">

                                {review.workflow_mode}

                              </p>

                            </div>

                          </div>


                          {/* DECISION SUMMARY */}

                          <div className="grid grid-cols-3 gap-3 mb-6">

                            <div className="bg-green-50 rounded-xl p-4">

                              <p className="text-xs text-green-700">

                                Accepted

                              </p>

                              <p className="text-2xl font-bold text-green-700">

                                {accepted}

                              </p>

                            </div>

                            <div className="bg-blue-50 rounded-xl p-4">

                              <p className="text-xs text-blue-700">

                                Edited

                              </p>

                              <p className="text-2xl font-bold text-blue-700">

                                {edited}

                              </p>

                            </div>

                            <div className="bg-red-50 rounded-xl p-4">

                              <p className="text-xs text-red-700">

                                Rejected

                              </p>

                              <p className="text-2xl font-bold text-red-700">

                                {rejected}

                              </p>

                            </div>

                          </div>


                          {/* DOCTOR FEEDBACK */}

                          <h3 className="font-bold text-lg mb-4">

                            Doctor Feedback

                          </h3>

                          <div className="space-y-3 mb-6">

                            {Object.entries(
                              review.feedback
                            ).map(([name, item]) => (

                              <div
                                key={name}
                                className="border rounded-xl p-4"
                              >

                                <div className="flex flex-wrap justify-between items-center gap-3">

                                  <p className="font-semibold">

                                    {name}

                                  </p>

                                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${decisionColor(item.decision)}`}>

                                    {item.decision}

                                  </span>

                                </div>

                                <p className="text-sm text-slate-500 mt-3 whitespace-pre-wrap break-words">

                                  {item.note ||
                                    'No additional notes.'}

                                </p>

                              </div>

                            ))}

                          </div>


                          {/* FINAL DOCTOR NOTES */}

                          <div className="bg-teal-50 border border-teal-200 rounded-xl p-5">

                            <h3 className="font-bold text-teal-800 mb-3">

                              Final Review Notes

                            </h3>

                            <p className="text-sm text-slate-700 whitespace-pre-wrap break-words">

                              {review.final_notes}

                            </p>

                          </div>

                          <p className="text-xs text-slate-500 mt-4">

                            Read-only saved review.
                            Research demonstration only.

                          </p>

                        </div>

                      )}

                    </div>

                  )

                })}

              </div>

              <p className="text-xs text-slate-500 mt-5">

                Showing {filteredReviews.length} of{' '}
                {savedReviews.length} retrieved reviews.

              </p>

            </section>


            {/* WORKFLOW OVERVIEW */}

            <section className="bg-white border border-slate-200 rounded-2xl p-6">

              <h2 className="text-xl font-bold mb-2">

                Clinical Assistance Workflow

              </h2>

              <p className="text-sm text-slate-500 mb-6">

                Follow the structured demonstration workflow.

              </p>

              <div className="grid sm:grid-cols-2 xl:grid-cols-5 gap-4">

                {[
                  {
                    title: 'Upload Image',
                    icon: UploadCloud,
                    description: 'Select a sample chest X-ray'
                  },
                  {
                    title: 'Quality Gate',
                    icon: ShieldCheck,
                    description: 'Review simulated quality checks'
                  },
                  {
                    title: 'Preferences',
                    icon: Settings,
                    description: 'Configure assistance level'
                  },
                  {
                    title: 'AI Analysis',
                    icon: ScanLine,
                    description: 'Review mock AI findings'
                  },
                  {
                    title: 'Doctor Review',
                    icon: FileText,
                    description: 'Finalize structured feedback'
                  }
                ].map((step, index) => {

                  const Icon = step.icon

                  return (

                    <div
                      key={step.title}
                      className="bg-slate-50 border border-slate-200 rounded-xl p-4"
                    >

                      <div className="flex justify-between items-center mb-4">

                        <div className="bg-teal-100 text-teal-700 p-3 rounded-lg">

                          <Icon size={22} />

                        </div>

                        <span className="text-xs font-bold text-slate-400">

                          0{index + 1}

                        </span>

                      </div>

                      <h3 className="font-semibold text-sm">

                        {step.title}

                      </h3>

                      <p className="text-xs text-slate-500 mt-2">

                        {step.description}

                      </p>

                    </div>

                  )

                })}

              </div>

            </section>


            {/* RESEARCH DISCLAIMER */}

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 mt-8">

              <div className="flex items-center gap-3 text-amber-800">

                <AlertTriangle size={22} />

                <h3 className="font-bold">

                  Research Prototype

                </h3>

              </div>

              <p className="text-sm text-amber-700 mt-3">

                Use sample or de-identified research images only.
                AI findings and quality checks are simulated.
                This application is not intended for clinical
                diagnosis or real-world medical decisions.

              </p>

            </div>

            <p className="text-center text-xs text-slate-500 mt-8">

              TriageLens CXR — Research Prototype.
              Not for clinical use.

            </p>

          </div>

        )}

      </main>

    </div>

  )

}
