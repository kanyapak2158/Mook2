
import React, { useState, useEffect } from 'react';
import { User, AttendanceRecord, ScheduleEntry, OTRequest, Broadcast } from './types';
import Login from './components/Auth';
import MainDashboard from './components/Dashboard';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('redtime_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [allUsers, setAllUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem('redtime_all_users');
    return saved ? JSON.parse(saved) : [];
  });

  const [attendances, setAttendances] = useState<AttendanceRecord[]>(() => {
    const saved = localStorage.getItem('redtime_attendances');
    return saved ? JSON.parse(saved).map((a: any) => ({ ...a, timestamp: new Date(a.timestamp) })) : [];
  });

  const [schedules, setSchedules] = useState<ScheduleEntry[]>(() => {
    const saved = localStorage.getItem('redtime_schedules');
    return saved ? JSON.parse(saved) : [];
  });

  const [otRequests, setOtRequests] = useState<OTRequest[]>(() => {
    const saved = localStorage.getItem('redtime_ot_requests');
    return saved ? JSON.parse(saved) : [];
  });

  const [broadcasts, setBroadcasts] = useState<Broadcast[]>(() => {
    const saved = localStorage.getItem('redtime_broadcasts');
    return saved ? JSON.parse(saved).map((b: any) => ({ ...b, date: new Date(b.date) })) : [
      {
        id: '1',
        title: 'ยินดีต้อนรับสู่ RedTime HR!',
        content: 'ระบบบันทึกเวลาและตารางงานเวอร์ชันใหม่ เริ่มต้นใช้งานได้ทันที',
        author: 'ระบบ',
        date: new Date()
      }
    ];
  });

  useEffect(() => {
    if (currentUser) localStorage.setItem('redtime_user', JSON.stringify(currentUser));
    else localStorage.removeItem('redtime_user');
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('redtime_attendances', JSON.stringify(attendances));
  }, [attendances]);

  useEffect(() => {
    localStorage.setItem('redtime_all_users', JSON.stringify(allUsers));
  }, [allUsers]);

  useEffect(() => {
    localStorage.setItem('redtime_broadcasts', JSON.stringify(broadcasts));
  }, [broadcasts]);

  useEffect(() => {
    localStorage.setItem('redtime_schedules', JSON.stringify(schedules));
  }, [schedules]);

  useEffect(() => {
    localStorage.setItem('redtime_ot_requests', JSON.stringify(otRequests));
  }, [otRequests]);

  const handleLogin = (loginUser: User) => {
    const existingUser = allUsers.find(u => u.email === loginUser.email);
    if (existingUser) {
      setCurrentUser(existingUser);
    } else {
      setCurrentUser(loginUser);
      setAllUsers(prev => [...prev, loginUser]);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
  };

  if (!currentUser) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <MainDashboard 
      user={currentUser} 
      attendances={attendances}
      setAttendances={setAttendances}
      schedules={schedules}
      setSchedules={setSchedules}
      otRequests={otRequests}
      setOtRequests={setOtRequests}
      broadcasts={broadcasts}
      setBroadcasts={setBroadcasts}
      allUsers={allUsers}
      setAllUsers={setAllUsers}
      onLogout={handleLogout}
    />
  );
};

export default App;
