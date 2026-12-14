export const getTimestampMillis = (value) => {
  if (value == null || value === '') return null
  const timestamp = value?.toMillis ? value.toMillis() : Number(value)
  return Number.isFinite(timestamp) ? timestamp : null
}

export const isAccountDisabled = (profile, now = Date.now()) => {
  if (!profile?.disabled) return false
  const disabledUntil = getTimestampMillis(profile.disabledUntil)
  return disabledUntil === null || disabledUntil <= 0 || now < disabledUntil
}
