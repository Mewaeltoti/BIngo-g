import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Shield, Users, Gamepad2, Settings, DollarSign, Plus, Play, Pause, Square, Hash } from "lucide-react";
import { announceNumber } from "@/lib/sounds";

const Admin = () => {
  const [activeGame, setActiveGame] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [prizePool, setPrizePool] = useState("1000");
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawInterval, setDrawInterval] = useState("5"); // seconds
  const drawingTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const fetchGame = async () => {
      const { data: game } = await supabase
        .from('games')
        .select('*')
        .or('status.eq.active,status.eq.buying')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      
      if (game) setActiveGame(game);
      setLoading(false);
    };
    fetchGame();

    // Subscribe to game changes to keep admin in sync
    const channel = supabase
      .channel('admin_game_sync')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'games' }, (payload) => {
        if (activeGame && payload.new.id === activeGame.id) {
          setActiveGame(payload.new);
        }
      })
      .subscribe();

    return () => {
      if (drawingTimerRef.current) clearInterval(drawingTimerRef.current);
      supabase.removeChannel(channel);
    };
  }, [activeGame?.id]);

  const handleCreateGame = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('games')
        .insert([{ 
          prize_pool: parseInt(prizePool), 
          status: 'buying',
          pattern: 'Full House',
          drawn_numbers: [],
          created_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (error) throw error;
      setActiveGame(data);
      toast.success("New game created! Players can now buy tickets.");
    } catch (error: any) {
      toast.error(error.message || "Failed to create game");
    } finally {
      setLoading(false);
    }
  };

  const handleStartGame = async () => {
    if (!activeGame) return;
    setLoading(true);
    try {
      const { error } = await supabase
        .from('games')
        .update({ status: 'active' })
        .eq('id', activeGame.id);

      if (error) throw error;
      toast.success("Game started! You can now start drawing numbers.");
    } catch (error: any) {
      toast.error(error.message || "Failed to start game");
    } finally {
      setLoading(false);
    }
  };

  const drawNextNumber = async () => {
    if (!activeGame) return;
    
    const currentDrawn = activeGame.drawn_numbers || [];
    if (currentDrawn.length >= 75) {
      setIsDrawing(false);
      if (drawingTimerRef.current) clearInterval(drawingTimerRef.current);
      toast.info("All numbers have been drawn!");
      return;
    }

    // Pick a random number 1-75 not already drawn
    let nextNum;
    do {
      nextNum = Math.floor(Math.random() * 75) + 1;
    } while (currentDrawn.includes(nextNum));

    const newDrawn = [...currentDrawn, nextNum];
    
    try {
      const { error } = await supabase
        .from('games')
        .update({ drawn_numbers: newDrawn })
        .eq('id', activeGame.id);

      if (error) throw error;
      announceNumber(nextNum);
    } catch (error: any) {
      console.error("Error drawing number:", error);
    }
  };

  const toggleDrawing = () => {
    if (isDrawing) {
      if (drawingTimerRef.current) clearInterval(drawingTimerRef.current);
      setIsDrawing(false);
      toast.info("Drawing paused");
    } else {
      setIsDrawing(true);
      toast.success(`Drawing started every ${drawInterval} seconds`);
      // Draw first number immediately
      drawNextNumber();
      drawingTimerRef.current = setInterval(drawNextNumber, parseInt(drawInterval) * 1000);
    }
  };

  const handleEndGame = async () => {
    if (!activeGame) return;
    if (isDrawing) toggleDrawing();
    
    setLoading(true);
    try {
      const { error } = await supabase
        .from('games')
        .update({ status: 'completed' })
        .eq('id', activeGame.id);

      if (error) throw error;
      setActiveGame(null);
      toast.success("Game ended successfully!");
    } catch (error: any) {
      toast.error(error.message || "Failed to end game");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white p-4 md:p-8">
      <header className="flex justify-between items-center mb-12">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-red-500/20 rounded-xl flex items-center justify-center text-red-500">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Admin Dashboard</h1>
            <p className="text-zinc-500 text-sm">Manage games and users</p>
          </div>
        </div>
        <div className="flex gap-4">
          <Button variant="outline" className="border-zinc-800 text-zinc-400 hover:bg-zinc-800 rounded-xl">
            <Settings className="w-4 h-4 mr-2" />
            Settings
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <Card className="bg-zinc-900 border-zinc-800 text-white">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Gamepad2 className="w-5 h-5 text-yellow-500" />
                Game Control
              </CardTitle>
              {activeGame && (
                <span className="bg-green-500/20 text-green-500 px-3 py-1 rounded-full text-xs font-bold">
                  ACTIVE
                </span>
              )}
            </CardHeader>
            <CardContent>
              {activeGame ? (
                <div className="space-y-6">
                  <div className="p-8 bg-zinc-800/30 rounded-3xl border border-zinc-800/50 text-center">
                    <div className="flex justify-center mb-4">
                      <div className={`px-3 py-1 rounded-full text-xs font-bold ${
                        activeGame.status === 'active' ? 'bg-green-500/20 text-green-500' : 'bg-blue-500/20 text-blue-500'
                      }`}>
                        {activeGame.status === 'active' ? 'LIVE' : 'BUYING TICKETS'}
                      </div>
                    </div>
                    <h3 className="text-2xl font-bold mb-2">Game #{activeGame.id.slice(0, 8)}</h3>
                    <p className="text-zinc-500 mb-8">Prize Pool: <span className="text-white font-bold">{activeGame.prize_pool} ETB</span></p>
                    
                    <div className="flex flex-wrap justify-center gap-4">
                      {activeGame.status === 'buying' && (
                        <Button 
                          onClick={handleStartGame}
                          className="bg-green-500 hover:bg-green-600 text-white font-bold px-8 py-6 rounded-xl"
                          disabled={loading}
                        >
                          <Play className="w-4 h-4 mr-2 fill-current" />
                          Start Game
                        </Button>
                      )}

                      {activeGame.status === 'active' && (
                        <Button 
                          onClick={toggleDrawing}
                          className={`${isDrawing ? 'bg-zinc-700' : 'bg-yellow-500'} hover:opacity-90 text-black font-bold px-8 py-6 rounded-xl`}
                          disabled={loading}
                        >
                          {isDrawing ? (
                            <><Pause className="w-4 h-4 mr-2 fill-current" /> Pause Drawing</>
                          ) : (
                            <><Play className="w-4 h-4 mr-2 fill-current" /> Start Drawing</>
                          )}
                        </Button>
                      )}

                      <Button 
                        onClick={handleEndGame}
                        className="bg-red-500 hover:bg-red-600 text-white font-bold px-8 py-6 rounded-xl"
                        disabled={loading}
                      >
                        <Square className="w-4 h-4 mr-2 fill-current" />
                        End Game
                      </Button>
                    </div>
                  </div>

                  {activeGame.status === 'active' && (
                    <div className="p-6 bg-zinc-800/30 rounded-3xl border border-zinc-800/50">
                      <div className="flex items-center justify-between mb-6">
                        <h4 className="font-bold flex items-center gap-2">
                          <Hash className="w-4 h-4 text-yellow-500" />
                          Drawn Numbers ({activeGame.drawn_numbers?.length || 0}/75)
                        </h4>
                        <div className="flex items-center gap-3">
                          <Label htmlFor="interval" className="text-xs text-zinc-500">Interval (sec)</Label>
                          <Input 
                            id="interval"
                            type="number"
                            value={drawInterval}
                            onChange={(e) => setDrawInterval(e.target.value)}
                            className="w-16 h-8 bg-zinc-900 border-zinc-700 text-xs"
                            disabled={isDrawing}
                          />
                        </div>
                      </div>
                      
                      <div className="flex flex-wrap gap-2">
                        {activeGame.drawn_numbers?.slice().reverse().map((num: number, i: number) => (
                          <motion.div
                            key={`${num}-${i}`}
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${
                              i === 0 ? 'bg-yellow-500 text-black ring-4 ring-yellow-500/20' : 'bg-zinc-800 text-zinc-400'
                            }`}
                          >
                            {num}
                          </motion.div>
                        ))}
                        {(!activeGame.drawn_numbers || activeGame.drawn_numbers.length === 0) && (
                          <p className="text-zinc-500 text-sm italic">No numbers drawn yet.</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-8 bg-zinc-800/30 rounded-3xl border border-zinc-800/50">
                  <div className="max-w-xs mx-auto space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="prize-pool">Initial Prize Pool (ETB)</Label>
                      <Input
                        id="prize-pool"
                        type="number"
                        value={prizePool}
                        onChange={(e) => setPrizePool(e.target.value)}
                        className="bg-zinc-800 border-zinc-700 text-white focus:ring-yellow-500"
                      />
                    </div>
                    <Button 
                      onClick={handleCreateGame}
                      className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-bold py-6 rounded-xl"
                      disabled={loading}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Create New Game
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="bg-zinc-900 border-zinc-800 text-white">
              <CardHeader>
                <CardTitle className="text-xs flex items-center gap-2 text-zinc-500 uppercase tracking-wider">
                  <Users className="w-3 h-3" />
                  Total Players
                </CardTitle>
              </CardHeader>
              <CardContent>
                <span className="text-2xl font-bold">5,842</span>
              </CardContent>
            </Card>
            <Card className="bg-zinc-900 border-zinc-800 text-white">
              <CardHeader>
                <CardTitle className="text-xs flex items-center gap-2 text-zinc-500 uppercase tracking-wider">
                  <DollarSign className="w-3 h-3" />
                  Total Revenue
                </CardTitle>
              </CardHeader>
              <CardContent>
                <span className="text-2xl font-bold">124,500 ETB</span>
              </CardContent>
            </Card>
            <Card className="bg-zinc-900 border-zinc-800 text-white">
              <CardHeader>
                <CardTitle className="text-xs flex items-center gap-2 text-zinc-500 uppercase tracking-wider">
                  <Gamepad2 className="w-3 h-3" />
                  Games Today
                </CardTitle>
              </CardHeader>
              <CardContent>
                <span className="text-2xl font-bold">42</span>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="space-y-8">
          <Card className="bg-zinc-900 border-zinc-800 text-white">
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex items-center gap-3 p-3 bg-zinc-800/30 rounded-xl border border-zinc-800/50">
                  <div className="w-8 h-8 rounded-full bg-zinc-700 flex items-center justify-center text-xs">
                    {i}
                  </div>
                  <div>
                    <p className="text-sm font-medium">New user registered</p>
                    <p className="text-xs text-zinc-500">09****1234 • 5 mins ago</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Admin;
