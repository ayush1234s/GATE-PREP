export const MAINTENANCE_PAGES = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'subjects', label: 'Subjects' },
  { key: 'units', label: 'Subject units' },
  { key: 'lectures', label: 'Lectures' },
  { key: 'tasks', label: 'Tasks' },
  { key: 'profile', label: 'Profile' },
  { key: 'notifications', label: 'Notifications' },
  { key: 'login', label: 'Login' },
  { key: 'signup', label: 'Sign up' },
  { key: 'forgot-password', label: 'Forgot password' },
]

export const getMaintenancePageKey = (pathname) => {
  const path = pathname.replace(/\/+$/, '') || '/'

  if (path === '/dashboard') return 'dashboard'
  if (path === '/subjects') return 'subjects'
  if (/^\/subjects\/[^/]+$/.test(path)) return 'units'
  if (/^\/subjects\/[^/]+\/[^/]+$/.test(path)) return 'lectures'
  if (path === '/tasks') return 'tasks'
  if (path === '/profile') return 'profile'
  if (path === '/notifications') return 'notifications'
  if (path === '/login') return 'login'
  if (path === '/signup') return 'signup'
  if (path === '/forgot-password') return 'forgot-password'

  return null
}
