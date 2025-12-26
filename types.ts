
export type Role = 'EMPLOYEE' | 'HR' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export type AttendanceStatus = 'ON_TIME' | 'LATE' | 'ABSENT';

export interface AttendanceRecord {
  id: string;
  userId: string;
  userName: string;
  type: 'IN' | 'OUT';
  status: AttendanceStatus;
  timestamp: Date;
  location: {
    lat: number;
    lng: number;
    address?: string;
  };
}

export type EntryType = 'WORK' | 'LEAVE' | 'WFH' | 'OT' | 'MISSION';

export interface ScheduleEntry {
  id: string;
  userId: string;
  userName: string;
  date: string; // YYYY-MM-DD
  type: EntryType;
  description: string;
  status: 'PENDING' | 'CONFIRMED' | 'REJECTED';
  area?: string; // สำหรับงานภาคสนาม
  hours?: number; // สำหรับการบันทึกชั่วโมง OT
}

export interface OTRequest {
  id: string;
  userId: string;
  userName: string;
  date: string;
  hours: number;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

export interface Broadcast {
  id: string;
  title: string;
  content: string;
  author: string;
  date: Date;
}
