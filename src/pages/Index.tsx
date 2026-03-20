import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const Index = () => {
  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-900 via-purple-900 to-black text-white flex flex-col items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="text-center"
      >
        <h1 className="text-6xl md:text-8xl font-bold mb-4 tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-yellow-400 to-orange-500">
          BINGO ETHIO
        </h1>
        <p className="text-xl md:text-2xl mb-8 text-gray-300 font-light">
          Experience the joy of Bingo in Ethiopia!
        </p>
        <div className="flex flex-col md:flex-row gap-4 justify-center items-center">
          <Link to="/game">
            <Button size="lg" className="bg-yellow-500 hover:bg-yellow-600 text-black font-bold px-8 py-6 text-xl rounded-full transition-all hover:scale-105 shadow-lg shadow-yellow-500/20">
              Play Now
            </Button>
          </Link>
          <div className="flex gap-4">
            <Link to="/login">
              <Button variant="outline" className="border-white/20 hover:bg-white/10 text-white px-6 py-4 rounded-full">
                Login
              </Button>
            </Link>
            <Link to="/signup">
              <Button variant="outline" className="border-white/20 hover:bg-white/10 text-white px-6 py-4 rounded-full">
                Sign Up
              </Button>
            </Link>
          </div>
        </div>
      </motion.div>
      
      <div className="mt-24 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl w-full">
        <div className="bg-white/5 p-6 rounded-2xl border border-white/10 backdrop-blur-sm">
          <h3 className="text-xl font-bold mb-2 text-yellow-400">Real-time Games</h3>
          <p className="text-gray-400">Join live games and compete with players across the country.</p>
        </div>
        <div className="bg-white/5 p-6 rounded-2xl border border-white/10 backdrop-blur-sm">
          <h3 className="text-xl font-bold mb-2 text-yellow-400">Instant Payments</h3>
          <p className="text-gray-400">Fast and secure deposit and withdrawal options.</p>
        </div>
        <div className="bg-white/5 p-6 rounded-2xl border border-white/10 backdrop-blur-sm">
          <h3 className="text-xl font-bold mb-2 text-yellow-400">Big Wins</h3>
          <p className="text-gray-400">Win massive jackpots and daily prizes.</p>
        </div>
      </div>
    </div>
  );
};

export default Index;
