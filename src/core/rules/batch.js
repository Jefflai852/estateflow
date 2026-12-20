// Explicit allowlist keeps new document and verification tasks out of bulk operations.
export function canBatch(row) {
  return !row.complete && !row.reason && ['account', 'contact', 'address'].includes(row.id)
}
