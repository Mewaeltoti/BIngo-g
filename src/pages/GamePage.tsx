import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { Trophy, Users, Clock, Wallet, Hash, CheckCircle2, Shield } from "lucide-react";
import { playMarkSound, announceNumber } from "@/lib/sounds";

const generateBingoCard = () => {
  const card: (number | null)[][] = Array(5).fill(null).map(() => Array(5).fill(null));
  const ranges = [
    [1, 15], [16, 30], [31, 45], [46, 60], [61, 75]
  ];

  for (let col = 0; col < 5; col++) {
    const [min, max] = ranges[col];
    const nums: number[] = [];
    while (nums.length < 5) {
      const n = Math.floor(Math.random() * (max - min + 1)) + min;
      if (!nums.includes(n)) nums.push(n);
    }
    nums.sort((a, b) => a - b);
    for (let row = 0; row < 5; row++) {
      card[row][col] = nums[row];
    }
  }
  card[2][2] = 0; // Free space
  return card;
};

const GamePage = () => {
  const [user, setUser] = useState<any>(null);
  const [balance, setBalance] = useState(0);
  const [activeGame, setActiveGame] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [myTickets, setMyTickets] = useState<any[]>([]);
  const [markedNumbers, setMarkedNumbers] = useState<Set<number>>(new Set([0]));
  const [isAdmin, setIsAdmin] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        setUser(session.user);
        
        // Check if admin
        const { data: roleData } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', session.user.id)
          .eq('role', 'admin')
          .maybeSingle();
        
        const isBootstrapAdmin = session.user.user_metadata?.phone_number === '0914000102';
        setIsAdmin(!!roleData || isBootstrapAdmin);

        const { data: profile } = await supabase
          .from('profiles')
          .select('balance')
          .eq('id', session.user.id)
          .single();
        
        if (profile) setBalance(profile.balance);

        const { data: game } = await supabase
          .from('games')
          .select('*')
          .or('status.eq.active,status.eq.buying')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        
        if (game) {
          setActiveGame(game);
          // Fetch user's tickets for this game
          const { data: tickets } = await supabase
            .from('tickets')
            .select('*')
            .eq('game_id', game.id)
            .eq('user_id', session.user.id);
          
          if (tickets) setMyTickets(tickets);
        }
      }
      setLoading(false);
    };

    fetchData();

    const channel = supabase
      .channel('game_updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'games' }, (payload) => {
        const game = payload.new as any;
        if (game && (game.status === 'active' || game.status === 'buying')) {
          setActiveGame(game);
          // If a new number was drawn, announce it
          if (payload.eventType === 'UPDATE' && game.drawn_numbers?.length > (payload.old as any).drawn_numbers?.length) {
            const lastNum = game.drawn_numbers[game.drawn_numbers.length - 1];
            announceNumber(lastNum);
          }
        } else {
          setActiveGame(null);
          setMyTickets([]);
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleBuyTicket = async () => {
    if (!activeGame || activeGame.status !== 'buying') {
      toast.error("Tickets are not being sold right now.");
      return;
    }
    if (balance < 10) {
      toast.error("Insufficient balance. Please deposit first.");
      return;
    }

    try {
      const newCard = generateBingoCard();
      const { data, error } = await supabase
        .from('tickets')
        .insert([{
          game_id: activeGame.id,
          user_id: user.id,
          numbers: newCard,
          cartela_id: Math.floor(Math.random() * 10000)
        }])
        .select()
        .single();

      if (error) throw error;

      // Update balance
      const { error: balanceError } = await supabase
        .from('profiles')
        .update({ balance: balance - 10 })
        .eq('id', user.id);

      if (balanceError) throw balanceError;

      setBalance(prev => prev - 10);
      setMyTickets(prev => [...prev, data]);
      toast.success("Ticket purchased successfully!");
    } catch (error: any) {
      toast.error(error.message || "Failed to buy ticket");
    }
  };

  const toggleMark = (num: number) => {
    if (num === 0) return; // Free space always marked
    const newMarked = new Set(markedNumbers);
    if (newMarked.has(num)) {
      newMarked.delete(num);
    } else {
      newMarked.add(num);
      playMarkSound();
    }
    setMarkedNumbers(newMarked);
  };

  const checkBingo = () => {
    toast.info("Checking for Bingo...");
    // Logic for validation would go here
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-yellow-500"></div>
      </div>
    );
  }

  const lastDrawn = activeGame?.drawn_numbers?.[activeGame.drawn_numbers.length - 1];

  return (
    <div className="min-h-screen bg-zinc-950 text-white p-4 md:p-8">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-yellow-500">Bingo Ethio</h1>
          <p className="text-zinc-500 text-sm">Welcome, {user?.user_metadata?.phone_number || 'Player'}</p>
        </div>
        <div className="flex items-center gap-4">
          {isAdmin && (
            <Button 
              onClick={() => navigate("/admin")}
              variant="outline"
              className="border-red-500/50 text-red-500 hover:bg-red-500/10 rounded-full"
            >
              <Shield className="w-4 h-4 mr-2" />
              Admin
            </Button>
          )}
          <div className="bg-zinc-900 px-4 py-2 rounded-full border border-zinc-800 flex items-center gap-2">
            <Wallet className="w-4 h-4 text-yellow-500" />
            <span className="font-bold">{balance} ETB</span>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <Card className="bg-zinc-900 border-zinc-800 text-white overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between border-b border-zinc-800 bg-zinc-900/50">
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-yellow-500" />
                {activeGame?.status === 'active' ? 'Game in Progress' : 'Waiting for Players'}
              </CardTitle>
              {activeGame && (
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                  activeGame.status === 'active' ? 'bg-green-500/20 text-green-500 animate-pulse' : 'bg-blue-500/20 text-blue-500'
                }`}>
                  {activeGame.status === 'active' ? 'LIVE' : 'BUYING'}
                </span>
              )}
            </CardHeader>
            <CardContent className="p-0">
              {activeGame ? (
                <div className="grid grid-cols-1 md:grid-cols-2">
                  <div className="p-8 border-r border-zinc-800 text-center flex flex-col justify-center">
                    <p className="text-zinc-500 text-sm uppercase tracking-widest mb-2">Current Prize</p>
                    <h2 className="text-5xl font-black text-white mb-6">{activeGame.prize_pool} <span className="text-lg text-zinc-500">ETB</span></h2>
                    
                    {activeGame.status === 'buying' ? (
                      <Button 
                        onClick={handleBuyTicket}
                        className="bg-yellow-500 hover:bg-yellow-600 text-black font-bold h-16 text-xl rounded-2xl shadow-xl shadow-yellow-500/20"
                      >
                        Buy Ticket (10 ETB)
                      </Button>
                    ) : (
                      <div className="space-y-4">
                        <p className="text-zinc-500 text-sm">Last Number Drawn</p>
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={lastDrawn}
                            initial={{ scale: 0.5, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            className="w-24 h-24 bg-yellow-500 rounded-full flex items-center justify-center mx-auto shadow-2xl shadow-yellow-500/40"
                          >
                            <span className="text-4xl font-black text-black">{lastDrawn || '--'}</span>
                          </motion.div>
                        </AnimatePresence>
                      </div>
                    )}
                  </div>
                  
                  <div className="p-6 bg-zinc-950/50">
                    <h4 className="text-xs font-bold text-zinc-500 uppercase mb-4 flex items-center gap-2">
                      <Hash className="w-3 h-3" />
                      Drawn Numbers
                    </h4>
                    <div className="grid grid-cols-10 gap-1">
                      {Array.from({ length: 75 }, (_, i) => i + 1).map(num => (
                        <div 
                          key={num}
                          className={`aspect-square rounded-md flex items-center justify-center text-[10px] font-bold transition-all duration-300 ${
                            activeGame.drawn_numbers?.includes(num)
                              ? 'bg-yellow-500 text-black scale-110 shadow-lg shadow-yellow-500/20'
                              : 'bg-zinc-800 text-zinc-600 opacity-30'
                          }`}
                        >
                          {num}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-20 text-zinc-500">
                  <Clock className="w-12 h-12 mx-auto mb-4 opacity-20" />
                  <p className="text-xl font-bold">No active game</p>
                  <p className="text-sm mt-2">The admin will start a new round soon!</p>
                </div>
              )}
            </CardContent>
          </Card>

          {myTickets.length > 0 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-green-500" />
                  Your Cartelas ({myTickets.length})
                </h3>
                {activeGame?.status === 'active' && (
                  <Button 
                    onClick={checkBingo}
                    className="bg-green-500 hover:bg-green-600 text-white font-bold rounded-xl"
                  >
                    BINGO!
                  </Button>
                )}
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {myTickets.map((ticket, tIdx) => (
                  <Card key={ticket.id} className="bg-zinc-900 border-zinc-800 overflow-hidden">
                    <CardHeader className="bg-zinc-800/50 py-3 px-4 flex flex-row justify-between items-center">
                      <span className="text-xs font-bold text-zinc-400">CARTELA #{ticket.cartela_id}</span>
                      <div className="flex gap-1">
                        {['B', 'I', 'N', 'G', 'O'].map(l => (
                          <span key={l} className="w-6 h-6 flex items-center justify-center bg-zinc-700 rounded text-[10px] font-black text-white">{l}</span>
                        ))}
                      </div>
                    </CardHeader>
                    <CardContent className="p-4">
                      <div className="grid grid-cols-5 gap-2">
                        {ticket.numbers.map((row: any, rIdx: number) => (
                          row.map((num: number, cIdx: number) => (
                            <button
                              key={`${rIdx}-${cIdx}`}
                              onClick={() => toggleMark(num)}
                              disabled={activeGame?.status !== 'active'}
                              className={`aspect-square rounded-xl flex items-center justify-center text-sm font-bold transition-all relative overflow-hidden ${
                                num === 0 
                                  ? 'bg-yellow-500/20 text-yellow-500 border border-yellow-500/30' 
                                  : markedNumbers.has(num)
                                    ? 'bg-yellow-500 text-black shadow-lg shadow-yellow-500/30 scale-95'
                                    : 'bg-zinc-800 text-white hover:bg-zinc-700'
                              }`}
                            >
                              {num === 0 ? 'FREE' : num}
                              {activeGame?.drawn_numbers?.includes(num) && !markedNumbers.has(num) && (
                                <div className="absolute inset-0 bg-yellow-500/10 animate-pulse border-2 border-yellow-500/50 rounded-xl" />
                              )}
                            </button>
                          ))
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="bg-zinc-900 border-zinc-800 text-white">
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-500" />
                  Players Online
                </CardTitle>
              </CardHeader>
              <CardContent>
                <span className="text-2xl font-bold">1,248</span>
              </CardContent>
            </Card>
            <Card className="bg-zinc-900 border-zinc-800 text-white">
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-yellow-500" />
                  Today's Winners
                </CardTitle>
              </CardHeader>
              <CardContent>
                <span className="text-2xl font-bold">156</span>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="space-y-8">
          <Card className="bg-zinc-900 border-zinc-800 text-white">
            <CardHeader>
              <CardTitle>Recent Winners</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex justify-between items-center p-3 bg-zinc-800/50 rounded-xl border border-zinc-700/50">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-yellow-500/20 rounded-full flex items-center justify-center text-yellow-500 font-bold text-xs">
                      {i}
                    </div>
                    <div>
                      <p className="text-sm font-medium">09****5678</p>
                      <p className="text-xs text-zinc-500">2 mins ago</p>
                    </div>
                  </div>
                  <span className="text-green-500 font-bold">+500 ETB</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default GamePage;
