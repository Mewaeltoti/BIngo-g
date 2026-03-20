import React, { useState, useEffect } from 'react';
import { auth, db, Profile, handleFirestoreError, OperationType, testConnection, googleProvider } from './firebase';
import { signInAnonymously, onAuthStateChanged, User, signInWithPopup, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { AdminPanel } from './components/AdminPanel';
import { PlayerBoard } from './components/PlayerBoard';
import { Toaster, toast } from 'sonner';
import { Shield, User as UserIcon, Gamepad2, Loader2, LogOut, LogIn } from 'lucide-react';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdminView, setIsAdminView] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    testConnection();

    const unsubAuth = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        setAuthError(null);
        await ensureProfile(currentUser);
      } else {
        setUser(null);
        setProfile(null);
        try {
          await signInAnonymously(auth);
        } catch (error: any) {
          console.error('Auth error:', error);
          if (error.code === 'auth/admin-restricted-operation') {
            setAuthError('Anonymous sign-in is disabled. Please sign in with Google.');
          }
          setLoading(false);
        }
      }
    });

    return () => unsubAuth();
  }, []);

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      await signInWithPopup(auth, googleProvider);
    } catch (error: any) {
      toast.error('Login failed: ' + error.message);
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setIsAdminView(false);
    } catch (error: any) {
      toast.error('Logout failed');
    }
  };

  const ensureProfile = async (currentUser: User) => {
    try {
      const profileRef = doc(db, 'profiles', currentUser.uid);
      const profileSnap = await getDoc(profileRef);

      if (!profileSnap.exists()) {
        const newProfile: Profile = {
          balance: 1000, // Starting balance
          role: currentUser.email === 'mewaelwerede@gmail.com' ? 'admin' : 'player'
        };
        await setDoc(profileRef, newProfile);
        setProfile(newProfile);
      } else {
        setProfile(profileSnap.data() as Profile);
      }

      // Listen for profile changes
      onSnapshot(profileRef, (snapshot) => {
        setProfile(snapshot.data() as Profile);
      }, (error) => {
        handleFirestoreError(error, OperationType.GET, `profiles/${currentUser.uid}`);
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `profiles/${currentUser.uid}`);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-6">
        <Loader2 className="w-16 h-16 text-indigo-600 animate-spin" />
        <p className="text-xl font-black text-indigo-900 uppercase tracking-widest animate-pulse">Initializing Bingo...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="p-6 bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-md w-full space-y-8">
          <div className="flex flex-col items-center gap-4">
            <div className="p-4 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-600/20">
              <Gamepad2 className="w-12 h-12 text-white" />
            </div>
            <h1 className="text-3xl font-black uppercase tracking-tighter text-indigo-900">Real-Time Bingo</h1>
            <p className="text-slate-500 font-medium">Join the ultimate real-time bingo experience!</p>
          </div>

          {authError && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-700 text-sm font-medium">
              {authError}
            </div>
          )}

          <div className="space-y-4">
            <button
              onClick={handleGoogleLogin}
              className="w-full flex items-center justify-center gap-3 py-4 bg-white border-2 border-slate-200 hover:border-indigo-600 hover:bg-indigo-50 rounded-2xl font-bold text-slate-700 transition-all active:scale-95"
            >
              <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-6 h-6" />
              Sign in with Google
            </button>
            <p className="text-xs text-slate-400 font-medium italic">
              * Google Login is required as Anonymous access is currently restricted in this project.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const isAdmin = profile?.role === 'admin' || user?.email === 'mewaelwerede@gmail.com';

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 selection:bg-indigo-100 selection:text-indigo-900">
      <Toaster position="top-right" richColors closeButton />
      
      {/* Navigation Bar */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-slate-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-xl shadow-lg shadow-indigo-600/20">
              <Gamepad2 className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-2xl font-black uppercase tracking-tighter text-indigo-900">Real-Time Bingo</h1>
          </div>

          <div className="flex items-center gap-4">
            {isAdmin && (
              <button
                onClick={() => setIsAdminView(!isAdminView)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all ${
                  isAdminView 
                    ? 'bg-red-500 text-white shadow-lg shadow-red-500/30' 
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Shield className="w-4 h-4" />
                {isAdminView ? 'Exit Admin' : 'Admin Panel'}
              </button>
            )}
            <div className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl font-bold border border-indigo-100">
              <UserIcon className="w-4 h-4" />
              <span className="text-sm">{user?.displayName || user?.email || user?.uid.slice(0, 8)}</span>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-red-500 transition-colors"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-12 px-6">
        {isAdminView && isAdmin ? (
          <AdminPanel />
        ) : (
          <PlayerBoard />
        )}
      </main>

      <footer className="py-12 border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 text-center text-slate-400 font-bold uppercase tracking-widest text-sm">
          &copy; 2026 Real-Time Bingo &bull; Built with Firebase & React
        </div>
      </footer>
    </div>
  );
};

export default App;
