// 只有列明的普通項目可批量核對。新增核對項目時預設仍要逐項處理。
// Explicit allowlist keeps new document and verification tasks out of bulk operations.
export function canBatch(row) {
  return !row.complete && !row.reason && ['account', 'contact', 'address'].includes(row.id)
}
