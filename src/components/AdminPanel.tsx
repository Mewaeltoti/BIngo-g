import React, { useState, useEffect } from 'react';
import { db, Game, GameStatus, Claim, Cartela, handleFirestoreError, OperationType } from '../firebase';
import { doc, updateDoc, onSnapshot, collection, query, where, getDocs, setDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { toast } from 'sonner';
import { Play, Pause, RefreshCw, Trophy, Users, ShieldCheck, Hash } from 'lucide-react';
import confetti from 'canvas-confetti';

export const AdminPanel: React.FC = () => {
  const [game, setGame] = useState<Game | null>(null);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const unsubGame = onSnapshot(doc(db, 'games', 'current'), (snapshot) => {
      setGame(snapshot.data() as Game);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'games/current');
    });

    const q = query(collection(db, 'claims'), where('isValid', '==', null));
    const unsubClaims = onSnapshot(q, (snapshot) => {
      const newClaims = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Claim));
      setClaims(newClaims);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'claims');
    });

    return () => {
      unsubGame();
      unsubClaims();
    };
  }, []);

  const updateGame = async (updates: Partial<Game>) => {
    setLoading(true);
    try {
      await updateDoc(doc(db, 'games', 'current'), updates);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'games/current');
    } finally {
      setLoading(false);
    }
  };

  const startNewGame = async () => {
    setLoading(true);
    try {
      await setDoc(doc(db, 'games', 'current'), {
        status: GameStatus.BUYING,
        drawnNumbers: [],
        prizeAmount: 1000,
        autoDraw: false,
        drawSpeed: 5,
        startedAt: serverTimestamp()
      });
      toast.success('New game started! Players can now buy cartelas.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'games/current');
    } finally {
      setLoading(false);
    }
  };

  const startDrawing = () => updateGame({ status: GameStatus.DRAWING, autoDraw: true });
  const stopDrawing = () => updateGame({ status: GameStatus.DRAWING, autoDraw: false });

  const verifyClaim = async (claim: Claim) => {
    setLoading(true);
    try {
      const cartelaSnap = await getDoc(doc(db, 'cartelas', claim.cartela_id));
      if (!cartelaSnap.exists()) {
        toast.error('Cartela not found!');
        return;
      }
      const cartela = cartelaSnap.data() as Cartela;
      const drawnNumbers = game?.drawnNumbers || [];

      const isValid = checkBingo(cartela.numbers, drawnNumbers);

      if (isValid) {
        await updateDoc(doc(db, 'claims', claim.id), { isValid: true });
        await updateDoc(doc(db, 'games', 'current'), { 
          status: GameStatus.WON, 
          winnerId: claim.user_id,
          autoDraw: false 
        });
        await updateDoc(doc(db, 'cartelas', claim.cartela_id), { isWinner: true });
        confetti();
        toast.success('WINNER DETECTED! Game over.');
      } else {
        await updateDoc(doc(db, 'claims', claim.id), { isValid: false });
        await updateDoc(doc(db, 'cartelas', claim.cartela_id), { isBanned: true });
        toast.error('Invalid claim! Cartela banned.');
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `claims/${claim.id}`);
    } finally {
      setLoading(false);
    }
  };

  const checkBingo = (numbers: number[][], drawn: number[]): boolean => {
    const isMarked = (num: number) => num === 0 || drawn.includes(num);

    // Check Rows
    for (let r = 0; r < 5; r++) {
      if (numbers[r].every(isMarked)) return true;
    }

    // Check Columns
    for (let c = 0; c < 5; c++) {
      let colMarked = true;
      for (let r = 0; r < 5; r++) {
        if (!isMarked(numbers[r][c])) {
          colMarked = false;
          break;
        }
      }
      if (colMarked) return true;
    }

    // Check Diagonals
    let diag1 = true;
    let diag2 = true;
    for (let i = 0; i < 5; i++) {
      if (!isMarked(numbers[i][i])) diag1 = false;
      if (!isMarked(numbers[i][4 - i])) diag2 = false;
    }
    if (diag1 || diag2) return true;

    return false;
  };

  // Simulation of Cloud Function drawing numbers
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (game?.status === GameStatus.DRAWING && game.autoDraw) {
      interval = setInterval(async () => {
        const currentDrawn = game.drawnNumbers || [];
        if (currentDrawn.length >= 75) {
          clearInterval(interval);
          return;
        }

        let nextNum;
        do {
          nextNum = Math.floor(Math.random() * 75) + 1;
        } while (currentDrawn.includes(nextNum));

        await updateDoc(doc(db, 'games', 'current'), {
          drawnNumbers: [...currentDrawn, nextNum]
        });
      }, (game.drawSpeed || 5) * 1000);
    }
    return () => clearInterval(interval);
  }, [game?.status, game?.autoDraw, game?.drawnNumbers, game?.drawSpeed]);

  return (
    <div className="p-6 bg-slate-900 text-white rounded-3xl shadow-2xl space-y-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-8 h-8 text-indigo-400" />
          <h2 className="text-3xl font-black uppercase tracking-tighter">Admin Control</h2>
        </div>
        <div className="px-4 py-2 bg-slate-800 rounded-full text-sm font-bold border border-slate-700">
          Status: <span className="text-indigo-400 uppercase">{game?.status || 'Unknown'}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 bg-slate-800 rounded-2xl border border-slate-700 space-y-4">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-indigo-400" />
            Game Actions
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={startNewGame}
              disabled={loading}
              className="flex items-center justify-center gap-2 p-4 bg-indigo-600 hover:bg-indigo-700 rounded-xl font-bold transition-all active:scale-95"
            >
              <RefreshCw className="w-5 h-5" />
              New Game
            </button>
            {game?.status === GameStatus.BUYING && (
              <button
                onClick={() => updateGame({ status: GameStatus.DRAWING })}
                disabled={loading}
                className="flex items-center justify-center gap-2 p-4 bg-emerald-600 hover:bg-emerald-700 rounded-xl font-bold transition-all active:scale-95"
              >
                <Play className="w-5 h-5" />
                Start Drawing
              </button>
            )}
            {game?.status === GameStatus.DRAWING && (
              <button
                onClick={game.autoDraw ? stopDrawing : startDrawing}
                disabled={loading}
                className={`flex items-center justify-center gap-2 p-4 rounded-xl font-bold transition-all active:scale-95 ${
                  game.autoDraw ? 'bg-amber-600 hover:bg-amber-700' : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {game.autoDraw ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                {game.autoDraw ? 'Pause Draw' : 'Resume Draw'}
              </button>
            )}
          </div>
        </div>

        <div className="p-6 bg-slate-800 rounded-2xl border border-slate-700 space-y-4">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            Pending Claims
          </h3>
          <div className="space-y-3 max-h-48 overflow-y-auto pr-2">
            {claims.length === 0 ? (
              <p className="text-slate-500 italic text-center py-4">No pending claims</p>
            ) : (
              claims.map(claim => (
                <div key={claim.id} className="flex items-center justify-between p-3 bg-slate-700 rounded-xl border border-slate-600">
                  <div className="text-sm">
                    <p className="font-bold">User: {claim.user_id.slice(0, 6)}...</p>
                    <p className="text-slate-400">Card: {claim.cartela_id.slice(0, 6)}...</p>
                  </div>
                  <button
                    onClick={() => verifyClaim(claim)}
                    disabled={loading}
                    className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 rounded-lg font-bold text-sm transition-all active:scale-95"
                  >
                    Verify
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="p-6 bg-slate-800 rounded-2xl border border-slate-700 space-y-4">
        <h3 className="text-xl font-bold flex items-center gap-2">
          <Hash className="w-5 h-5 text-indigo-400" />
          Drawn Numbers ({game?.drawnNumbers?.length || 0}/75)
        </h3>
        <div className="flex flex-wrap gap-2">
          {game?.drawnNumbers?.map((num, i) => (
            <div 
              key={i} 
              className={`w-10 h-10 flex items-center justify-center rounded-full font-black text-lg transition-all ${
                i === game.drawnNumbers.length - 1 ? 'bg-indigo-500 text-white scale-125 shadow-lg shadow-indigo-500/50' : 'bg-slate-700 text-slate-300'
              }`}
            >
              {num}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const Gamepad2 = (props: any) => (
  <svg
    {...props}
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <line x1="6" x2="10" y1="12" y2="12" />
    <line x1="8" x2="8" y1="10" y2="14" />
    <line x1="15" x2="15.01" y1="13" y2="13" />
    <line x1="18" x2="18.01" y1="11" y2="11" />
    <rect width="20" height="12" x="2" y="6" rx="2" />
  </svg>
);
