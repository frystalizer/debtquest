const { useState, useEffect } = React;

const INITIAL_DEBT = 300000000; 
const MILESTONE_STEP = 100000000;
const START_YEAR = 2026;
const START_MONTH = 6; // July (0-indexed)
const START_DAY = 15;

const TOAST_MESSAGES = [
  "🎉 Great work!",
  "💪 Keep going!",
  "🏠 One step closer.",
  "🔥 Streak continues!",
  "🚀 Nice progress!",
  "📈 You're getting there!"
];

function App() {
  const [monthlySalary, setMonthlySalary] = useState(() => {
    const saved = localStorage.getItem("debt_tracker_monthly_salary");
    return saved ? parseFloat(saved) : 76000000;
  });
  
  const [salaryInput, setSalaryInput] = useState(monthlySalary.toLocaleString("vi-VN"));

  const [checkedKeys, setCheckedKeys] = useState(() => {
    const saved = localStorage.getItem("debt_tracker_checked_keys");
    if (saved) {
      try { return new Set(JSON.parse(saved)); } catch (e) {}
    }
    return new Set([15, 16, 17, 20, 21, 22, 23, 24].map(d => `2026-07-${String(d).padStart(2, '0')}`));
  });

  const [currentYear, setCurrentYear] = useState(2026);
  const [currentMonth, setCurrentMonth] = useState(6);
  const [toast, setToast] = useState(null);
  const [animatingTile, setAnimatingTile] = useState(null);

  useEffect(() => {
    localStorage.setItem("debt_tracker_monthly_salary", monthlySalary);
  }, [monthlySalary]);

  useEffect(() => {
    localStorage.setItem("debt_tracker_checked_keys", JSON.stringify(Array.from(checkedKeys)));
  }, [checkedKeys]);

  const formatDateKey = (y, m, d) => {
    const month = String(m + 1).padStart(2, '0');
    const day = String(d).padStart(2, '0');
    return `${y}-${month}-${day}`;
  };

  const getWorkdaysInMonth = (year, month) => {
    const totalDays = new Date(year, month + 1, 0).getDate();
    let workdays = 0;
    for (let day = 1; day <= totalDays; day++) {
      const dayOfWeek = new Date(year, month, day).getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) workdays++;
    }
    return workdays;
  };

  const getDailyRateForMonth = (year, month) => {
    const workdays = getWorkdaysInMonth(year, month);
    return workdays > 0 ? monthlySalary / workdays : 0;
  };

  const calculateTotalEarned = () => {
    let total = 0;
    checkedKeys.forEach(key => {
      const [y, m] = key.split('-').map(Number);
      total += getDailyRateForMonth(y, m - 1);
    });
    return total;
  };

  const getLatestCheckedDate = () => {
    if (checkedKeys.size === 0) return new Date(2026, 6, 24);
    const sorted = Array.from(checkedKeys).sort();
    const latestKey = sorted[sorted.length - 1];
    const [y, m, d] = latestKey.split('-').map(Number);
    return new Date(y, m - 1, d);
  };

  const calculateStreak = () => {
    let streak = 0;
    let checkDate = getLatestCheckedDate();

    while (true) {
      const isWeekend = checkDate.getDay() === 0 || checkDate.getDay() === 6;
      const year = checkDate.getFullYear();
      const month = checkDate.getMonth();
      const day = checkDate.getDate();

      if (year < START_YEAR || (year === START_YEAR && month === START_MONTH && day < START_DAY)) {
        break;
      }

      if (!isWeekend) {
        const dateKey = formatDateKey(year, month, day);
        if (checkedKeys.has(dateKey)) {
          streak++;
        } else if (streak > 0) {
          break;
        }
      }

      checkDate.setDate(checkDate.getDate() - 1);
    }
    return streak;
  };

  const projectWorkdaysAhead = (remainingTarget) => {
    if (remainingTarget <= 0) return { dateString: "Achieved! 🎉", workdaysCount: 0 };
    let currentDate = getLatestCheckedDate();
    let accumulated = 0;
    let workdays = 0;

    while (accumulated < remainingTarget) {
      currentDate.setDate(currentDate.getDate() + 1);
      const dayOfWeek = currentDate.getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        accumulated += getDailyRateForMonth(currentDate.getFullYear(), currentDate.getMonth());
        workdays++;
      }
    }

    return {
      dateString: currentDate.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
      workdaysCount: workdays
    };
  };

  const totalEarned = calculateTotalEarned();
  const remainingDebt = Math.max(0, INITIAL_DEBT - totalEarned);
  const progressPercent = Math.min(100, Math.round((totalEarned / INITIAL_DEBT) * 100));

  const nextMilestoneTarget = remainingDebt <= 0 ? 0 : Math.max(0, Math.floor((remainingDebt - 1) / MILESTONE_STEP) * MILESTONE_STEP);
  const debtToMilestone = Math.max(0, remainingDebt - nextMilestoneTarget);
  const milestoneProjection = projectWorkdaysAhead(debtToMilestone);
  const totalProjection = projectWorkdaysAhead(remainingDebt);

  const handleTileClick = (dateKey) => {
    const newChecked = new Set(checkedKeys);

    if (newChecked.has(dateKey)) {
      newChecked.delete(dateKey);
      setToast(null);
    } else {
      newChecked.add(dateKey);
      setAnimatingTile(dateKey);

      // Trigger Confetti Celebration
      if (window.confetti) {
        window.confetti({
          particleCount: 30,
          spread: 60,
          origin: { y: 0.85 }
        });
      }

      const dailyRate = getDailyRateForMonth(currentYear, currentMonth);
      const earnedM = (dailyRate / 1000000).toFixed(2);
      const randomMsg = TOAST_MESSAGES[Math.floor(Math.random() * TOAST_MESSAGES.length)];
      
      setToast({
        amount: earnedM,
        msg: randomMsg,
        workdaysLeft: totalProjection.workdaysCount
      });

      setTimeout(() => setAnimatingTile(null), 250);
    }

    setCheckedKeys(newChecked);
  };

  const handleApplySalary = () => {
    const parsed = parseFloat(salaryInput.replace(/[^0-9]/g, "")) || 0;
    setMonthlySalary(parsed);
    setSalaryInput(parsed.toLocaleString("vi-VN"));
  };

  const monthDate = new Date(currentYear, currentMonth, 1);
  const monthName = monthDate.toLocaleString('en-US', { month: 'long' });
  const totalDays = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayIndex = monthDate.getDay();
  const padding = (firstDayIndex + 6) % 7;
  const today = new Date();
  const dailyRate = getDailyRateForMonth(currentYear, currentMonth);

  return (
    <div className="w-full max-w-[380px] bg-[#1e293b] border border-[#334155] rounded-2xl p-5 shadow-2xl overflow-hidden relative">
      
      {/* Toast Popup */}
      {toast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 bg-[#1e293b] border border-[#334155] rounded-xl p-3 px-5 shadow-2xl z-50 text-center animate-bounce">
          <div className="text-lg font-black text-white">+{toast.amount}M</div>
          <div className="text-xs font-semibold text-slate-300">{toast.msg}</div>
          <div className="text-[11px] text-[#f97316] font-bold mt-1">{toast.workdaysLeft} workdays left</div>
        </div>
      )}

      <div className="text-lg font-bold mb-5 flex items-center gap-2">
        🏠 <span>DebtQuest</span>
      </div>

      {/* Hero Metric: Remaining Debt */}
      <div className="mb-5">
        <div className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold mb-1">
          Remaining Debt
        </div>
        <div className="text-5xl font-black text-slate-50 tracking-tight">
          {(remainingDebt / 1000000).toFixed(1)}M
        </div>
        <div className="text-xs text-slate-400 font-semibold mt-1">
          {Math.round(remainingDebt).toLocaleString("vi-VN")} VND
        </div>
      </div>

      {/* Progress Bar */}
      <div className="relative bg-[#334155] h-[22px] rounded-full overflow-hidden mb-5 flex items-center">
        <div 
          className="bg-blue-600 h-full transition-all duration-300 rounded-full"
          style={{ width: `${progressPercent}%` }}
        />
        <span className="absolute w-full text-center text-xs font-extrabold text-white drop-shadow z-10 pointer-events-none">
          {progressPercent}%
        </span>
      </div>

      {/* Milestone Target */}
      <div className="bg-blue-500/10 border-l-4 border-blue-500 p-3 rounded-r-lg mb-5">
        <div className="text-[11px] text-slate-400 uppercase font-semibold">Next Milestone</div>
        <div className="font-bold text-base text-slate-100">
          ⬇ {nextMilestoneTarget.toLocaleString("vi-VN")} VND
        </div>
        <div className="text-xs text-slate-400 mt-0.5">Target: {milestoneProjection.dateString}</div>
        <div className="text-xs text-blue-400 font-semibold mt-0.5">{milestoneProjection.workdaysCount} workdays left</div>
      </div>

      {/* Calendar Grid */}
      <div className="mb-5">
        <div className="text-[11px] text-slate-400 uppercase font-semibold mb-2">Workday Tracker</div>
        <div className="bg-black/25 border border-[#334155] rounded-xl p-2.5">
          <div className="flex items-center justify-between mb-3 px-1">
            <button 
              disabled={currentYear === START_YEAR && currentMonth === START_MONTH}
              onClick={() => {
                if (currentMonth === 0) { setCurrentMonth(11); setCurrentYear(c => c - 1); }
                else setCurrentMonth(c => c - 1);
              }}
              className="bg-slate-700 hover:bg-blue-600 disabled:opacity-30 disabled:hover:bg-slate-700 w-7 h-7 rounded-md font-bold text-xs"
            >
              &lt;
            </button>
            <div className="text-center">
              <div className="font-bold text-xs">{monthName} {currentYear}</div>
              <div className="text-[10px] text-slate-400">
                {(dailyRate / 1000000).toFixed(1)}M/day ({getWorkdaysInMonth(currentYear, currentMonth)} days)
              </div>
            </div>
            <button 
              onClick={() => {
                if (currentMonth === 11) { setCurrentMonth(0); setCurrentYear(c => c + 1); }
                else setCurrentMonth(c => c + 1);
              }}
              className="bg-slate-700 hover:bg-blue-600 w-7 h-7 rounded-md font-bold text-xs"
            >
              &gt;
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map(d => (
              <span key={d} className="text-[10px] text-slate-400 font-bold">{d}</span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: padding }).map((_, i) => (
              <div key={`pad-${i}`} />
            ))}

            {Array.from({ length: totalDays }).map((_, i) => {
              const day = i + 1;
              const dayDate = new Date(currentYear, currentMonth, day);
              const isWeekend = dayDate.getDay() === 0 || dayDate.getDay() === 6;
              const isBeforeStart = currentYear === START_YEAR && currentMonth === START_MONTH && day < START_DAY;
              const isDisabled = isBeforeStart || isWeekend;

              const isToday = currentYear === today.getFullYear() && currentMonth === today.getMonth() && day === today.getDate();
              const dateKey = formatDateKey(currentYear, currentMonth, day);
              const isChecked = checkedKeys.has(dateKey);
              const isAnimating = animatingTile === dateKey;

              if (isDisabled) {
                return (
                  <div key={day} className="aspect-square flex items-center justify-center bg-slate-900/50 border border-dashed border-white/5 rounded text-[11px] text-slate-600 cursor-not-allowed">
                    {day}
                  </div>
                );
              }

              return (
                <button
                  key={day}
                  onClick={() => handleTileClick(dateKey)}
                  className={`aspect-square flex flex-col items-center justify-center rounded transition-all duration-200 select-none relative
                    ${isToday ? 'border-2 border-white shadow-[0_0_12px_rgba(255,255,255,0.8)] z-10' : ''}
                    ${isChecked ? 'bg-blue-600 text-white border border-blue-400 shadow-[0_0_8px_rgba(37,99,235,0.6)]' : 'bg-slate-900 hover:bg-slate-800 text-slate-400 border border-slate-800'}
                    ${isAnimating ? 'scale-125' : 'scale-100'}
                  `}
                >
                  <span className="text-[11px] font-bold leading-none">{day}</span>
                  {isChecked && <span className="text-[9px] font-black leading-none mt-0.5">✓</span>}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 gap-3 border-t border-[#334155] pt-4 mb-4">
        <div>
          <div className="text-[11px] text-slate-400 uppercase font-semibold">Total Earned</div>
          <div className="font-bold text-sm">{(totalEarned / 1000000).toFixed(2)}M</div>
        </div>
        <div>
          <div className="text-[11px] text-slate-400 uppercase font-semibold">Current Streak</div>
          <div className="font-bold text-sm text-[#f97316] flex items-center gap-1">
            <span className="fire-emoji">🔥</span> {calculateStreak()} workdays
          </div>
        </div>
      </div>

      {/* Collapsible Earnings Settings */}
      <details className="bg-black/20 border border-[#334155] rounded-lg mb-4 overflow-hidden">
        <summary className="p-2.5 px-3.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider cursor-pointer flex justify-between items-center select-none">
          <span>Monthly Net Earnings</span>
          <span className="chevron text-sm transition-transform duration-200">›</span>
        </summary>
        <div className="p-3 pt-0 flex gap-2">
          <div className="flex items-center bg-black/25 border border-[#334155] rounded-lg px-2.5 py-1.5 flex-1 min-w-0">
            <input 
              type="text" 
              value={salaryInput} 
              onChange={(e) => setSalaryInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleApplySalary()}
              className="bg-transparent border-none text-white font-bold text-sm w-full outline-none"
            />
            <span className="text-xs text-slate-400 font-semibold ml-1">VND</span>
          </div>
          <button 
            onClick={handleApplySalary}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-3 rounded-lg transition-colors"
          >
            Apply
          </button>
        </div>
      </details>

      {/* Projected Debt-Free Date */}
      <div>
        <div className="text-[11px] text-slate-400 uppercase font-semibold">Projected Debt-Free Date</div>
        <div className="font-bold text-sm text-slate-100">{totalProjection.dateString}</div>
        <div className="text-xs text-slate-400 mt-0.5">{totalProjection.workdaysCount} total workdays remaining</div>
      </div>

    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
