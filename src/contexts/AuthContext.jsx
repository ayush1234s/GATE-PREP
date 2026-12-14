// src/contexts/AuthContext.jsx
// Global authentication state — wraps the entire app.
// Provides: currentUser, userProfile, loading, login, signup, logout, resetPassword
// Handles real-time listening for disabled or deleted accounts & auto-redirects to /login.

import { createContext, useContext, useEffect, useState } from 'react'
import { subscribeToAuthChanges, logOut } from '@/firebase/auth'
import {
  subscribeToUserProfile, purgeDeletedAccount, generateStudentId, createUserProfile,
} from '@/firebase/firestore'
import { getTimestampMillis, isAccountDisabled } from '@/utils/accountStatus'
import AccountRecoveryModal from '@/components/common/AccountRecoveryModal'
import DisabledAccountModal from '@/components/common/DisabledAccountModal'
import toast from 'react-hot-toast'

// ─── Context ──────────────────────────────────────────────────────────────────
const AuthContext = createContext(null)

// ─── Provider ─────────────────────────────────────────────────────────────────
export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser]   = useState(null)
  const [userProfile, setUserProfile]   = useState(null)
  const [loading, setLoading]           = useState(true)  // true until first auth check
  const [disabledModal, setDisabledModal] = useState({ isOpen: false, userDetails: null })

  // Subscribe to Firebase auth state changes & real-time profile updates
  useEffect(() => {
    let unsubscribeProfile = null
    let activeUser = null

    // Firebase restores a persisted user before the app renders. Force a token
    // refresh when the app regains focus so revoked/expired sessions are not
    // allowed to keep displaying protected pages.
    const validateSession = async () => {
      if (!activeUser) return

      try {
        await activeUser.getIdToken(true)
      } catch (err) {
        const invalidSessionCodes = [
          'auth/invalid-user-token',
          'auth/user-token-expired',
          'auth/user-token-revoked',
          'auth/user-disabled',
          'auth/user-not-found',
        ]

        // Do not sign a user out just because they are temporarily offline.
        if (!invalidSessionCodes.includes(err?.code)) {
          console.warn('[Auth] Session validation could not be completed:', err)
          return
        }

        console.info('[Auth] Session is no longer valid. Signing out.')
        await logOut().catch(() => {})
      }
    }

    const handleSessionCheck = () => {
      if (document.visibilityState === 'visible') {
        void validateSession()
      }
    }

    const unsubscribeAuth = subscribeToAuthChanges((firebaseUser) => {
      // Clean up previous profile listener if any
      if (unsubscribeProfile) {
        unsubscribeProfile()
        unsubscribeProfile = null
      }

      activeUser = firebaseUser
      setCurrentUser(firebaseUser)

      if (firebaseUser) {
        // Also validate immediately on a fresh page load, not only after the
        // browser tab receives focus again.
        void validateSession()

        // Subscribe in real-time to Firestore user profile
        unsubscribeProfile = subscribeToUserProfile(
          firebaseUser.uid,
          async (profile) => {
            // Case 1: Account profile document does NOT exist (Auto-repair in Firestore)
            if (!profile) {
              console.log('[Auth] User account document missing in Firestore. Auto-repairing for:', firebaseUser.email)
              try {
                await createUserProfile(firebaseUser.uid, {
                  name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Student',
                  email: firebaseUser.email,
                  photoURL: firebaseUser.photoURL || null,
                })
              } catch (err) {
                console.error('[Auth] Auto-repair profile failed:', err)
              }
              return
            }

            // Case 2: Account is currently Disabled by Admin
            if (isAccountDisabled(profile)) {
              console.log('[Auth] User account disabled by Admin:', profile.email)
              setDisabledModal({
                isOpen: true,
                userDetails: {
                  name: profile.name || firebaseUser.displayName,
                  email: profile.email || firebaseUser.email,
                  studentId: profile.studentId || '—',
                  uid: firebaseUser.uid,
                  disabledUntil: getTimestampMillis(profile.disabledUntil),
                  disabledReason: profile.disabledReason || '',
                }
              })
              setUserProfile(profile)
              setLoading(false)
              return
            }

            setDisabledModal({ isOpen: false, userDetails: null })

            // Case 3: 7-day deletion grace period expired
            if (profile.deletionPending && profile.deletionDueDate) {
              const now = Date.now()
              if (now >= profile.deletionDueDate) {
                console.log('[Auth] 7-day deletion period expired. Purging account...')
                await purgeDeletedAccount(firebaseUser.uid)
                await logOut()
                setCurrentUser(null)
                setUserProfile(null)
                toast.error('This account was permanently deleted after the 7-day grace period.')
                setLoading(false)
                return
              }
            }

            setUserProfile(profile.disabled ? { ...profile, disabled: false } : profile)
            setLoading(false)
          },
          (err) => {
            console.warn('[Auth] Profile listener notice:', err)
            setLoading(false)
          }
        )
      } else {
        setUserProfile(null)
        setLoading(false)
      }
    })

    window.addEventListener('focus', handleSessionCheck)
    document.addEventListener('visibilitychange', handleSessionCheck)

    // Cleanup subscriptions on unmount
    return () => {
      if (unsubscribeAuth) unsubscribeAuth()
      if (unsubscribeProfile) unsubscribeProfile()
      window.removeEventListener('focus', handleSessionCheck)
      document.removeEventListener('visibilitychange', handleSessionCheck)
    }
  }, [])

  useEffect(() => {
    if (!userProfile?.disabled) return undefined

    const disabledUntil = getTimestampMillis(userProfile.disabledUntil)
    if (disabledUntil === null || disabledUntil <= Date.now()) return undefined

    let timer
    const activateWhenDue = () => {
      const remaining = disabledUntil - Date.now()
      if (remaining <= 0) {
        setUserProfile(profile => profile ? { ...profile, disabled: false } : profile)
        setDisabledModal({ isOpen: false, userDetails: null })
        return
      }
      timer = window.setTimeout(activateWhenDue, Math.min(remaining, 2147480000))
    }

    activateWhenDue()
    return () => window.clearTimeout(timer)
  }, [userProfile?.disabled, userProfile?.disabledUntil])

  /**
   * Refresh userProfile from Firestore
   */
  const refreshProfile = async () => {
    // Real-time listener handles profile updates automatically
  }

  const triggerDisabledModal = (details) => {
    setDisabledModal({ isOpen: true, userDetails: details })
  }

  const handleLogout = () => logOut()

  const value = {
    currentUser,
    userProfile,
    loading,
    refreshProfile,
    triggerDisabledModal,
    logout: handleLogout,
    // Convenience getters
    isAuthenticated: !!currentUser && !!userProfile && !isAccountDisabled(userProfile),
    isAccountDisabled: isAccountDisabled(userProfile),
    displayName: currentUser?.displayName || userProfile?.name || 'Student',
    email: currentUser?.email || '',
    photoURL: currentUser?.photoURL || userProfile?.photoURL || null,
    studentId: userProfile?.studentId || (currentUser?.uid ? generateStudentId(currentUser.uid) : '—'),
    uid: currentUser?.uid || null,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
      <AccountRecoveryModal />
      <DisabledAccountModal
        isOpen={disabledModal.isOpen}
        userDetails={disabledModal.userDetails}
      />
    </AuthContext.Provider>
  )
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an <AuthProvider>')
  return ctx
}

export default AuthContext
