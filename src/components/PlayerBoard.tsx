import React, { useState, useEffect } from 'react';
import { db, auth, Game, GameStatus, Cartela, Claim, Profile, handleFirestoreError, OperationType } from '../firebase';
import { doc, onSnapshot, collection, query, where, addDoc, serverTimestamp, updateDoc, getDoc, setDoc } from 'firebase/firestore';
import { BingoCard, generateBingoNumbers } from './BingoCard';
import { toast } from 'sonner';
import { Wallet, ShoppingCart, Trophy, AlertCircle, Clock, Hash } from 'lucide-react';
import { cn } from '../lib/utils';

export const PlayerBoard: React.FC = () => {
  const [game, setGame] = useState<Game | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [cartelas, setCartelas] = useState<Cartela[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!auth.currentUser) return;

    const unsubGame = onSnapshot(doc(db, 'games', 'current'), (snapshot) => {
      setGame(snapshot.data() as Game);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'games/current');
    });

    const unsubProfile = onSnapshot(doc(db, 'profiles', auth.currentUser.uid), (snapshot) => {
      setProfile(snapshot.data() as Profile);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `profiles/${auth.currentUser?.uid}`);
    });

    const q = query(collection(db, 'cartelas'), where('user_id', '==', auth.currentUser.uid));
    const unsubCartelas = onSnapshot(q, (snapshot) => {
      const newCartelas = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Cartela));
      setCartelas(newCartelas);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'cartelas');
    });

    return () => {
      unsubGame();
      unsubProfile();
      unsubCartelas();
    };
  }, []);

  const buyCartela = async () => {
    if (!auth.currentUser || !game || game.status !== GameStatus.BUYING) return;
    if ((profile?.balance || 0) < 100) {
      toast.error('Insufficient balance! You need 100 coins.');
      return;
    }

    setLoading(true);
    try {
      const numbers = generateBingoNumbers();
      await addDoc(collection(db, 'cartelas'), {
        user_id: auth.currentUser.uid,
        game_id: 'current',
        numbers,
        isBanned: false,
        isClaimed: false,
        createdAt: serverTimestamp()
      });

      await updateDoc(doc(db, 'profiles', auth.currentUser.uid), {
        balance: (profile?.balance || 0) - 100
      });

      toast.success('Cartela purchased! Good luck.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'cartelas');
    } finally {
      setLoading(false);
    }
  };

  const claimBingo = async (cartelaId: string) => {
    if (!auth.currentUser || !game || game.status !== GameStatus.DRAWING) return;

    setLoading(true);
    try {
      await addDoc(collection(db, 'claims'), {
        user_id: auth.currentUser.uid,
        cartela_id: cartelaId,
        game_id: 'current',
        isValid: null,
        createdAt: serverTimestamp()
      });

      await updateDoc(doc(db, 'cartelas', cartelaId), { isClaimed: true });
      toast.info('Claim submitted! Waiting for verification...');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'claims');
    } finally {
      setLoading(false);
    }
  };

  const lastNumber = game?.drawnNumbers?.[game.drawnNumbers.length - 1];

  return (
    <div className="max-w-6xl mx-auto p-4 space-y-8">
      {/* Header Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-6 bg-white rounded-3xl shadow-lg border-2 border-indigo-100 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-indigo-100 rounded-2xl">
              <Wallet className="w-8 h-8 text-indigo-600" />
            </div>
            <div>
              <p className="text-sm font-bold text-gray-500 uppercase">Your Balance</p>
              <p className="text-3xl font-black text-indigo-600">{profile?.balance || 0} <span className="text-sm">COINS</span></p>
            </div>
          </div>
        </div>

        <div className="p-6 bg-white rounded-3xl shadow-lg border-2 border-amber-100 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-amber-100 rounded-2xl">
              <Trophy className="w-8 h-8 text-amber-600" />
            </div>
            <div>
              <p className="text-sm font-bold text-gray-500 uppercase">Prize Pool</p>
              <p className="text-3xl font-black text-amber-600">{game?.prizeAmount || 0} <span className="text-sm">COINS</span></p>
            </div>
          </div>
        </div>

        <div className="p-6 bg-indigo-600 rounded-3xl shadow-lg border-2 border-indigo-500 flex items-center justify-between text-white">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-indigo-500 rounded-2xl">
              <Hash className="w-8 h-8 text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-indigo-200 uppercase">Last Number</p>
              <p className="text-5xl font-black">{lastNumber || '--'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Game Status Banner */}
      <div className={cn(
        "p-6 rounded-3xl border-4 flex flex-col md:flex-row items-center justify-between gap-6 transition-all duration-500",
        game?.status === GameStatus.BUYING ? "bg-emerald-50 border-emerald-200" :
        game?.status === GameStatus.DRAWING ? "bg-indigo-50 border-indigo-200" :
        game?.status === GameStatus.WON ? "bg-amber-50 border-amber-200" : "bg-gray-50 border-gray-200"
      )}>
        <div className="flex items-center gap-6">
          <div className={cn(
            "p-4 rounded-2xl",
            game?.status === GameStatus.BUYING ? "bg-emerald-500" :
            game?.status === GameStatus.DRAWING ? "bg-indigo-500" :
            game?.status === GameStatus.WON ? "bg-amber-500" : "bg-gray-500"
          )}>
            {game?.status === GameStatus.BUYING ? <ShoppingCart className="w-10 h-10 text-white" /> :
             game?.status === GameStatus.DRAWING ? <Clock className="w-10 h-10 text-white animate-spin-slow" /> :
             game?.status === GameStatus.WON ? <Trophy className="w-10 h-10 text-white" /> : <AlertCircle className="w-10 h-10 text-white" />}
          </div>
          <div>
            <h2 className="text-3xl font-black uppercase tracking-tight text-gray-900">
              {game?.status === GameStatus.BUYING ? "Tickets are ON SALE!" :
               game?.status === GameStatus.DRAWING ? "Game in Progress..." :
               game?.status === GameStatus.WON ? "We have a WINNER!" : "Waiting for next game..."}
            </h2>
            <p className="text-gray-500 font-bold">
              {game?.status === GameStatus.BUYING ? "Buy your cartelas now to join the round." :
               game?.status === GameStatus.DRAWING ? "Watch the numbers and mark your card." :
               game?.status === GameStatus.WON ? `Winner ID: ${game.winnerId?.slice(0, 8)}...` : "The admin will start a new game soon."}
            </p>
          </div>
        </div>

        {game?.status === GameStatus.BUYING && (
          <button
            onClick={buyCartela}
            disabled={loading}
            className="px-12 py-5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl font-black text-2xl uppercase shadow-xl shadow-emerald-500/30 transition-all active:scale-95"
          >
            Buy Cartela (100)
          </button>
        )}
      </div>

      {/* Player's Cartelas */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-2xl font-black uppercase tracking-tight text-gray-900">Your Cartelas ({cartelas.length})</h3>
        </div>
        
        {cartelas.length === 0 ? (
          <div className="p-12 bg-gray-50 rounded-3xl border-4 border-dashed border-gray-200 text-center">
            <p className="text-gray-400 font-bold text-xl">You don't have any cartelas for this game.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {cartelas.map(cartela => (
              <BingoCard
                key={cartela.id}
                numbers={cartela.numbers}
                drawnNumbers={game?.drawnNumbers || []}
                isBanned={cartela.isBanned}
                isClaimed={cartela.isClaimed}
                isWinner={game?.winnerId === auth.currentUser?.uid && game?.status === GameStatus.WON}
                onClaim={() => claimBingo(cartela.id)}
                canClaim={game?.status === GameStatus.DRAWING}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
