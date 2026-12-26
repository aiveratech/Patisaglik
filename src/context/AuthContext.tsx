import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User as FirebaseUser
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';
import { UserRole } from '../types';

const BOOTSTRAP_ADMIN_EMAIL = 'aiverateknolojias@gmail.com';
const SELF_ASSIGNABLE_ROLES: UserRole[] = ['pet_sahibi', 'veteriner', 'pet_shop', 'kuafor', 'eczane'];

interface AuthContextType {
  user: FirebaseUser | null;
  userRole: UserRole | null;
  isAdmin: boolean;
  isSuspended: boolean;
  loading: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  updateRole: (role: UserRole) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuspended, setIsSuspended] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadingTimeout = setTimeout(() => {
      if (active) {
        console.warn("Auth sync timed out, forcing loading off.");
        setLoading(false);
      }
    }, 6000);

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      try {
        if (!active) return;
        setUser(currentUser);

        if (currentUser) {
          let isAdminClaim = false;
          try {
            const idTokenResult = await currentUser.getIdTokenResult();
            isAdminClaim = idTokenResult.claims.admin === true;
          } catch (tokenErr) {
            console.warn("Could not read ID token claims:", tokenErr);
          }

          let fetchedRole: UserRole | null = null;
          let suspendedFlag = false;
          try {
            const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
            if (userDoc.exists()) {
              const data = userDoc.data();
              fetchedRole = (data.role as UserRole) || null;
              suspendedFlag = data.suspended === true;
            }
          } catch (docErr) {
            console.error("Failed to fetch user profile:", docErr);
          }

          if (!active) return;

          const isAdminEmail =
            currentUser.email === BOOTSTRAP_ADMIN_EMAIL && currentUser.emailVerified === true;
          const effectiveAdmin = isAdminClaim || fetchedRole === 'admin' || isAdminEmail;

          setIsAdmin(effectiveAdmin);
          setIsSuspended(suspendedFlag && !effectiveAdmin);
          if (isAdminClaim || fetchedRole === 'admin') {
            setUserRole('admin');
          } else if (fetchedRole) {
            setUserRole(fetchedRole);
          } else {
            setUserRole(isAdminEmail ? 'admin' : null);
          }
        } else {
          setUserRole(null);
          setIsAdmin(false);
          setIsSuspended(false);
        }
      } catch (error) {
        console.error("Auth sync error:", error);
      } finally {
        clearTimeout(loadingTimeout);
        if (active) {
          setLoading(false);
        }
      }
    });

    return () => {
      active = false;
      clearTimeout(loadingTimeout);
      unsubscribe();
    };
  }, []);

  const login = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: unknown) {
      const code = (error as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      console.error('Login error:', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const updateRole = async (role: UserRole) => {
    if (!user) return;
    if (!isAdmin && !SELF_ASSIGNABLE_ROLES.includes(role)) {
      throw new Error('Bu rol atanamaz.');
    }

    const userRef = doc(db, 'users', user.uid);
    const existingSnap = await getDoc(userRef);
    const existingData = existingSnap.exists() ? existingSnap.data() : null;

    const payload: Record<string, unknown> = {
      uid: user.uid,
      email: user.email || '',
      displayName: user.displayName || null,
      role: existingData?.role && !isAdmin ? existingData.role : role,
      updatedAt: serverTimestamp(),
    };

    if (!existingData) {
      payload.createdAt = serverTimestamp();
      payload.plan = 'free';
      payload.verified = false;
      payload.suspended = false;
    } else {
      if (!('createdAt' in existingData)) payload.createdAt = serverTimestamp();
      if (!('plan' in existingData)) payload.plan = 'free';
      if (!('verified' in existingData)) payload.verified = false;
      if (!('suspended' in existingData)) payload.suspended = false;
    }

    await setDoc(userRef, payload, { merge: true });
    setUserRole((payload.role as UserRole) || role);
  };

  return (
    <AuthContext.Provider value={{ user, userRole, isAdmin, isSuspended, loading, login, logout, updateRole }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
