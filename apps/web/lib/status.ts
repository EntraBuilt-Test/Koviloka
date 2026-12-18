// Plain-language booking statuses shown to devotees and temples
export const STATUS_LABEL: Record<string, string> = {
  CREATED: 'Created',
  PAYMENT_PENDING: 'Waiting for payment',
  PAID: 'Paid – waiting for temple',
  TEMPLE_CONFIRMED: 'Temple confirmed',
  PRIEST_ASSIGNED: 'Priest assigned',
  SCHEDULED: 'Scheduled',
  IN_PROGRESS: 'Being performed',
  COMPLETED: 'Completed',
  PROOF_AVAILABLE: 'Darshan ready',
  REJECTED_BY_TEMPLE: 'Temple could not perform',
  RESCHEDULE_REQUESTED: 'Reschedule requested',
  RESCHEDULED: 'Rescheduled',
  CANCELLED: 'Cancelled',
  REFUND_PENDING: 'Refund on its way',
  REFUNDED: 'Refunded',
  SERVICE_EXCEPTION: 'Needs attention',
  EXPIRED: 'Seat released (not paid in time)',
};

export const STATUS_TONE = (s: string) =>
  ['COMPLETED', 'PROOF_AVAILABLE', 'TEMPLE_CONFIRMED', 'PRIEST_ASSIGNED', 'SCHEDULED', 'IN_PROGRESS'].includes(s)
    ? 'bg-green-100 text-green-900 dark:bg-green-900/40 dark:text-green-200'
    : ['CANCELLED', 'EXPIRED', 'REJECTED_BY_TEMPLE', 'SERVICE_EXCEPTION'].includes(s)
      ? 'bg-slot text-charcoal-muted'
      : 'bg-maroon-soft text-maroon';
