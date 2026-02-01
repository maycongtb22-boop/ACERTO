
import React, { useState, useEffect, useMemo } from 'react';
import { Note, Employee, EMPLOYEE_CONFIG } from './types';
import { getDailyInsights } from './services/geminiService';
import EmployeeBadge from './components/EmployeeBadge';

// --- Icons (Inline SVG) ---
const ChevronLeft = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>;
const ChevronRight = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>;
const PlusIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5v14"/></svg>;
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>;
const SparklesIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-purple-500"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>;

const ABMLogo = () => (
  <div className="flex items-center gap-4 bg-black px-4 py-2 rounded-xl shadow-lg">
    <div className="relative w-16 h-10">
      {/* Truck Silhouette Representation */}
      <svg viewBox="0 0 100 45" className="w-full h-full text-white fill-current">
        <path d="M10,35 L15,35 L15,32 L40,32 L40,15 L70,15 L70,32 L85,32 L85,35 L90,35 L90,28 L75,15 L45,15 L45,25 L10,25 Z" />
        <circle cx="25" cy="38" r="4" />
        <circle cx="55" cy="38" r="4" />
        <circle cx="65" cy="38" r="4" />
        <rect x="42" y="17" width="2" height="15" />
        <rect x="12" y="27" width="30" height="2" />
      </svg>
    </div>
    <div className="flex flex-col">
      <span className="text-white font-black text-2xl tracking-tighter leading-none">ABM</span>
      <span className="text-white text-[7px] font-bold tracking-[0.15em] uppercase leading-none mt-1">TRANSPORTES E LOGÍSTICA</span>
    </div>
  </div>
);

// --- Holiday Utility ---
const getEaster = (year: number): Date => {
  const f = Math.floor,
    G = year % 19,
    C = f(year / 100),
    H = (C - f(C / 4) - f((8 * C + 13) / 25) + 19 * G + 15) % 30,
    I = H - f(H / 28) * (1 - f(28 / H) * f(21 / G)),
    J = (year + f(year / 4) + I + 2 - C + f(C / 4)) % 7,
    L = I - J,
    month = 3 + f((L + 40) / 44),
    day = L + 28 - 31 * f(month / 4);
  return new Date(year, month - 1, day);
};

const formatDate = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getBrazilianHolidays = (year: number): Record<string, string> => {
  const holidays: Record<string, string> = {
    [`${year}-01-01`]: "Confraternização Universal",
    [`${year}-04-21`]: "Tiradentes",
    [`${year}-05-01`]: "Dia do Trabalho",
    [`${year}-09-07`]: "Independência do Brasil",
    [`${year}-10-12`]: "Nossa Senhora Aparecida",
    [`${year}-11-02`]: "Finados",
    [`${year}-11-15`]: "Proclamação da República",
    [`${year}-11-20`]: "Dia da Consciência Negra",
    [`${year}-12-25`]: "Natal",
  };

  const easter = getEaster(year);
  
  const carnivalMon = new Date(easter);
  carnivalMon.setDate(easter.getDate() - 48);
  holidays[formatDate(carnivalMon)] = "Carnaval (Segunda)";

  const carnivalTue = new Date(easter);
  carnivalTue.setDate(easter.getDate() - 47);
  holidays[formatDate(carnivalTue)] = "Carnaval (Terça)";

  const ashWed = new Date(easter);
  ashWed.setDate(easter.getDate() - 46);
  holidays[formatDate(ashWed)] = "Quarta-feira de Cinzas";

  const passion = new Date(easter);
  passion.setDate(easter.getDate() - 2);
  holidays[formatDate(passion)] = "Sexta-feira Santa";

  const corpus = new Date(easter);
  corpus.setDate(easter.getDate() + 60);
  holidays[formatDate(corpus)] = "Corpus Christi";

  return holidays;
};

const App: React.FC = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [notes, setNotes] = useState<Note[]>(() => {
    const saved = localStorage.getItem('equipe-control-notes');
    return saved ? JSON.parse(saved) : [];
  });
  const [selectedDay, setSelectedDay] = useState<string | null>(new Date().toISOString().split('T')[0]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filter, setFilter] = useState<Employee | null>(null);
  const [aiInsight, setAiInsight] = useState<string>('');
  const [loadingAi, setLoadingAi] = useState(false);

  const [newNoteText, setNewNoteText] = useState('');
  const [newNoteEmployee, setNewNoteEmployee] = useState<Employee>('Nadson');
  const [newNotePriority, setNewNotePriority] = useState<Note['priority']>('medium');

  useEffect(() => {
    localStorage.setItem('equipe-control-notes', JSON.stringify(notes));
  }, [notes]);

  const monthName = currentDate.toLocaleString('pt-BR', { month: 'long', year: 'numeric' });
  const currentYearHolidays = useMemo(() => getBrazilianHolidays(currentDate.getFullYear()), [currentDate]);

  const calendarDays = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    const days = [];
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    for (let i = firstDayOfMonth - 1; i >= 0; i--) {
      const d = new Date(year, month - 1, daysInPrevMonth - i);
      days.push({ date: d, isCurrentMonth: false });
    }
    for (let i = 1; i <= daysInMonth; i++) {
      const d = new Date(year, month, i);
      days.push({ date: d, isCurrentMonth: true });
    }
    const remainingDays = 42 - days.length;
    for (let i = 1; i <= remainingDays; i++) {
      const d = new Date(year, month + 1, i);
      days.push({ date: d, isCurrentMonth: false });
    }
    return days;
  }, [currentDate]);

  const changeMonth = (offset: number) => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + offset, 1));
  };

  const addNote = () => {
    if (!newNoteText.trim() || !selectedDay) return;
    const newNote: Note = {
      id: Math.random().toString(36).substr(2, 9),
      employee: newNoteEmployee,
      text: newNoteText,
      date: selectedDay,
      priority: newNotePriority,
      createdAt: Date.now()
    };
    setNotes([...notes, newNote]);
    setNewNoteText('');
    setIsModalOpen(false);
  };

  const deleteNote = (id: string) => {
    setNotes(notes.filter(n => n.id !== id));
  };

  const dayNotes = notes.filter(n => n.date === selectedDay && (!filter || n.employee === filter));

  const generateAiInsight = async () => {
    if (!selectedDay) return;
    setLoadingAi(true);
    const notesToAnalyze = notes.filter(n => n.date === selectedDay);
    const insight = await getDailyInsights(notesToAnalyze, selectedDay);
    setAiInsight(insight);
    setLoadingAi(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b px-6 py-4 flex items-center justify-between sticky top-0 z-20 shadow-sm">
        <div className="flex items-center gap-6">
          <ABMLogo />
          <div className="hidden md:flex items-center bg-slate-100 rounded-xl p-1 gap-1">
            {(['Nadson', 'Renilson', 'Andre'] as const).map((emp) => (
              <button
                key={emp}
                onClick={() => setFilter(filter === emp ? null : emp)}
                className={`px-4 py-2 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all ${
                  filter === emp 
                    ? 'bg-white text-blue-600 shadow-sm' 
                    : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                {emp}
              </button>
            ))}
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <button onClick={() => changeMonth(-1)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <ChevronLeft />
          </button>
          <h2 className="text-lg font-black uppercase tracking-tighter min-w-[200px] text-center text-slate-800">{monthName}</h2>
          <button onClick={() => changeMonth(1)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <ChevronRight />
          </button>
          <button 
            onClick={() => {
              setCurrentDate(new Date());
              setSelectedDay(new Date().toISOString().split('T')[0]);
            }}
            className="ml-4 px-4 py-2 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-100"
          >
            HOJE
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col lg:flex-row p-4 md:p-6 gap-6 max-w-[2400px] mx-auto w-full">
        {/* Calendar Grid */}
        <div className="flex-[4] bg-white rounded-3xl shadow-md border border-slate-200 overflow-hidden flex flex-col">
          <div className="grid grid-cols-7 border-b bg-slate-50/80">
            {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(day => (
              <div key={day} className="py-3 text-center text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-r last:border-r-0">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 flex-1">
            {calendarDays.map((day, idx) => {
              const dStr = formatDate(day.date);
              const isSelected = selectedDay === dStr;
              const isToday = formatDate(new Date()) === dStr;
              const currentDayNotes = notes.filter(n => n.date === dStr);
              const holidayName = currentYearHolidays[dStr];

              return (
                <div 
                  key={idx}
                  onClick={() => setSelectedDay(dStr)}
                  className={`min-h-[100px] md:min-h-[120px] lg:min-h-[140px] border-b border-r last:border-r-0 p-2 transition-all cursor-pointer relative group flex flex-col ${
                    day.isCurrentMonth ? (holidayName ? 'bg-red-50/20' : 'bg-white') : 'bg-slate-50/40 text-slate-300'
                  } ${isSelected ? 'bg-blue-50/30 ring-4 ring-blue-500/20 ring-inset z-10' : 'hover:bg-slate-50'}`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className={`text-sm font-black rounded-lg w-7 h-7 flex items-center justify-center transition-all ${
                      isToday ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : isSelected ? 'text-blue-600' : (holidayName ? 'text-red-500' : 'text-slate-600')
                    }`}>
                      {day.date.getDate()}
                    </span>
                    <div className="flex flex-col items-end gap-1">
                      {holidayName && (
                        <span className="text-[7px] font-black text-red-500 uppercase tracking-tighter bg-red-100/50 px-1 py-0.5 rounded leading-none">
                          Feriado
                        </span>
                      )}
                      {currentDayNotes.length > 0 && (
                        <div className="flex -space-x-1">
                          {Array.from(new Set(currentDayNotes.map(n => n.employee))).map(emp => (
                             <div key={emp as string} className={`w-2.5 h-2.5 rounded-full border border-white ${EMPLOYEE_CONFIG[emp as Employee].bg}`} title={emp as string}></div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex flex-col gap-1 flex-1 overflow-hidden">
                    {holidayName && (
                      <div className="text-[8px] font-black text-red-400 uppercase truncate mb-1">
                        {holidayName}
                      </div>
                    )}
                    {currentDayNotes.slice(0, holidayName ? 3 : 4).map((note) => (
                      <div 
                        key={note.id} 
                        className={`text-[9px] lg:text-[10px] font-bold leading-tight px-2 py-1 rounded-md border shadow-sm truncate animate-in fade-in duration-300 ${EMPLOYEE_CONFIG[note.employee].bg} ${EMPLOYEE_CONFIG[note.employee].text} ${EMPLOYEE_CONFIG[note.employee].border}`}
                        title={`${note.employee}: ${note.text}`}
                      >
                        {note.text}
                      </div>
                    ))}
                    {currentDayNotes.length > (holidayName ? 3 : 4) && (
                      <div className="text-[9px] text-slate-400 font-bold pl-1 mt-auto pb-0.5">
                        + {currentDayNotes.length - (holidayName ? 3 : 4)} registros
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sidebar */}
        <div className="flex-1 min-w-[340px] max-w-lg flex flex-col gap-6">
          <div className="bg-white rounded-3xl shadow-md border border-slate-200 p-8 flex flex-col h-full min-h-[600px]">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h3 className="text-xl font-black text-slate-900 leading-tight">
                  {selectedDay ? new Date(selectedDay + 'T00:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', weekday: 'long' }) : 'Selecione um dia'}
                </h3>
                <div className="flex flex-col gap-1 mt-1">
                  <p className="text-[10px] text-blue-600 font-black tracking-[0.2em] uppercase opacity-70">ABM TRANSPORTES E LOGÍSTICA</p>
                  {selectedDay && currentYearHolidays[selectedDay] && (
                    <span className="text-[10px] font-black text-red-500 uppercase flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-red-500"></span>
                      {currentYearHolidays[selectedDay]}
                    </span>
                  )}
                </div>
              </div>
              <button 
                onClick={() => setIsModalOpen(true)}
                className="w-12 h-12 bg-blue-600 text-white rounded-2xl flex items-center justify-center hover:bg-blue-700 transition-all shadow-xl shadow-blue-200 active:scale-90"
              >
                <PlusIcon />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
              {dayNotes.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-24 text-slate-400 opacity-30">
                  <svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="mb-4"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>
                  <p className="text-sm font-black tracking-widest uppercase text-center">Nenhum registro</p>
                </div>
              ) : (
                dayNotes.map((note) => (
                  <div 
                    key={note.id} 
                    className="group border border-slate-100 rounded-3xl p-5 hover:border-blue-200 transition-all bg-slate-50/30"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <EmployeeBadge employee={note.employee} size="sm" />
                      <button 
                        onClick={() => deleteNote(note.id)}
                        className="p-1.5 text-slate-300 hover:text-red-500 transition-all opacity-0 group-hover:opacity-100"
                      >
                        <TrashIcon />
                      </button>
                    </div>
                    <p className="text-sm text-slate-800 leading-relaxed font-semibold">{note.text}</p>
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                      <span className={`text-[10px] font-black px-2 py-1 rounded-lg uppercase tracking-wider ${
                        note.priority === 'high' ? 'bg-red-50 text-red-600 border border-red-100' :
                        note.priority === 'medium' ? 'bg-amber-50 text-amber-600 border border-amber-100' : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}>
                        {note.priority === 'high' ? 'Crítico' : note.priority === 'medium' ? 'Normal' : 'Baixo'}
                      </span>
                      <span className="text-[10px] text-slate-400 font-black">
                        {new Date(note.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* AI Insights Card */}
            <div className="mt-8 pt-6 border-t border-slate-100">
               <div className="bg-gradient-to-br from-slate-50 to-blue-50/30 rounded-3xl p-5 border border-slate-100 shadow-inner">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2 font-black text-[10px] text-indigo-600 tracking-wider">
                      <SparklesIcon />
                      INSIGHTS IA
                    </div>
                    <button 
                      onClick={generateAiInsight}
                      disabled={loadingAi || dayNotes.length === 0}
                      className="text-[10px] font-black bg-indigo-600 text-white px-3 py-1.5 rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-all"
                    >
                      {loadingAi ? '...' : 'GERAR'}
                    </button>
                  </div>
                  <p className="text-xs text-slate-700 italic leading-relaxed font-semibold">
                    {aiInsight || (dayNotes.length > 0 ? "Analise as atividades do dia." : "Sem dados.")}
                  </p>
               </div>
            </div>
          </div>
        </div>
      </main>

      {/* Add Note Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md transition-all">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in duration-300">
            <div className="p-8">
              <div className="flex justify-between items-center mb-8">
                <div>
                  <h3 className="text-2xl font-black text-slate-900 tracking-tighter text-blue-600">Registro ABM</h3>
                  <p className="text-[10px] text-slate-400 mt-1 font-black uppercase tracking-[0.3em]">ABM TRANSPORTES E LOGÍSTICA</p>
                </div>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
                </button>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Responsável</label>
                  <div className="flex gap-2">
                    {(['Nadson', 'Renilson', 'Andre'] as const).map((emp) => (
                      <button
                        key={emp}
                        onClick={() => setNewNoteEmployee(emp)}
                        className={`flex-1 py-3 rounded-xl border-2 text-xs font-black transition-all ${
                          newNoteEmployee === emp 
                            ? `${EMPLOYEE_CONFIG[emp].bg} ${EMPLOYEE_CONFIG[emp].border} ${EMPLOYEE_CONFIG[emp].text}`
                            : 'border-slate-50 text-slate-400'
                        }`}
                      >
                        {emp.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Prioridade</label>
                  <div className="flex gap-2">
                    {(['low', 'medium', 'high'] as const).map((p) => (
                      <button
                        key={p}
                        onClick={() => setNewNotePriority(p)}
                        className={`flex-1 py-3 rounded-xl border-2 text-xs font-black capitalize transition-all ${
                          newNotePriority === p 
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'border-slate-50 text-slate-400'
                        }`}
                      >
                        {p === 'low' ? 'Baixa' : p === 'medium' ? 'Normal' : 'CRÍTICA'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Descrição</label>
                  <textarea 
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    placeholder="Descreva a atividade..."
                    className="w-full h-32 p-4 bg-slate-50 border-2 border-slate-50 rounded-2xl focus:border-blue-500 outline-none resize-none text-sm font-bold transition-all"
                  />
                </div>
              </div>

              <div className="mt-8 flex gap-4">
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-4 text-slate-400 font-black text-xs hover:bg-slate-50 rounded-xl transition-colors tracking-widest"
                >
                  CANCELAR
                </button>
                <button 
                  onClick={addNote}
                  disabled={!newNoteText.trim()}
                  className="flex-[2] py-4 bg-blue-600 text-white font-black text-xs rounded-xl shadow-xl shadow-blue-100 hover:bg-blue-700 transition-all disabled:opacity-50"
                >
                  SALVAR
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer Info */}
      <footer className="p-8 text-center border-t bg-white">
        <p className="text-slate-400 text-[10px] font-black tracking-[0.4em] uppercase">
          &copy; {new Date().getFullYear()} ABM TRANSPORTES E LOGÍSTICA
        </p>
      </footer>
    </div>
  );
};

export default App;
