
import React, { useState, useEffect, useMemo } from 'react';
import { User, AttendanceRecord, ScheduleEntry, OTRequest, Broadcast, EntryType, AttendanceStatus, Role } from '../types';
import { generateBroadcastSummary, reverseGeocodeWithAI } from '../services/geminiService';

interface MainDashboardProps {
  user: User;
  attendances: AttendanceRecord[];
  setAttendances: React.Dispatch<React.SetStateAction<AttendanceRecord[]>>;
  schedules: ScheduleEntry[];
  setSchedules: React.Dispatch<React.SetStateAction<ScheduleEntry[]>>;
  otRequests: OTRequest[];
  setOtRequests: React.Dispatch<React.SetStateAction<OTRequest[]>>;
  broadcasts: Broadcast[];
  setBroadcasts: React.Dispatch<React.SetStateAction<Broadcast[]>>;
  allUsers: User[];
  setAllUsers: React.Dispatch<React.SetStateAction<User[]>>;
  onLogout: () => void;
}

const Dashboard: React.FC<MainDashboardProps> = (props) => {
  const { 
    user, attendances, setAttendances, schedules, setSchedules, 
    otRequests, setOtRequests, broadcasts, setBroadcasts, allUsers, setAllUsers, onLogout 
  } = props;

  const [view, setView] = useState<'HOME' | 'ATTENDANCE' | 'SCHEDULE' | 'OT' | 'APPROVALS' | 'ANALYTICS'>('HOME');
  const [lang, setLang] = useState<'th' | 'en'>('th');
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isTracking, setIsTracking] = useState(false);
  const [aiSummary, setAiSummary] = useState('');
  const [liveLocation, setLiveLocation] = useState<string>('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const [newEntry, setNewEntry] = useState<{type: EntryType, desc: string, area?: string, hours?: number}>({type: 'WORK', desc: '', area: '', hours: 0});

  const [otForm, setOtForm] = useState({ date: new Date().toISOString().split('T')[0], hours: 0, reason: '' });

  const isManagement = user.role === 'HR' || user.role === 'ADMIN';

  const t = {
    th: {
      home: "หน้าหลัก",
      history: "ลงเวลา",
      schedule: "ปฏิทินทีม",
      otMenu: "เมนู OT",
      approvals: "ศูนย์อนุมัติ",
      analytics: "ภาพรวมสรุป",
      checkIn: "เช็คอิน",
      checkOut: "เช็คเอาท์",
      now: "เวลาปัจจุบัน",
      aiBrief: "สรุปข่าวสาร",
      detecting: "ระบุพิกัด...",
      ready: "พร้อมใช้งาน",
      ontime: "ตรงเวลา", late: "สาย", absent: "ขาด",
      work: "ทำงาน", leave: "ลา", wfh: "WFH", ot: "OT", mission: "ภารกิจ",
      hours: "เวลาที่ทำเกิน (ชั่วโมง)",
      save: "บันทึกข้อมูล",
      cancel: "ยกเลิก",
      pending: "รอผล", confirmed: "อนุมัติ", rejected: "ปฏิเสธ",
      description: "รายละเอียด",
      submitOt: "บันทึกเวลาทำ OT",
      otHistory: "ประวัติการทำ OT ของคุณ",
      allOtHistory: "รายการ OT ทั้งหมด",
      noOt: "ยังไม่มีรายการ OT",
      analyticsTitle: "วิเคราะห์ข้อมูลทีม",
      teamPerformance: "ประสิทธิภาพทีม",
      totalOtHours: "ชั่วโมง OT สะสม",
      avgOntime: "อัตราการมาตรงเวลา",
      lang: "EN"
    },
    en: {
      home: "Home",
      history: "Attendance",
      schedule: "Calendar",
      otMenu: "OT Management",
      approvals: "Approvals",
      analytics: "Analytics",
      checkIn: "Check In",
      checkOut: "Check Out",
      now: "Current Time",
      aiBrief: "AI Brief",
      detecting: "Locating...",
      ready: "Ready",
      ontime: "On-time", late: "Late", absent: "Absent",
      work: "Work", leave: "Leave", wfh: "WFH", ot: "OT", mission: "Mission",
      hours: "Extra Hours Worked",
      save: "Save",
      cancel: "Cancel",
      pending: "Pending", confirmed: "Approved", rejected: "Rejected",
      description: "Description",
      submitOt: "Log Extra Hours (OT)",
      otHistory: "Your OT Logs",
      allOtHistory: "All Team OT Logs",
      noOt: "No OT records found",
      analyticsTitle: "Team Insights",
      teamPerformance: "Team Performance",
      totalOtHours: "Total OT Hours",
      avgOntime: "Avg. On-time Rate",
      lang: "ไทย"
    }
  };

  const text = t[lang];

  const pendingApprovalsCount = useMemo(() => {
    const schedCount = schedules.filter(s => s.status === 'PENDING').length;
    const otCount = otRequests.filter(o => o.status === 'PENDING').length;
    return schedCount + otCount;
  }, [schedules, otRequests]);

  const stats = useMemo(() => {
    const today = new Date().toLocaleDateString();
    const todayInRecords = attendances.filter(a => new Date(a.timestamp).toLocaleDateString() === today && a.type === 'IN');
    const uniqueUsers = new Set(todayInRecords.map(a => a.userId));
    
    // Analytics calculations
    const totalOT = otRequests.filter(r => r.status === 'APPROVED').reduce((acc, curr) => acc + curr.hours, 0);
    const onTimeLogs = attendances.filter(a => a.type === 'IN' && a.status === 'ON_TIME').length;
    const totalLogs = attendances.filter(a => a.type === 'IN').length;
    const onTimeRate = totalLogs > 0 ? Math.round((onTimeLogs / totalLogs) * 100) : 0;

    return {
      present: uniqueUsers.size,
      late: todayInRecords.filter(a => a.status === 'LATE').length,
      onTime: todayInRecords.filter(a => a.status === 'ON_TIME').length,
      absent: Math.max(0, allUsers.length - uniqueUsers.size),
      totalOT,
      onTimeRate
    };
  }, [attendances, allUsers, otRequests]);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (view === 'HOME') {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const addr = await reverseGeocodeWithAI(pos.coords.latitude, pos.coords.longitude);
          setLiveLocation(addr);
        },
        () => setLiveLocation(lang === 'th' ? "กรุณาเปิด GPS" : "Enable GPS"),
        { enableHighAccuracy: true }
      );
    }
  }, [view, lang]);

  useEffect(() => {
    async function fetchSummary() {
      const summary = await generateBroadcastSummary(broadcasts.slice(0, 3));
      setAiSummary(summary || "Welcome back Bro!");
    }
    fetchSummary();
  }, [broadcasts]);

  const handleAttendance = async (type: 'IN' | 'OUT') => {
    setIsTracking(true);
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const addr = await reverseGeocodeWithAI(pos.coords.latitude, pos.coords.longitude);
      const now = new Date();
      let status: AttendanceStatus = 'ON_TIME';
      if (type === 'IN') {
        const threshold = new Date();
        threshold.setHours(9, 0, 0, 0); 
        if (now > threshold) status = 'LATE';
      }
      const record: AttendanceRecord = {
        id: Math.random().toString(36).substr(2, 9),
        userId: user.id, userName: user.name, type, status,
        timestamp: now, location: { lat: pos.coords.latitude, lng: pos.coords.longitude, address: addr }
      };
      setAttendances(prev => [record, ...prev]);
      setIsTracking(false);
      setLiveLocation(addr);
    }, () => setIsTracking(false), { enableHighAccuracy: true });
  };

  const handleOtSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (otForm.hours <= 0 || !otForm.reason) {
      alert(lang === 'th' ? 'กรุณาระบุชั่วโมงที่ทำเกินและเหตุผล' : 'Please specify hours and reason');
      return;
    }
    const req: OTRequest = {
      id: Math.random().toString(36).substr(2, 9),
      userId: user.id,
      userName: user.name,
      date: otForm.date,
      hours: otForm.hours,
      reason: otForm.reason,
      status: 'PENDING'
    };
    setOtRequests(prev => [req, ...prev]);
    setOtForm({ date: new Date().toISOString().split('T')[0], hours: 0, reason: '' });
    alert(lang === 'th' ? 'ส่งคำขอ OT เรียบร้อยแล้ว' : 'OT Request submitted');
  };

  const updateScheduleStatus = (id: string, status: 'CONFIRMED' | 'REJECTED') => {
    setSchedules(prev => prev.map(s => s.id === id ? { ...s, status } : s));
  };

  const updateOtStatus = (id: string, status: 'APPROVED' | 'REJECTED') => {
    setOtRequests(prev => prev.map(o => o.id === id ? { ...o, status } : o));
  };

  const saveScheduleEntry = () => {
    if (!newEntry.desc) return;
    const entry: ScheduleEntry = {
      id: Math.random().toString(36).substr(2, 9),
      userId: user.id, userName: user.name,
      date: selectedDate, type: newEntry.type, description: newEntry.desc,
      area: newEntry.area, hours: newEntry.hours, status: 'PENDING'
    };
    setSchedules(prev => [...prev, entry]);
    setIsModalOpen(false);
    setNewEntry({type: 'WORK', desc: '', area: '', hours: 0});
  };

  const [monthView, setMonthView] = useState(new Date());
  const renderCalendar = () => {
    const year = monthView.getFullYear();
    const month = monthView.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(<div key={`p-${i}`} className="h-28 bg-gray-50/30 border border-gray-100"></div>);
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayEntries = schedules.filter(s => s.date === dateStr);
      days.push(
        <div key={d} onClick={() => { setSelectedDate(dateStr); setIsModalOpen(true); }} className="h-28 sm:h-36 border border-gray-100 p-2 cursor-pointer hover:bg-red-50/50 transition-all relative overflow-hidden group">
          <span className="text-xs font-black text-gray-300 group-hover:text-red-600">{d}</span>
          <div className="mt-1 space-y-1 overflow-y-auto max-h-[80%] hide-scrollbar">
            {dayEntries.map(e => (
              <div key={e.id} className={`text-[8px] p-1 rounded border leading-tight ${e.type === 'LEAVE' ? 'bg-orange-50 border-orange-100 text-orange-700' : 'bg-blue-50 border-blue-100 text-blue-700'}`}>
                <p className="font-black truncate">{e.userName.split(' ')[0]}: {e.type}</p>
              </div>
            ))}
          </div>
        </div>
      );
    }
    return days;
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans text-gray-900 pb-24 md:pb-0">
      <style>{`
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        @keyframes slideIn { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        .animate-slide-in { animation: slideIn 0.4s ease-out forwards; }
      `}</style>

      {/* Modern Navbar */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-gray-200 px-6 py-4 sticky top-0 z-[60] shadow-sm">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-red-600 w-10 h-10 rounded-2xl flex items-center justify-center shadow-lg shadow-red-200">
              <span className="text-white font-black text-xl">S</span>
            </div>
            <div>
              <div className="flex items-baseline font-black text-xl tracking-tighter">
                <span className="text-red-600">SGDATA</span>
                <span className="text-gray-800">POS</span>
              </div>
              <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest leading-none mt-0.5">Thailand Operations</p>
            </div>
          </div>
          <div className="flex items-center gap-5">
            <button onClick={() => setLang(lang === 'th' ? 'en' : 'th')} className="bg-gray-100 px-4 py-2 rounded-xl text-[10px] font-black border border-gray-200 uppercase tracking-widest">
              {text.lang}
            </button>
            <div className="hidden sm:block text-right">
              <p className="text-sm font-black text-gray-900">{user.name}</p>
              <p className="text-[10px] text-red-600 font-black uppercase tracking-widest">{user.role}</p>
            </div>
            <button onClick={onLogout} className="w-10 h-10 flex items-center justify-center rounded-2xl bg-gray-50 text-gray-400 hover:text-red-600 hover:bg-red-50 transition-all">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto w-full flex-1 flex flex-col md:flex-row p-6 gap-8">
        {/* Sidebar */}
        <aside className="hidden md:flex flex-col w-64 gap-3 shrink-0">
          <button onClick={() => setView('HOME')} className={`flex items-center gap-4 px-5 py-4 rounded-2xl font-black transition-all ${view === 'HOME' ? 'bg-red-600 text-white shadow-xl shadow-red-100' : 'hover:bg-red-50 text-gray-500'}`}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
            {text.home}
          </button>
          <button onClick={() => setView('ANALYTICS')} className={`flex items-center gap-4 px-5 py-4 rounded-2xl font-black transition-all ${view === 'ANALYTICS' ? 'bg-red-600 text-white shadow-xl shadow-red-100' : 'hover:bg-red-50 text-gray-500 border-2 border-dashed border-red-50'}`}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
            {text.analytics}
          </button>
          <div className="h-px bg-gray-200 my-1 mx-2"></div>
          <button onClick={() => setView('ATTENDANCE')} className={`flex items-center gap-4 px-5 py-4 rounded-2xl font-black transition-all ${view === 'ATTENDANCE' ? 'bg-red-600 text-white shadow-xl shadow-red-100' : 'hover:bg-red-50 text-gray-500'}`}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            {text.history}
          </button>
          <button onClick={() => setView('OT')} className={`flex items-center gap-4 px-5 py-4 rounded-2xl font-black transition-all ${view === 'OT' ? 'bg-red-600 text-white shadow-xl shadow-red-100' : 'hover:bg-red-50 text-gray-500 border-2 border-red-50'}`}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            {text.otMenu}
          </button>
          <button onClick={() => setView('SCHEDULE')} className={`flex items-center gap-4 px-5 py-4 rounded-2xl font-black transition-all ${view === 'SCHEDULE' ? 'bg-red-600 text-white shadow-xl shadow-red-100' : 'hover:bg-red-50 text-gray-500'}`}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 00-2 2z" /></svg>
            {text.schedule}
          </button>
          {isManagement && (
            <button onClick={() => setView('APPROVALS')} className={`relative flex items-center gap-4 px-5 py-4 rounded-2xl font-black transition-all ${view === 'APPROVALS' ? 'bg-red-600 text-white shadow-xl shadow-red-100' : 'hover:bg-red-50 text-gray-500'}`}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              {text.approvals}
              {pendingApprovalsCount > 0 && (
                <span className="absolute top-4 right-5 bg-yellow-400 text-gray-900 text-[10px] font-black px-2 py-0.5 rounded-full ring-4 ring-white">
                  {pendingApprovalsCount}
                </span>
              )}
            </button>
          )}
        </aside>

        {/* Dynamic Content */}
        <main className="flex-1 min-w-0 space-y-8 animate-slide-in">
          {view === 'HOME' && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
                {[
                  { label: text.ontime, val: stats.onTime, color: 'text-green-600', bg: 'bg-green-50' },
                  { label: text.late, val: stats.late, color: 'text-orange-600', bg: 'bg-orange-50' },
                  { label: text.absent, val: stats.absent, color: 'text-red-600', bg: 'bg-red-50' },
                  { label: 'Pending Approvals', val: pendingApprovalsCount, color: 'text-blue-600', bg: 'bg-blue-50' }
                ].map((s, i) => (
                  <div key={i} className={`${s.bg} p-6 rounded-[2rem] border border-white shadow-sm`}>
                    <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest">{s.label}</p>
                    <p className={`text-3xl font-black ${s.color}`}>{s.val}</p>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white p-10 rounded-[3rem] border border-gray-100 shadow-sm flex flex-col items-center justify-center text-center space-y-6">
                  <div className="text-6xl font-black text-gray-900 tabular-nums tracking-tighter">
                    {currentTime.toLocaleTimeString('th-TH', { hour12: false })}
                  </div>
                  <div className="px-6 py-2 bg-gray-50 rounded-full border border-gray-100 flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${liveLocation ? 'bg-green-500' : 'bg-orange-500 animate-pulse'}`}></div>
                    <p className="text-xs font-black text-gray-400 uppercase tracking-widest">{liveLocation || text.detecting}</p>
                  </div>
                  <div className="flex gap-4 w-full">
                    <button onClick={() => handleAttendance('IN')} className="flex-1 bg-red-600 text-white font-black py-5 rounded-2xl shadow-xl shadow-red-100 active:scale-95 transition-all">{text.checkIn}</button>
                    <button onClick={() => handleAttendance('OUT')} className="flex-1 border-2 border-red-600 text-red-600 hover:bg-red-50 font-black py-5 rounded-2xl active:scale-95 transition-all">{text.checkOut}</button>
                  </div>
                </div>
                <div className="bg-white p-10 rounded-[3rem] border border-gray-100 shadow-sm space-y-4">
                  <p className="text-red-600 font-black uppercase text-xs tracking-widest">{text.aiBrief}</p>
                  <p className="text-gray-900 font-medium italic text-lg leading-relaxed">"{aiSummary}"</p>
                </div>
              </div>
            </div>
          )}

          {view === 'ANALYTICS' && (
            <div className="space-y-8">
              <h2 className="text-4xl font-black text-gray-900 tracking-tighter">{text.analyticsTitle}</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                 <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{text.avgOntime}</p>
                    <div className="flex items-baseline gap-2">
                       <span className="text-4xl font-black text-green-600">{stats.onTimeRate}%</span>
                       <span className="text-[10px] text-gray-400 font-bold">Monthly avg.</span>
                    </div>
                    <div className="w-full bg-gray-100 h-2 rounded-full mt-4 overflow-hidden">
                       <div className="bg-green-500 h-full transition-all duration-1000" style={{ width: `${stats.onTimeRate}%` }}></div>
                    </div>
                 </div>
                 <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{text.totalOtHours}</p>
                    <div className="flex items-baseline gap-2">
                       <span className="text-4xl font-black text-red-600">{stats.totalOT}</span>
                       <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Hrs Total</span>
                    </div>
                    <p className="text-[10px] text-gray-400 mt-4 font-bold uppercase tracking-widest">Calculated from approved requests</p>
                 </div>
                 <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Active Team Presence</p>
                    <div className="flex items-baseline gap-2">
                       <span className="text-4xl font-black text-blue-600">{stats.present} / {allUsers.length}</span>
                       <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Staff In</span>
                    </div>
                    <p className="text-[10px] text-gray-400 mt-4 font-bold uppercase tracking-widest">Today's active connections</p>
                 </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                 <div className="bg-white p-10 rounded-[3rem] border border-gray-100 shadow-sm">
                    <h3 className="font-black text-gray-900 mb-6 uppercase tracking-widest text-xs">Weekly Attendance Trend</h3>
                    <div className="flex items-end justify-between h-48 gap-4 px-4">
                       {[60, 85, 40, 95, 70, 80, 50].map((h, i) => (
                          <div key={i} className="flex-1 flex flex-col items-center gap-2">
                             <div className="w-full bg-red-50 rounded-t-xl relative group">
                                <div className="absolute bottom-0 left-0 right-0 bg-red-600 rounded-t-xl transition-all duration-1000 group-hover:bg-red-700" style={{ height: `${h}%` }}></div>
                             </div>
                             <span className="text-[9px] font-black text-gray-300 uppercase tracking-widest">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i]}</span>
                          </div>
                       ))}
                    </div>
                 </div>
                 <div className="bg-white p-10 rounded-[3rem] border border-gray-100 shadow-sm space-y-6">
                    <h3 className="font-black text-gray-900 uppercase tracking-widest text-xs">Top Leave Categories</h3>
                    <div className="space-y-4">
                       {[
                          { cat: 'Work From Home', val: 45, color: 'bg-blue-500' },
                          { cat: 'Sick Leave', val: 12, color: 'bg-orange-500' },
                          { cat: 'Personal Mission', val: 28, color: 'bg-purple-500' },
                          { cat: 'Others', val: 15, color: 'bg-gray-300' }
                       ].map((l, i) => (
                          <div key={i} className="space-y-1">
                             <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                                <span>{l.cat}</span>
                                <span>{l.val}%</span>
                             </div>
                             <div className="w-full h-1.5 bg-gray-50 rounded-full overflow-hidden">
                                <div className={`${l.color} h-full`} style={{ width: `${l.val}%` }}></div>
                             </div>
                          </div>
                       ))}
                    </div>
                 </div>
              </div>
            </div>
          )}

          {view === 'OT' && (
            <div className="space-y-8">
              <h2 className="text-4xl font-black text-gray-900 tracking-tighter">{text.otMenu}</h2>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                  <form onSubmit={handleOtSubmit} className="bg-white p-8 rounded-[2.5rem] border-4 border-red-50 shadow-xl space-y-6">
                    <h3 className="text-xl font-black text-gray-900 uppercase tracking-tight">{text.submitOt}</h3>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Work Date</label>
                        <input type="date" value={otForm.date} onChange={e => setOtForm({...otForm, date: e.target.value})} className="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl p-4 text-sm font-black focus:border-red-600 outline-none" required />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">{text.hours}</label>
                        <div className="relative">
                          <input type="number" step="0.5" min="0" value={otForm.hours} onChange={e => setOtForm({...otForm, hours: parseFloat(e.target.value)})} className="w-full bg-red-50 border-2 border-red-100 rounded-2xl p-4 pr-16 text-lg font-black text-red-600 focus:border-red-600 outline-none" placeholder="0.0" required />
                          <span className="absolute right-6 top-1/2 -translate-y-1/2 text-xs font-black text-red-300">HRS</span>
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Work Description / Site</label>
                        <textarea rows={3} value={otForm.reason} onChange={e => setOtForm({...otForm, reason: e.target.value})} className="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl p-4 text-sm font-black focus:border-red-600 outline-none resize-none" placeholder="What extra tasks did you complete?" required />
                      </div>
                    </div>
                    <button type="submit" className="w-full bg-red-600 text-white font-black py-5 rounded-2xl shadow-xl shadow-red-200 active:scale-95 transition-all text-xs uppercase tracking-widest">{text.save}</button>
                  </form>
                </div>
                <div className="lg:col-span-2">
                  <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden flex flex-col h-full">
                    <div className="p-8 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
                      <h3 className="font-black text-gray-900 uppercase tracking-widest text-xs">{isManagement ? text.allOtHistory : text.otHistory}</h3>
                    </div>
                    <div className="divide-y divide-gray-50 overflow-y-auto max-h-[600px] hide-scrollbar">
                      {(isManagement ? otRequests : otRequests.filter(o => o.userId === user.id)).map(o => (
                        <div key={o.id} className="p-8 flex justify-between items-center hover:bg-gray-50 transition-colors">
                          <div className="space-y-2">
                            <p className="text-base font-black text-gray-900">{isManagement ? o.userName : o.date}</p>
                            <p className="text-sm text-gray-500 max-w-md italic italic leading-relaxed">"{o.reason}"</p>
                          </div>
                          <div className="text-right flex flex-col items-end gap-1">
                            <div className="flex items-baseline gap-1">
                                <p className="text-2xl font-black text-red-600">{o.hours}</p>
                                <span className="text-[10px] font-black text-red-300">HRS</span>
                            </div>
                            <span className={`px-3 py-1 rounded-xl text-[9px] font-black uppercase tracking-widest ${o.status === 'APPROVED' ? 'bg-green-50 text-green-500' : o.status === 'REJECTED' ? 'bg-red-50 text-red-500' : 'bg-orange-50 text-orange-500'}`}>{o.status}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {view === 'APPROVALS' && isManagement && (
            <div className="space-y-8">
              <h2 className="text-4xl font-black text-gray-900 tracking-tighter">{text.approvals}</h2>
              <div className="grid grid-cols-1 gap-6">
                {otRequests.filter(o => o.status === 'PENDING').map(o => (
                  <div key={o.id} className="bg-white p-10 rounded-[2.5rem] border-4 border-red-50 shadow-xl flex flex-col md:flex-row justify-between items-center gap-8 group">
                    <div className="flex-1 space-y-4">
                      <span className="px-5 py-1.5 bg-red-600 text-white text-[10px] font-black rounded-full uppercase tracking-[0.2em] shadow-lg shadow-red-100">OT REQUEST</span>
                      <div>
                        <h3 className="text-2xl font-black text-gray-900">{o.userName}</h3>
                        <p className="text-3xl font-black text-red-600 mt-1">{o.hours} Extra Hours</p>
                        <p className="text-gray-500 mt-4 leading-relaxed bg-gray-50 p-6 rounded-3xl border border-gray-100 italic">"{o.reason}"</p>
                      </div>
                    </div>
                    <div className="flex flex-col gap-3 w-full md:w-48">
                      <button onClick={() => updateOtStatus(o.id, 'APPROVED')} className="w-full py-5 rounded-2xl font-black text-sm bg-red-600 text-white shadow-xl shadow-red-200 active:scale-95 transition-all uppercase tracking-widest">Approve</button>
                      <button onClick={() => updateOtStatus(o.id, 'REJECTED')} className="w-full py-5 rounded-2xl font-black text-sm text-gray-400 bg-gray-50 hover:bg-gray-100 transition-all uppercase tracking-widest">Reject</button>
                    </div>
                  </div>
                ))}
                {schedules.filter(s => s.status === 'PENDING').map(s => (
                  <div key={s.id} className="bg-white p-10 rounded-[2.5rem] border border-gray-100 shadow-sm flex flex-col md:flex-row justify-between items-center gap-8">
                    <div className="flex-1 space-y-3">
                      <span className="px-4 py-1 bg-blue-50 text-blue-600 text-[10px] font-black rounded-full uppercase tracking-widest border border-blue-100">{s.type}</span>
                      <h3 className="text-xl font-black text-gray-900">{s.userName}</h3>
                      <p className="text-sm text-gray-500 italic">"{s.description}"</p>
                    </div>
                    <div className="flex gap-4 w-full md:w-auto">
                      <button onClick={() => updateScheduleStatus(s.id, 'REJECTED')} className="flex-1 md:flex-none px-8 py-4 rounded-2xl font-black text-xs text-gray-400 bg-gray-50 uppercase tracking-widest">Reject</button>
                      <button onClick={() => updateScheduleStatus(s.id, 'CONFIRMED')} className="flex-1 md:flex-none px-8 py-4 rounded-2xl font-black text-xs bg-red-600 text-white shadow-lg uppercase tracking-widest">Confirm</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {view === 'SCHEDULE' && (
            <div className="space-y-8">
              <h2 className="text-4xl font-black text-gray-900 tracking-tighter">{text.schedule}</h2>
              <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden">
                <div className="p-8 bg-gray-900 text-white flex justify-between items-center px-12">
                  <button onClick={() => setMonthView(new Date(monthView.getFullYear(), monthView.getMonth() - 1, 1))} className="hover:text-red-400 transform hover:scale-125 transition-all">&larr;</button>
                  <span className="font-black text-xl uppercase tracking-[0.3em]">{monthView.toLocaleString(lang === 'th' ? 'th-TH' : 'en-US', { month: 'long', year: 'numeric' })}</span>
                  <button onClick={() => setMonthView(new Date(monthView.getFullYear(), monthView.getMonth() + 1, 1))} className="hover:text-red-400 transform hover:scale-125 transition-all">&rarr;</button>
                </div>
                <div className="grid grid-cols-7 border-b border-gray-100 bg-gray-50 py-4">
                  {(lang === 'th' ? ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']).map(d => <div key={d} className="text-center text-[10px] font-black text-gray-300 uppercase tracking-[0.2em]">{d}</div>)}
                </div>
                <div className="grid grid-cols-7">{renderCalendar()}</div>
              </div>
            </div>
          )}

          {view === 'ATTENDANCE' && (
            <div className="space-y-8">
              <h2 className="text-4xl font-black text-gray-900 tracking-tighter">{text.history}</h2>
              <div className="bg-white rounded-[3rem] border border-gray-100 shadow-sm overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-gray-50/50 border-b border-gray-100">
                    <tr>
                      <th className="px-12 py-8 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Member</th>
                      <th className="px-12 py-8 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Log Details</th>
                      <th className="px-12 py-8 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Location</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {attendances.map(a => (
                      <tr key={a.id} className="hover:bg-gray-50 transition-all group">
                        <td className="px-12 py-8 font-black text-gray-900 group-hover:text-red-600">{a.userName}</td>
                        <td className="px-12 py-8">
                          <div className="flex items-center gap-3">
                             <p className="text-base font-black text-gray-900">{new Date(a.timestamp).toLocaleTimeString('th-TH', { hour12: false })}</p>
                             <span className={`text-[9px] font-black uppercase px-3 py-1 rounded-full ${a.status === 'LATE' ? 'bg-orange-50 text-orange-600' : 'bg-green-50 text-green-600'}`}>{a.type} - {a.status}</span>
                          </div>
                        </td>
                        <td className="px-12 py-8 text-xs text-gray-400 font-bold truncate max-w-[250px]">{a.location.address || 'GPS Location'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Mobile Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-xl border-t border-gray-100 flex justify-around items-center py-5 px-6 z-[100] shadow-[0_-10px_40px_rgba(0,0,0,0.05)]">
        {['HOME', 'ANALYTICS', 'OT', 'SCHEDULE'].map(v => (
          <button key={v} onClick={() => setView(v as any)} className={`relative p-3 rounded-2xl transition-all ${view === v ? 'bg-red-50 text-red-600 scale-110 shadow-lg' : 'text-gray-400'}`}>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d={
                v === 'HOME' ? 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' :
                v === 'ANALYTICS' ? 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' :
                v === 'OT' ? 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' : 
                'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 00-2 2z'
              } />
            </svg>
          </button>
        ))}
      </nav>

      {/* Request Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900/60 flex items-center justify-center p-6 z-[200] backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-md rounded-[2.5rem] p-10 space-y-8 shadow-2xl animate-scale-in">
            <h3 className="text-3xl font-black text-gray-900 tracking-tighter uppercase">Team Request</h3>
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                {(['WORK', 'LEAVE', 'WFH', 'MISSION'] as EntryType[]).map(t => (
                  <button key={t} onClick={() => setNewEntry({...newEntry, type: t})} className={`py-5 rounded-2xl text-[10px] font-black border-2 transition-all uppercase tracking-widest ${newEntry.type === t ? 'border-red-600 bg-red-600 text-white shadow-xl shadow-red-100' : 'border-gray-100 bg-gray-50 text-gray-400'}`}>{t}</button>
                ))}
              </div>
              <div className="space-y-2">
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">{text.description}</label>
                <textarea rows={4} value={newEntry.desc} onChange={(e) => setNewEntry({...newEntry, desc: e.target.value})} className="w-full bg-gray-50 border-2 border-gray-100 rounded-3xl p-6 text-sm font-black focus:border-red-600 outline-none transition-all resize-none" placeholder="Explain the request..." />
              </div>
            </div>
            <div className="flex gap-4 pt-4">
              <button onClick={() => setIsModalOpen(false)} className="flex-1 py-5 font-black text-gray-400 hover:text-gray-900 text-xs uppercase tracking-widest">Cancel</button>
              <button onClick={saveScheduleEntry} className="flex-[1.5] bg-red-600 text-white font-black py-5 px-8 rounded-2xl shadow-xl active:scale-95 transition-all text-xs uppercase tracking-widest">Submit</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
