import React, { useState, useEffect, useRef } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend 
} from 'recharts';
import { INITIAL_STATS, INITIAL_POLICIES, INITIAL_YEAR, MAX_YEARS, THRESHOLDS } from './constants';
import { GameStats, PolicyState, TurnHistory, SimulationResponse } from './types';
import { generateTurnNarrative } from './services/geminiService';
import { StatCard } from './components/StatCard';
import { Controls } from './components/Controls';

const App: React.FC = () => {
  const [year, setYear] = useState(INITIAL_YEAR);
  const [stats, setStats] = useState<GameStats>(INITIAL_STATS);
  const [policies, setPolicies] = useState<PolicyState>(INITIAL_POLICIES);
  const [history, setHistory] = useState<TurnHistory[]>([
    { year: INITIAL_YEAR, stats: INITIAL_STATS, event: "Pelantikan Menteri Baru" }
  ]);
  const [loading, setLoading] = useState(false);
  const [narrative, setNarrative] = useState<SimulationResponse | null>(null);
  const [gameOver, setGameOver] = useState<boolean>(false);
  const [gameResult, setGameResult] = useState<'win' | 'lose' | null>(null);

  const endRef = useRef<HTMLDivElement>(null);

  const handlePolicyChange = (key: keyof PolicyState, value: number) => {
    setPolicies(prev => ({ ...prev, [key]: value }));
  };

  const calculateEconomicImpact = (currentStats: GameStats, currentPolicies: PolicyState): GameStats => {
    // Simplified Logic Engine (Deterministic)
    
    // 1. Calculate Revenue Factor (Higher Taxes = More Revenue but less growth)
    const totalTaxBurden = (currentPolicies.taxIncome + currentPolicies.taxCorporate) / 2;
    
    // 2. Calculate Spending Factor (Higher Spending = Growth but Inflation)
    const totalSpending = (
      currentPolicies.spendingHealth + 
      currentPolicies.spendingEducation + 
      currentPolicies.spendingInfrastructure + 
      currentPolicies.spendingDefense
    ) / 4;

    // 3. Logic: Growth
    // Growth driven by Infrastructure & Education, hindered by high corporate tax
    const growthDriver = (currentPolicies.spendingInfrastructure * 0.05) + (currentPolicies.spendingEducation * 0.03);
    const taxDrag = (currentPolicies.taxCorporate * 0.12);
    let newGrowth = 3.0 + growthDriver - taxDrag;
    newGrowth += (Math.random() * 1 - 0.5); // Random volatility
    newGrowth = Math.max(-5, Math.min(12, newGrowth)); // Cap

    // 4. Logic: Inflation
    // Driven by high growth and high spending
    const spendingInflation = totalSpending * 0.04;
    let newInflation = 1.5 + (newGrowth > 5 ? (newGrowth - 5) * 0.5 : 0) + spendingInflation;
    if (currentPolicies.taxIncome > 25) newInflation -= 1.0; // High income tax cools demand
    newInflation = Math.max(0, newInflation);

    // 5. Logic: Budget & Debt
    // Simplified budget calculation
    // Revenue scale approx 2000, Spending scale approx 2000
    const revenue = totalTaxBurden * 80; 
    const expense = totalSpending * 25; 
    const balance = revenue - expense; // Surplus or Deficit
    
    // Debt change based on balance relative to GDP (simplified logic)
    const deficitPercentage = -(balance / 3000) * 100; // Arbitrary GDP divisor for game balance
    let newDebt = currentStats.debtToGdp + deficitPercentage;
    // Growth helps reduce debt ratio
    newDebt -= (newGrowth * 0.5);
    newDebt = Math.max(0, newDebt);

    // 6. Logic: Public Satisfaction
    // Likes: Health spending, Education spending, Low Taxes, Low Inflation, High Growth
    let satisfactionChange = 0;
    satisfactionChange += (currentPolicies.spendingHealth - 50) * 0.2;
    satisfactionChange += (currentPolicies.spendingEducation - 50) * 0.1;
    satisfactionChange -= (currentPolicies.taxIncome - 15) * 0.5; // Hate taxes
    satisfactionChange -= (newInflation - 4) * 2; // Hate inflation > 4%
    satisfactionChange += (newGrowth - 4) * 1.5; // Love growth > 4%

    let newSatisfaction = currentStats.publicSatisfaction + satisfactionChange;
    newSatisfaction = Math.max(0, Math.min(100, newSatisfaction));

    return {
      gdpGrowth: newGrowth,
      inflation: newInflation,
      debtToGdp: newDebt,
      publicSatisfaction: newSatisfaction,
      budgetBalance: balance
    };
  };

  const checkGameEndCondition = (s: GameStats, currentYear: number) => {
    if (s.debtToGdp > THRESHOLDS.LOSE_DEBT) return { over: true, result: 'lose' as const, reason: "Negara bangkrut! Utang terlalu tinggi." };
    if (s.publicSatisfaction < THRESHOLDS.LOSE_SATISFACTION) return { over: true, result: 'lose' as const, reason: "Rakyat memberontak! Kepuasan publik terlalu rendah." };
    if (s.inflation > THRESHOLDS.LOSE_INFLATION) return { over: true, result: 'lose' as const, reason: "Hiperinflasi! Mata uang tidak berharga." };
    
    const yearsPlayed = currentYear - INITIAL_YEAR;
    if (yearsPlayed >= MAX_YEARS) return { over: true, result: 'win' as const, reason: "Selamat! Anda berhasil menyelesaikan masa jabatan dengan stabil." };

    return { over: false, result: null, reason: "" };
  };

  const handleNextTurn = async () => {
    if (loading || gameOver) return;
    setLoading(true);

    // 1. Calculate Math
    const newStats = calculateEconomicImpact(stats, policies);
    const newYear = year + 1;

    // 2. Call AI for Narrative
    const narrativeResult = await generateTurnNarrative(newYear, stats, newStats, policies);
    setNarrative(narrativeResult);

    // 3. Update State
    setStats(newStats);
    setYear(newYear);
    setHistory(prev => [...prev, { year: newYear, stats: newStats, event: narrativeResult.headline }]);

    // 4. Check Win/Lose
    const status = checkGameEndCondition(newStats, newYear);
    if (status.over) {
      setGameOver(true);
      setGameResult(status.result);
    }
    
    setLoading(false);
    
    // Scroll to bottom to see new updates
    setTimeout(() => {
        endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const getTrend = (current: number, prev: number) => {
    if (Math.abs(current - prev) < 0.1) return 'neutral';
    return current > prev ? 'up' : 'down';
  };

  const prevStats = history.length > 1 ? history[history.length - 2].stats : stats;

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-gray-800">
      {/* Header */}
      <header className="bg-blue-900 text-white p-4 shadow-lg sticky top-0 z-20">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-yellow-500 rounded-full flex items-center justify-center font-bold text-blue-900 border-2 border-white">
              RI
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">SIMULASI MENTERI KEUANGAN</h1>
              <p className="text-xs text-blue-200">Kementerian Keuangan Virtual • Tahun Anggaran {year}</p>
            </div>
          </div>
          <div className="text-right">
             <span className="bg-blue-800 px-3 py-1 rounded-full text-sm font-mono border border-blue-700">
                Sisa Masa Jabatan: {MAX_YEARS - (year - INITIAL_YEAR)} Tahun
             </span>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 pb-24">
        
        {/* Top KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <StatCard 
            label="Pertumbuhan Ekonomi" 
            value={stats.gdpGrowth} 
            unit="%" 
            trend={getTrend(stats.gdpGrowth, prevStats.gdpGrowth)}
            isGood={true}
            colorClass="border-l-4 border-l-blue-500"
          />
          <StatCard 
            label="Inflasi" 
            value={stats.inflation} 
            unit="%" 
            trend={getTrend(stats.inflation, prevStats.inflation)}
            isGood={false}
            colorClass="border-l-4 border-l-orange-500"
          />
          <StatCard 
            label="Rasio Utang" 
            value={stats.debtToGdp} 
            unit="%" 
            trend={getTrend(stats.debtToGdp, prevStats.debtToGdp)}
            isGood={false}
            colorClass="border-l-4 border-l-red-500"
          />
          <StatCard 
            label="Kepuasan Publik" 
            value={stats.publicSatisfaction} 
            unit="%" 
            trend={getTrend(stats.publicSatisfaction, prevStats.publicSatisfaction)}
            isGood={true}
            colorClass="border-l-4 border-l-green-500"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left Column: Controls */}
          <div className="lg:col-span-1">
            <Controls policies={policies} onChange={handlePolicyChange} disabled={loading || gameOver} />
          </div>

          {/* Right Column: Data & Narrative */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* AI Narrative Section */}
            {narrative && (
              <div className="bg-white rounded-xl shadow-md overflow-hidden border border-indigo-100">
                <div className="bg-indigo-50 p-3 border-b border-indigo-100 flex items-center">
                    <span className="mr-2">📰</span>
                    <h3 className="font-bold text-indigo-900 text-sm">Laporan Berita Nasional {year}</h3>
                </div>
                <div className="p-5">
                  <h2 className="text-xl md:text-2xl font-serif font-bold text-gray-900 mb-3 leading-tight">
                    "{narrative.headline}"
                  </h2>
                  <div className="flex flex-col md:flex-row gap-4">
                    <div className="flex-1 bg-gray-50 p-3 rounded-lg border border-gray-100">
                        <p className="text-xs font-bold text-gray-500 mb-1 uppercase">Suara Rakyat</p>
                        <p className="text-sm italic text-gray-700">"{narrative.publicReaction}"</p>
                    </div>
                    <div className="flex-1 bg-blue-50 p-3 rounded-lg border border-blue-100">
                        <p className="text-xs font-bold text-blue-500 mb-1 uppercase">Analisis Staf Ahli</p>
                        <p className="text-sm font-medium text-blue-800">{narrative.advisorAnalysis}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Charts */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
              <h3 className="text-sm font-bold text-gray-500 uppercase mb-4">Tren Ekonomi Historis</h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={history}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                    <XAxis dataKey="year" stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip 
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                        itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                    />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}/>
                    <Line type="monotone" dataKey="stats.gdpGrowth" name="GDP Growth" stroke="#3b82f6" strokeWidth={2} dot={{ r: 4 }} />
                    <Line type="monotone" dataKey="stats.inflation" name="Inflasi" stroke="#f97316" strokeWidth={2} dot={{ r: 4 }} />
                    <Line type="monotone" dataKey="stats.publicSatisfaction" name="Kepuasan" stroke="#22c55e" strokeWidth={2} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
            
            {/* Game Over Modal / Status */}
            {gameOver && (
                <div className="bg-gray-900 text-white p-6 rounded-xl shadow-2xl border-2 border-white animate-fade-in text-center">
                    <h2 className="text-3xl font-bold mb-2">
                        {gameResult === 'win' ? '🎉 Misi Sukses!' : '💀 Misi Gagal!'}
                    </h2>
                    <p className="text-lg text-gray-300 mb-6">
                         {gameResult === 'win' 
                            ? "Anda berhasil menjaga stabilitas ekonomi hingga akhir masa jabatan." 
                            : "Ekonomi negara hancur di bawah kepemimpinan Anda."}
                    </p>
                    <button 
                        onClick={() => window.location.reload()}
                        className="bg-white text-gray-900 px-6 py-2 rounded-full font-bold hover:bg-gray-200 transition"
                    >
                        Main Ulang
                    </button>
                </div>
            )}

             <div ref={endRef} />
          </div>
        </div>
      </main>

      {/* Sticky Action Footer */}
      {!gameOver && (
          <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 z-30 shadow-lg-up">
            <div className="max-w-6xl mx-auto flex justify-between items-center">
                <div className="hidden md:block">
                     <p className="text-xs text-gray-500">
                        Balance Anggaran: 
                        <span className={`font-bold ml-1 ${stats.budgetBalance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {stats.budgetBalance >= 0 ? '+' : ''}{stats.budgetBalance.toFixed(0)} Triliun
                        </span>
                     </p>
                </div>
                <button
                    onClick={handleNextTurn}
                    disabled={loading}
                    className={`w-full md:w-auto px-8 py-3 rounded-lg font-bold text-lg shadow-lg transform transition active:scale-95 flex items-center justify-center
                        ${loading 
                            ? 'bg-gray-400 cursor-not-allowed' 
                            : 'bg-blue-600 hover:bg-blue-700 text-white'
                        }`}
                >
                    {loading ? (
                        <>
                            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Menganalisis Ekonomi...
                        </>
                    ) : (
                        `Jalankan Tahun Anggaran ${year}`
                    )}
                </button>
            </div>
          </div>
      )}
    </div>
  );
};

export default App;
