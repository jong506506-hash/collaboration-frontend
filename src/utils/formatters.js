export function toNullableDateTime(value) {
  if (!value) {
    return null
  }

  return value.length === 16 ? `${value}:00` : value
}

export function formatDate(value) {
  return value || '없음'
}

export function formatDateTime(value) {
  if (!value) {
    return '없음'
  }

  return String(value).replace('T', ' ')
}

export function formatEnumLabel(value) {
  if (!value) {
    return '없음'
  }

  return value.replaceAll('_', ' ')
}

export function statusTone(status) {
  if (status === 'BLOCKED') {
    return 'danger'
  }

  if (status === 'AT_RISK') {
    return 'warning'
  }

  if (status === 'COMPLETED' || status === 'HANDED_OVER') {
    return 'success'
  }

  return 'neutral'
}

export function priorityTone(priority) {
  if (priority === 'CRITICAL') {
    return 'danger'
  }

  if (priority === 'HIGH') {
    return 'warning'
  }

  return 'neutral'
}

export function buildAssigneeStatusItem(role, name, status, onClick) {
  if (!name) {
    return null
  }

  return {
    key: `${role}-${name}`,
    label: `${role} · ${name}`,
    meta: status
      ? `${formatEnumLabel(status.availabilityStatus)}${status.statusMessage ? ` · ${status.statusMessage}` : ''}`
      : '상태 기록 없음',
    onClick,
  }
}
