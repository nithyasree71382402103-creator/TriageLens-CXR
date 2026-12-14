
import SHA256 from 'crypto-js/sha256'

// Initial hash for the first audit record

export const GENESIS_HASH = '0'.repeat(64)

// Audit record structure

export interface LedgerRecord {

  id: string

  studyId: string

  timestamp: string

  action: string

  details: string

  previousHash: string

  hash: string

}

// Integrity verification result

export interface VerificationResult {

  valid: boolean

  totalRecords: number

  verifiedRecords: number

  invalidRecordIndex: number | null

  message: string

}

// Generate SHA-256 hash

export function generateHash(
  record: Omit<LedgerRecord, 'hash'>
): string {

  const payload = JSON.stringify([

    record.id,

    record.studyId,

    record.timestamp,

    record.action,

    record.details,

    record.previousHash

  ])

  return SHA256(payload).toString()

}

// Create a new hash-chained audit record

export function createLedgerRecord(

  studyId: string,

  action: string,

  details: string,

  previousHash: string = GENESIS_HASH

): LedgerRecord {

  const record = {

    id: crypto.randomUUID(),

    studyId,

    timestamp: new Date().toISOString(),

    action,

    details,

    previousHash

  }

  return {

    ...record,

    hash: generateHash(record)

  }

}

// Verify the complete audit chain

export function verifyAuditChain(
  records: LedgerRecord[]
): VerificationResult {

  if (records.length === 0) {

    return {

      valid: false,

      totalRecords: 0,

      verifiedRecords: 0,

      invalidRecordIndex: null,

      message: 'No audit records available to verify.'

    }

  }

  let expectedPreviousHash = GENESIS_HASH

  for (let index = 0; index < records.length; index++) {

    const record = records[index]

    // Verify previous hash connection

    if (record.previousHash !== expectedPreviousHash) {

      return {

        valid: false,

        totalRecords: records.length,

        verifiedRecords: index,

        invalidRecordIndex: index,

        message:
          `Hash chain mismatch at record ${index + 1}.`

      }

    }

    // Recalculate current record hash

    const calculatedHash = generateHash({

      id: record.id,

      studyId: record.studyId,

      timestamp: record.timestamp,

      action: record.action,

      details: record.details,

      previousHash: record.previousHash

    })

    // Detect modified records

    if (record.hash !== calculatedHash) {

      return {

        valid: false,

        totalRecords: records.length,

        verifiedRecords: index,

        invalidRecordIndex: index,

        message:
          `Integrity verification failed at record ${index + 1}.`

      }

    }

    expectedPreviousHash = record.hash

  }

  return {

    valid: true,

    totalRecords: records.length,

    verifiedRecords: records.length,

    invalidRecordIndex: null,

    message:
      'All audit records passed hash chain verification.'

  }

}
