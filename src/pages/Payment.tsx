import * as React from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Wallet, ArrowUpCircle, ArrowDownCircle, CreditCard, Smartphone } from "lucide-react";

const Payment = () => {
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [method, setMethod] = useState("telebirr");

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      // Logic for deposit would go here
      toast.success(`Deposit of ${amount} ETB via ${method} initiated!`);
    } catch (error: any) {
      toast.error("Failed to initiate deposit");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white p-4 md:p-8">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-yellow-500">Payments</h1>
          <p className="text-zinc-500 text-sm">Manage your balance</p>
        </div>
        <div className="bg-zinc-900 px-4 py-2 rounded-full border border-zinc-800 flex items-center gap-2">
          <Wallet className="w-4 h-4 text-yellow-500" />
          <span className="font-bold">250 ETB</span>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-5xl mx-auto">
        <Card className="bg-zinc-900 border-zinc-800 text-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ArrowUpCircle className="w-5 h-5 text-green-500" />
              Deposit Funds
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleDeposit} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setMethod("telebirr")}
                  className={`p-4 rounded-2xl border flex flex-col items-center gap-2 transition-all ${
                    method === "telebirr" 
                      ? "bg-blue-500/10 border-blue-500 text-blue-500" 
                      : "bg-zinc-800 border-zinc-700 text-zinc-400 hover:border-zinc-600"
                  }`}
                >
                  <Smartphone className="w-8 h-8" />
                  <span className="font-bold text-xs">Telebirr</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMethod("cbebirr")}
                  className={`p-4 rounded-2xl border flex flex-col items-center gap-2 transition-all ${
                    method === "cbebirr" 
                      ? "bg-purple-500/10 border-purple-500 text-purple-500" 
                      : "bg-zinc-800 border-zinc-700 text-zinc-400 hover:border-zinc-600"
                  }`}
                >
                  <CreditCard className="w-8 h-8" />
                  <span className="font-bold text-xs">CBE Birr</span>
                </button>
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">Amount (ETB)</Label>
                <Input
                  id="amount"
                  type="number"
                  placeholder="Enter amount"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="bg-zinc-800 border-zinc-700 text-white focus:ring-yellow-500 py-6 text-xl font-bold"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[50, 100, 500].map((val) => (
                  <Button
                    key={val}
                    type="button"
                    variant="outline"
                    onClick={() => setAmount(val.toString())}
                    className="border-zinc-700 hover:bg-zinc-800 text-white"
                  >
                    {val} ETB
                  </Button>
                ))}
              </div>

              <Button
                type="submit"
                className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-bold py-8 rounded-2xl text-xl shadow-lg shadow-yellow-500/20"
                disabled={loading}
              >
                {loading ? "Processing..." : `Deposit with ${method === 'telebirr' ? 'Telebirr' : 'CBE Birr'}`}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800 text-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ArrowDownCircle className="w-5 h-5 text-red-500" />
              Withdraw Funds
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="p-6 bg-zinc-800/50 rounded-2xl border border-zinc-700/50 text-center">
              <p className="text-zinc-400 text-sm mb-2">Available for withdrawal</p>
              <h3 className="text-4xl font-bold text-white">250.00 ETB</h3>
            </div>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="withdraw-amount">Withdrawal Amount</Label>
                <Input
                  id="withdraw-amount"
                  type="number"
                  placeholder="Min 100 ETB"
                  className="bg-zinc-800 border-zinc-700 text-white focus:ring-yellow-500"
                />
              </div>
              <Button className="w-full bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-6 rounded-xl border border-zinc-700">
                Withdraw Now
              </Button>
            </div>

            <div className="pt-4 border-t border-zinc-800">
              <h4 className="text-sm font-bold mb-4 text-zinc-400">Recent Transactions</h4>
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex justify-between items-center p-3 bg-zinc-800/30 rounded-xl border border-zinc-800/50">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs ${i % 2 === 0 ? 'bg-green-500/20 text-green-500' : 'bg-red-500/20 text-red-500'}`}>
                        {i % 2 === 0 ? '+' : '-'}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{i % 2 === 0 ? 'Deposit' : 'Withdrawal'}</p>
                        <p className="text-xs text-zinc-500">Mar 20, 2026</p>
                      </div>
                    </div>
                    <span className={`font-bold ${i % 2 === 0 ? 'text-green-500' : 'text-red-500'}`}>
                      {i % 2 === 0 ? '+100' : '-50'} ETB
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Payment;
