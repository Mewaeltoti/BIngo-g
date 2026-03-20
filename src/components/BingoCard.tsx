import React, { useState, useEffect } from 'react';
import { cn } from '../lib/utils';

interface BingoCardProps {
  numbers: number[][];
  drawnNumbers: number[];
  isBanned?: boolean;
  isClaimed?: boolean;
  isWinner?: boolean;
  onClaim?: () => void;
  canClaim?: boolean;
}

export const generateBingoNumbers = (): number[][] => {
  const card: number[][] = Array(5).fill(0).map(() => Array(5).fill(0));
  const ranges = [
    [1, 15], [16, 30], [31, 45], [46, 60], [61, 75]
  ];

  for (let col = 0; col < 5; col++) {
    const [min, max] = ranges[col];
    const columnNumbers: number[] = [];
    while (columnNumbers.length < 5) {
      const num = Math.floor(Math.random() * (max - min + 1)) + min;
      if (!columnNumbers.includes(num)) {
        columnNumbers.push(num);
      }
    }
    columnNumbers.sort((a, b) => a - b);
    for (let row = 0; row < 5; row++) {
      card[row][col] = columnNumbers[row];
    }
  }
  card[2][2] = 0; // FREE space
  return card;
};

export const BingoCard: React.FC<BingoCardProps> = ({ 
  numbers, 
  drawnNumbers, 
  isBanned, 
  isClaimed, 
  isWinner,
  onClaim,
  canClaim 
}) => {
  const [marked, setMarked] = useState<boolean[][]>(
    Array(5).fill(0).map(() => Array(5).fill(false))
  );

  useEffect(() => {
    // Auto-mark drawn numbers (optional, but good for UX)
    const newMarked = numbers.map((row, rIdx) => 
      row.map((num, cIdx) => {
        if (num === 0) return true; // FREE space
        return drawnNumbers.includes(num);
      })
    );
    setMarked(newMarked);
  }, [numbers, drawnNumbers]);

  const toggleMark = (r: number, c: number) => {
    if (numbers[r][c] === 0) return;
    const newMarked = [...marked];
    newMarked[r][c] = !newMarked[r][c];
    setMarked(newMarked);
  };

  return (
    <div className="relative p-4 bg-white rounded-2xl shadow-xl border-4 border-indigo-600 max-w-sm mx-auto overflow-hidden">
      {isBanned && (
        <div className="absolute inset-0 z-10 bg-red-600/80 flex items-center justify-center backdrop-blur-sm">
          <span className="text-white text-4xl font-black rotate-[-20deg] border-8 border-white p-4 uppercase">BANNED</span>
        </div>
      )}
      {isWinner && (
        <div className="absolute inset-0 z-10 bg-emerald-500/80 flex items-center justify-center backdrop-blur-sm">
          <span className="text-white text-4xl font-black rotate-[-20deg] border-8 border-white p-4 uppercase">WINNER!</span>
        </div>
      )}
      {isClaimed && !isWinner && !isBanned && (
        <div className="absolute inset-0 z-10 bg-indigo-600/80 flex items-center justify-center backdrop-blur-sm">
          <span className="text-white text-4xl font-black rotate-[-20deg] border-8 border-white p-4 uppercase">CLAIMED</span>
        </div>
      )}

      <div className="grid grid-cols-5 gap-2 mb-4">
        {['B', 'I', 'N', 'G', 'O'].map((letter) => (
          <div key={letter} className="text-center text-3xl font-black text-indigo-600">{letter}</div>
        ))}
        {numbers.map((row, rIdx) => (
          row.map((num, cIdx) => (
            <button
              key={`${rIdx}-${cIdx}`}
              onClick={() => toggleMark(rIdx, cIdx)}
              className={cn(
                "aspect-square flex items-center justify-center text-xl font-bold rounded-lg border-2 transition-all duration-200",
                marked[rIdx][cIdx] 
                  ? "bg-indigo-600 text-white border-indigo-700 scale-95 shadow-inner" 
                  : "bg-indigo-50 text-indigo-900 border-indigo-200 hover:border-indigo-400",
                num === 0 && "bg-indigo-200 text-indigo-900 border-indigo-300"
              )}
            >
              {num === 0 ? "FREE" : num}
            </button>
          ))
        ))}
      </div>

      {onClaim && (
        <button
          onClick={onClaim}
          disabled={!canClaim || isClaimed || isBanned || isWinner}
          className={cn(
            "w-full py-4 rounded-xl font-black text-xl uppercase transition-all shadow-lg",
            canClaim && !isClaimed && !isBanned && !isWinner
              ? "bg-emerald-500 text-white hover:bg-emerald-600 active:scale-95"
              : "bg-gray-200 text-gray-400 cursor-not-allowed"
          )}
        >
          {isWinner ? "Winner!" : isClaimed ? "Claim Pending..." : "Bingo!"}
        </button>
      )}
    </div>
  );
};
