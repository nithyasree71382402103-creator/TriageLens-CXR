
import { useState } from 'react'
import { jsPDF } from 'jspdf'

import {
  ArrowLeft,
  History,
  ShieldCheck,
  Download,
  Search,
  Activity,
  FileText,
  CheckCircle,
  AlertTriangle,
  Clock,
  Copy,
  Database,
  Server,
  Loader2,
  RefreshCw
} from 'lucide-react'

import { useStudyStore } from '../store/useStudyStore'
import { verifyAuditChain } from '../utils/auditLedger'

import {
  saveAuditRecords,
  getAuditHistory,
  verifyBackendAudit
} from '../services/auditApi'

import type {
  AuditHistoryResponse,
  AuditVerification
} from '../services/auditApi'


type Props = {
  onBack: () => void
}


export default function AuditHistory({ onBack }: Props) {

  const localRecords = useStudyStore(
    state => state.auditHistory
  )

  const studyId = useStudyStore(
    state => state.studyId
  )

  const [search, setSearch] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [showPreview, setShowPreview] = useState(false)

  const [lookupId, setLookupId] = useState(studyId)

  const [savedHistory, setSavedHistory] =
    useState<AuditHistoryResponse | null>(null)

  const [backendVerification, setBackendVerification] =
    useState<AuditVerification | null>(null)

  const [verifiedStudyId, setVerifiedStudyId] =
    useState('')

  const [source, setSource] =
    useState<'local' | 'database'>('local')

  const [busy, setBusy] = useState('')

  const [connection, setConnection] =
    useState<'Unknown' | 'Connected' | 'Unavailable'>(
      'Unknown'
    )

  const records =
    source === 'database' && savedHistory
      ? savedHistory.records
      : localRecords

  const activeStudyId =
    source === 'database' && savedHistory
      ? savedHistory.studyId
      : studyId

  const [checkedRecords, setCheckedRecords] =
    useState<typeof records | null>(null)

  const verification = verifyAuditChain(records)

  const verified = checkedRecords === records

  const feedbackCount = records.filter(record =>
    record.action === 'DOCTOR_FEEDBACK' ||
    record.action === 'DOCTOR_REVIEW'
  ).length

  const completedCount = records.filter(record =>
    record.action === 'DOCTOR_REVIEW_FINALIZED'
  ).length

  const filteredRecords = records.filter(record =>
    JSON.stringify(record)
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  const savedCount =
    savedHistory?.studyId === studyId
      ? savedHistory.totalRecords
      : null

  const currentRecordsSaved =
    savedHistory?.studyId === studyId &&
    savedHistory.records.length === localRecords.length &&
    localRecords.length > 0 &&
    localRecords.every((record, index) =>
      record.hash === savedHistory.records[index]?.hash
    )

  const primaryButton =
    'flex items-center justify-center gap-2 bg-teal-600 text-white px-5 py-3 rounded-xl disabled:opacity-40'

  const secondaryButton =
    'flex items-center justify-center gap-2 bg-white border border-slate-300 px-5 py-3 rounded-xl disabled:opacity-40'


  function clearMessages() {

    setMessage('')
    setError('')

  }


  function handleError(err: unknown) {

    setError(
      err instanceof Error
        ? err.message
        : 'Unexpected operation error.'
    )

  }


  async function checkConnection() {

    if (busy) return

    clearMessages()
    setBusy('connection')

    try {

      const response = await fetch(
        'http://127.0.0.1:8000/api/health'
      )

      if (!response.ok) {

        throw new Error('Backend health check failed.')

      }

      const data = await response.json()

      if (
        data.status !== 'healthy' ||
        data.database !== 'connected'
      ) {

        throw new Error('Database connection unavailable.')

      }

      setConnection('Connected')

      setMessage(
        'FastAPI backend and SQLite database are connected.'
      )

    } catch (err) {

      setConnection('Unavailable')
      handleError(err)

    } finally {

      setBusy('')

    }

  }


  async function saveToDatabase() {

    if (busy) return

    clearMessages()

    if (!studyId || localRecords.length === 0) {

      setError('No current audit records to save.')
      return

    }

    const localVerification =
      verifyAuditChain(localRecords)

    if (!localVerification.valid) {

      setError(
        'Local audit integrity failed. Records cannot be saved.'
      )

      return

    }

    setBusy('save')
    setBackendVerification(null)
    setVerifiedStudyId('')

    try {

      const result = await saveAuditRecords(
        studyId,
        localRecords
      )

      setConnection('Connected')
      setLookupId(studyId)

      setMessage(
        `${result.savedRecords} new records saved. ` +
        `${result.totalRecords} total records in SQLite.`
      )

      const history = await getAuditHistory(studyId)

      setSavedHistory(history)

      setBackendVerification(
        history.verification
      )

      setVerifiedStudyId(studyId)

    } catch (err) {

      handleError(err)

    } finally {

      setBusy('')

    }

  }


  async function retrieveSavedRecords() {

    if (busy) return

    clearMessages()

    const targetId = lookupId.trim()

    if (!targetId) {

      setError('Enter a Study ID.')
      return

    }

    setBusy('retrieve')

    setBackendVerification(null)
    setVerifiedStudyId('')

    try {

      const result = await getAuditHistory(targetId)

      setConnection('Connected')
      setSavedHistory(result)
      setSource('database')
      setSearch('')
      setCheckedRecords(null)

      setBackendVerification(
        result.verification
      )

      setVerifiedStudyId(result.studyId)

      setMessage(
        result.totalRecords > 0
          ? `${result.totalRecords} saved records retrieved.`
          : 'No saved audit records found for this Study ID.'
      )

    } catch (err) {

      handleError(err)

    } finally {

      setBusy('')

    }

  }


  async function verifyStoredRecords() {

    if (busy) return

    clearMessages()

    const targetId = lookupId.trim()

    if (!targetId) {

      setError('Enter a Study ID to verify.')
      return

    }

    setBusy('verify')

    setBackendVerification(null)
    setVerifiedStudyId('')

    try {

      const result = await verifyBackendAudit(targetId)

      setConnection('Connected')

      setBackendVerification(result)

      setVerifiedStudyId(targetId)

      if (result.valid) {

        setMessage(
          'Backend SHA-256 verification passed.'
        )

      } else {

        setError(result.message)

      }

    } catch (err) {

      handleError(err)

    } finally {

      setBusy('')

    }

  }


  function getAuditData() {

    return {

      application: 'TriageLens CXR',

      reportType: 'Research Audit Ledger',

      studyId: activeStudyId,

      source:
        source === 'database'
          ? 'SQLite retrieved snapshot'
          : 'Current frontend memory',

      exportedAt: new Date().toISOString(),

      algorithm: 'SHA-256',

      totalRecords: records.length,

      verification: verifyAuditChain(records),

      disclaimer:
        'Research prototype. Not for clinical use.',

      records

    }

  }


  function verifyIntegrity() {

    setCheckedRecords(records)

  }


  function downloadFile(
    blob: Blob,
    filename: string
  ) {

    if (blob.size === 0) {

      throw new Error('Generated file is empty.')

    }

    const url = URL.createObjectURL(blob)

    const link = document.createElement('a')

    link.href = url
    link.download = filename

    document.body.appendChild(link)

    link.click()

    link.remove()

    setTimeout(() => {

      URL.revokeObjectURL(url)

    }, 60000)

    setMessage(
      `Download requested: ${filename}. ` +
      'Check browser downloads using Ctrl + J.'
    )

  }


  function exportJSON() {

    clearMessages()

    if (!records.length) return

    try {

      const content = JSON.stringify(
        getAuditData(),
        null,
        2
      )

      const blob = new Blob(
        [content],
        { type: 'application/json' }
      )

      downloadFile(
        blob,
        `TriageLens_Audit_${activeStudyId.slice(0, 8)}.json`
      )

      setShowPreview(true)

    } catch (err) {

      handleError(err)

    }

  }


  function exportPDF() {

    clearMessages()

    if (!records.length) return

    try {

      const doc = new jsPDF()

      const pageWidth =
        doc.internal.pageSize.getWidth()

      const pageHeight =
        doc.internal.pageSize.getHeight()

      let y = 20


      function writeText(
        content: string,
        bold = false
      ) {

        doc.setFont(
          'helvetica',
          bold ? 'bold' : 'normal'
        )

        doc.setFontSize(10)

        const lines = doc.splitTextToSize(
          content,
          pageWidth - 30
        ) as string[]

        for (const line of lines) {

          if (y > pageHeight - 20) {

            doc.addPage()
            y = 20

          }

          doc.text(line, 15, y)

          y += 5

        }

        y += 3

      }


      doc.setFontSize(20)
      doc.setTextColor(13, 148, 136)

      doc.text('TriageLens CXR', 15, y)

      y += 12

      doc.setTextColor(30, 41, 59)

      writeText('AUDIT HISTORY REPORT', true)

      writeText(
        'Research prototype - Not for clinical use.'
      )

      writeText(`Study ID: ${activeStudyId}`)

      writeText(
        `Source: ${
          source === 'database'
            ? 'SQLite retrieved snapshot'
            : 'Frontend memory'
        }`
      )

      writeText(
        `Export Date: ${new Date().toLocaleString()}`
      )

      writeText(`Total Records: ${records.length}`)

      writeText(`Doctor Feedback: ${feedbackCount}`)

      writeText(`Completed Reviews: ${completedCount}`)

      writeText('Hash Algorithm: SHA-256')

      writeText(
        `Integrity: ${
          verification.valid ? 'Verified' : 'Failed'
        }`,
        true
      )

      writeText(
        `Verified Records: ${verification.verifiedRecords}/${verification.totalRecords}`
      )

      writeText('ACTIVITY RECORDS', true)

      records.forEach((record, index) => {

        writeText(
          `${index + 1}. ${record.action}`,
          true
        )

        writeText(`Record ID: ${record.id}`)

        writeText(`Study ID: ${record.studyId}`)

        writeText(`Timestamp: ${record.timestamp}`)

        writeText(`Details: ${record.details}`)

        writeText(
          `Previous Hash: ${record.previousHash}`
        )

        writeText(`SHA-256 Hash: ${record.hash}`)

        y += 5

      })

      writeText(
        'Hash verification checks internal consistency. ' +
        'This research ledger is not a tamper-proof ' +
        'or clinically certified audit system.'
      )

      downloadFile(
        doc.output('blob'),
        `TriageLens_Audit_${activeStudyId.slice(0, 8)}.pdf`
      )

    } catch (err) {

      handleError(err)

    }

  }


  async function copyAuditData() {

    clearMessages()

    setShowPreview(true)

    try {

      await navigator.clipboard.writeText(
        JSON.stringify(getAuditData(), null, 2)
      )

      setMessage('Audit data copied successfully.')

    } catch {

      setError(
        'Clipboard unavailable. Copy the preview manually.'
      )

    }

  }


  return (

    <div className="p-8">

      <button
        onClick={onBack}
        className="flex items-center gap-2 text-slate-500 mb-6"
      >

        <ArrowLeft size={18} />

        Back to Dashboard

      </button>


      {/* Page Header */}

      <div className="flex items-center gap-3">

        <History
          size={34}
          className="text-teal-600"
        />

        <h1 className="text-3xl font-bold">
          Audit History
        </h1>

      </div>

      <p className="text-slate-500 mt-2 mb-6">

        Study traceability, SQLite storage and
        SHA-256 integrity verification.

      </p>


      {/* Research Warning */}

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 mb-6">

        <div className="flex items-center gap-2 text-amber-800 font-bold">

          <AlertTriangle size={22} />

          Research Prototype

        </div>

        <p className="text-amber-700 mt-2 text-sm">

          Use sample or de-identified research data only.
          Hash-chain verification does not guarantee
          authenticity or tamper-proof storage.
          Not for clinical use.

        </p>

      </div>


      {/* Database Connection */}

      <section className="bg-white border rounded-2xl p-6 mb-6">

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div className="flex items-center gap-3">

            <Server
              size={30}
              className="text-teal-600"
            />

            <div>

              <h2 className="text-xl font-bold">

                Backend Database

              </h2>

              <p className="text-sm text-slate-500">

                FastAPI + SQLite

              </p>

            </div>

          </div>

          <span className={`px-4 py-2 rounded-full text-sm font-bold ${
            connection === 'Connected'
              ? 'bg-green-100 text-green-700'
              : connection === 'Unavailable'
                ? 'bg-red-100 text-red-700'
                : 'bg-slate-100 text-slate-600'
          }`}>

            {connection}

          </span>

          <button
            onClick={checkConnection}
            disabled={!!busy}
            className={secondaryButton}
          >

            {busy === 'connection'
              ? <Loader2 size={18} className="animate-spin" />
              : <RefreshCw size={18} />
            }

            Check Connection

          </button>

        </div>

        <div className="grid md:grid-cols-2 gap-4 mt-6">

          <div className="bg-slate-50 rounded-xl p-4">

            <p className="text-sm text-slate-500">

              Current Study ID

            </p>

            <p className="font-mono text-sm break-all mt-2">

              {studyId || 'No active study'}

            </p>

          </div>

          <div className="bg-slate-50 rounded-xl p-4">

            <p className="text-sm text-slate-500">

              Current Study Saved Records

            </p>

            <p className="text-2xl font-bold mt-2">

              {savedCount === null
                ? 'Not checked'
                : `${savedCount} / ${localRecords.length}`
              }

            </p>

            <p className="text-xs text-slate-500 mt-2">

              {currentRecordsSaved
                ? 'Current records match retrieved database snapshot.'
                : 'Save current records to update the database.'
              }

            </p>

          </div>

        </div>

        <div className="mt-5">

          <button
            onClick={saveToDatabase}
            disabled={
              !!busy ||
              !studyId ||
              !localRecords.length
            }
            className={primaryButton}
          >

            {busy === 'save'
              ? <Loader2 size={20} className="animate-spin" />
              : <Database size={20} />
            }

            Save to Database

          </button>

          <p className="text-xs text-slate-500 mt-2">

            Saves the current study's complete audit chain.
            Saving is manual.

          </p>

        </div>

      </section>


      {/* Retrieve and Verify */}

      <section className="bg-white border rounded-2xl p-6 mb-6">

        <h2 className="text-xl font-bold mb-4">

          Retrieve and Verify Saved Records

        </h2>

        <label className="text-sm font-medium text-slate-600">

          Study ID

        </label>

        <div className="flex flex-wrap gap-3 mt-2">

          <input
            value={lookupId}
            onChange={event => {

              setLookupId(event.target.value)

              setBackendVerification(null)

              setVerifiedStudyId('')

            }}
            disabled={!!busy}
            placeholder="Enter a saved Study ID"
            className="flex-1 min-w-0 border rounded-xl px-4 py-3 outline-none focus:border-teal-500"
          />

          <button
            onClick={() => {

              setLookupId(studyId)

              setBackendVerification(null)

              setVerifiedStudyId('')

            }}
            disabled={!!busy || !studyId}
            className={secondaryButton}
          >

            Use Current ID

          </button>

        </div>

        <div className="flex flex-wrap gap-3 mt-4">

          <button
            onClick={retrieveSavedRecords}
            disabled={!!busy || !lookupId.trim()}
            className={primaryButton}
          >

            {busy === 'retrieve'
              ? <Loader2 size={20} className="animate-spin" />
              : <History size={20} />
            }

            Retrieve Saved Records

          </button>

          <button
            onClick={verifyStoredRecords}
            disabled={!!busy || !lookupId.trim()}
            className={secondaryButton}
          >

            {busy === 'verify'
              ? <Loader2 size={20} className="animate-spin" />
              : <ShieldCheck size={20} />
            }

            Verify Backend Integrity

          </button>

        </div>

        {backendVerification && (

          <div className={`mt-5 p-5 rounded-xl ${
            backendVerification.valid
              ? 'bg-green-50 text-green-700'
              : 'bg-red-50 text-red-700'
          }`}>

            <div className="flex items-center gap-3">

              {backendVerification.valid
                ? <CheckCircle size={25} />
                : <AlertTriangle size={25} />
              }

              <h3 className="font-bold">

                {backendVerification.valid
                  ? 'Backend Integrity Verified'
                  : 'Backend Integrity Verification Failed'
                }

              </h3>

            </div>

            <p className="text-xs break-all mt-3">

              Study ID: {verifiedStudyId}

            </p>

            <p className="mt-2">

              {backendVerification.message}

            </p>

            <p className="font-bold mt-2">

              Verified Records:{' '}

              {backendVerification.verifiedRecords ?? 'N/A'}

              {' / '}

              {backendVerification.totalRecords ?? 'N/A'}

            </p>

          </div>

        )}

      </section>


      {/* Messages */}

      {message && (

        <div
          role="status"
          className="bg-green-50 border border-green-200 text-green-700 p-4 rounded-xl mb-6"
        >

          {message}

        </div>

      )}

      {error && (

        <div
          role="alert"
          className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl mb-6"
        >

          {error}

        </div>

      )}


      {/* Select Record Source */}

      <section className="bg-white border rounded-2xl p-5 mb-6">

        <h2 className="font-bold mb-4">

          Audit Record Source

        </h2>

        <div className="flex flex-wrap gap-3">

          <button
            onClick={() => {

              setSource('local')

              setCheckedRecords(null)

              setSearch('')

            }}
            disabled={!!busy}
            className={
              source === 'local'
                ? primaryButton
                : secondaryButton
            }
          >

            <Activity size={18} />

            Current Study

          </button>

          <button
            onClick={() => {

              setSource('database')

              setCheckedRecords(null)

              setSearch('')

            }}
            disabled={!savedHistory || !!busy}
            className={
              source === 'database'
                ? primaryButton
                : secondaryButton
            }
          >

            <Database size={18} />

            Saved Database Records

          </button>

        </div>

        <p className="text-sm text-slate-500 mt-4">

          Viewing: {

            source === 'database'
              ? 'Retrieved SQLite snapshot'
              : 'Current frontend records'

          }

        </p>

        <p className="font-mono text-xs break-all mt-2">

          {activeStudyId || 'No study selected'}

        </p>

      </section>


      {/* Statistics */}

      <div className="grid md:grid-cols-3 gap-5 mb-6">

        <div className="bg-white border rounded-2xl p-6">

          <Activity
            size={30}
            className="text-blue-600 mb-3"
          />

          <p className="text-slate-500">

            Total Activity Records

          </p>

          <h2 className="text-3xl font-bold mt-2">

            {records.length}

          </h2>

        </div>

        <div className="bg-white border rounded-2xl p-6">

          <FileText
            size={30}
            className="text-teal-600 mb-3"
          />

          <p className="text-slate-500">

            Doctor Feedback Records

          </p>

          <h2 className="text-3xl font-bold mt-2">

            {feedbackCount}

          </h2>

        </div>

        <div className="bg-white border rounded-2xl p-6">

          <ShieldCheck
            size={30}
            className="text-green-600 mb-3"
          />

          <p className="text-slate-500">

            Completed Review Events

          </p>

          <h2 className="text-3xl font-bold mt-2">

            {completedCount}

          </h2>

        </div>

      </div>


      {/* Local Integrity Verification */}

      <section className="bg-white border rounded-2xl p-6 mb-6">

        <div className="flex flex-wrap justify-between items-center gap-4">

          <div>

            <h2 className="text-xl font-bold">

              Displayed Ledger Integrity

            </h2>

            <p className="text-slate-500 mt-1">

              Browser-side SHA-256 verification

            </p>

          </div>

          <button
            onClick={verifyIntegrity}
            disabled={!records.length}
            className={primaryButton}
          >

            <ShieldCheck size={20} />

            Verify Local Integrity

          </button>

        </div>

        {verified && (

          <div className={`mt-5 p-5 rounded-xl ${
            verification.valid
              ? 'bg-green-50 text-green-700'
              : 'bg-red-50 text-red-700'
          }`}>

            <h3 className="font-bold text-lg">

              {verification.valid
                ? 'Integrity Verified'
                : 'Integrity Verification Failed'
              }

            </h3>

            <p className="mt-3">

              {verification.message}

            </p>

            <p className="font-bold mt-3">

              Verified Records:{' '}

              {verification.verifiedRecords}

              {' / '}

              {verification.totalRecords}

            </p>

          </div>

        )}

      </section>


      {/* Export Buttons */}

      <section className="bg-white border rounded-2xl p-6 mb-6">

        <h2 className="text-xl font-bold mb-4">

          Export Audit Report

        </h2>

        <p className="text-sm text-slate-500 mb-4">

          Export the currently selected record source.

        </p>

        <div className="flex flex-wrap gap-3">

          <button
            onClick={exportJSON}
            disabled={!records.length}
            className="flex items-center gap-2 bg-slate-900 text-white px-5 py-3 rounded-xl disabled:opacity-40"
          >

            <Download size={20} />

            Download JSON

          </button>

          <button
            onClick={exportPDF}
            disabled={!records.length}
            className={primaryButton}
          >

            <FileText size={20} />

            Download PDF

          </button>

          <button
            onClick={copyAuditData}
            disabled={!records.length}
            className="flex items-center gap-2 bg-blue-600 text-white px-5 py-3 rounded-xl disabled:opacity-40"
          >

            <Copy size={20} />

            Copy Audit Data

          </button>

          <button
            onClick={() => setShowPreview(value => !value)}
            disabled={!records.length}
            className={secondaryButton}
          >

            {showPreview
              ? 'Hide Preview'
              : 'View Audit Data'
            }

          </button>

        </div>

        {showPreview && (

          <textarea
            readOnly
            value={JSON.stringify(getAuditData(), null, 2)}
            className="w-full h-[400px] bg-slate-950 text-green-300 rounded-xl p-5 font-mono text-xs mt-5"
          />

        )}

      </section>


      {/* Search */}

      <div className="flex items-center gap-3 bg-white border rounded-xl p-4 mb-6">

        <Search className="text-slate-400" />

        <input
          value={search}
          onChange={event => setSearch(event.target.value)}
          placeholder="Search audit records..."
          className="w-full outline-none"
        />

      </div>


      {/* Activity Timeline */}

      <section className="bg-white border rounded-2xl p-6">

        <h2 className="text-xl font-bold mb-6">

          Activity Timeline

        </h2>

        {filteredRecords.length === 0 && (

          <p className="text-slate-500 text-center py-10">

            No audit records found.

          </p>

        )}

        <div className="space-y-5">

          {filteredRecords.map(record => (

            <div
              key={record.id}
              className="flex items-start gap-4"
            >

              <div className="bg-teal-100 text-teal-700 rounded-full p-3">

                <Clock size={20} />

              </div>

              <div className="flex-1 min-w-0 border rounded-xl p-5">

                <h3 className="font-bold text-lg">

                  {record.action.replace(/_/g, ' ')}

                </h3>

                <p className="text-sm text-slate-500 mt-2">

                  {new Date(record.timestamp).toLocaleString()}

                </p>

                <p className="mt-3 break-words">

                  {record.details}

                </p>

                <div className="bg-slate-50 rounded-xl p-4 mt-4 space-y-4">

                  {[

                    ['Record ID', record.id],

                    ['Study ID', record.studyId],

                    ['Previous Hash', record.previousHash],

                    ['SHA-256 Hash', record.hash]

                  ].map(([label, value]) => (

                    <div key={label}>

                      <p className="text-xs font-bold text-slate-500">

                        {label}

                      </p>

                      <p className="font-mono text-xs break-all mt-1">

                        {value}

                      </p>

                    </div>

                  ))}

                </div>

              </div>

            </div>

          ))}

        </div>

      </section>


      <p className="text-center text-xs text-slate-500 mt-8">

        TriageLens CXR — Research Prototype.
        Not for clinical use.

      </p>

    </div>

  )

}

