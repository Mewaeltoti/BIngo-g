import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { User, Settings, LogOut, Wallet, Trophy, History } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Profile = () => {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        setUser(session.user);
      }
      setLoading(false);
    };
    fetchUser();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success("Logged out successfully");
    navigate("/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-yellow-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white p-4 md:p-8">
      <header className="flex justify-between items-center mb-12">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-yellow-500 rounded-full flex items-center justify-center text-black font-bold text-2xl">
            {user?.user_metadata?.phone_number?.slice(-2) || 'P'}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">{user?.user_metadata?.phone_number || 'Player'}</h1>
            <p className="text-zinc-500 text-sm">Member since Mar 2026</p>
          </div>
        </div>
        <Button 
          variant="outline" 
          onClick={handleLogout}
          className="border-red-500/50 text-red-500 hover:bg-red-500/10 rounded-xl"
        >
          <LogOut className="w-4 h-4 mr-2" />
          Logout
        </Button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
        <div className="space-y-8">
          <Card className="bg-zinc-900 border-zinc-800 text-white">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-zinc-400" />
                Account Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="display-name">Display Name</Label>
                <Input
                  id="display-name"
                  placeholder="Enter name"
                  className="bg-zinc-800 border-zinc-700 text-white focus:ring-yellow-500"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email (Optional)</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter email"
                  className="bg-zinc-800 border-zinc-700 text-white focus:ring-yellow-500"
                />
              </div>
              <Button className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-bold rounded-xl">
                Save Changes
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="md:col-span-2 space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card className="bg-zinc-900 border-zinc-800 text-white">
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-green-500" />
                  Total Balance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <span className="text-3xl font-bold">250.00 ETB</span>
              </CardContent>
            </Card>
            <Card className="bg-zinc-900 border-zinc-800 text-white">
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-yellow-500" />
                  Total Wins
                </CardTitle>
              </CardHeader>
              <CardContent>
                <span className="text-3xl font-bold">1,500.00 ETB</span>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-zinc-900 border-zinc-800 text-white">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="w-5 h-5 text-blue-500" />
                Game History
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex justify-between items-center p-4 bg-zinc-800/30 rounded-2xl border border-zinc-800/50">
                    <div>
                      <p className="font-bold">Game #8234{i}</p>
                      <p className="text-xs text-zinc-500">Mar 19, 2026 • 8:30 PM</p>
                    </div>
                    <div className="text-right">
                      <p className={`font-bold ${i % 2 === 0 ? 'text-green-500' : 'text-zinc-400'}`}>
                        {i % 2 === 0 ? '+500 ETB' : 'Lost'}
                      </p>
                      <p className="text-xs text-zinc-500">Ticket: 10 ETB</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Profile;
