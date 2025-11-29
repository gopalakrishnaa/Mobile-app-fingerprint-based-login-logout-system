export enum WorkerRole {
  GENERAL = 'General Labor',
  MASON = 'Mason',
  SUPERVISOR = 'Supervisor',
  ELECTRICIAN = 'Electrician'
}

export interface Worker {
  id: string;
  name: string;
  role: WorkerRole;
  avatarSeed: string;
  // KYC & Benefits Data
  govtId: string; // e.g., Aadhaar Last 4 or ID Number
  phone: string;
  dailyWage: number;
  isVerified: boolean; // KYC Status
  joinedDate: number;
}

export interface SiteLocation {
  latitude: number;
  longitude: number;
  radiusMeters: number;
  name: string;
}

export interface AttendanceLog {
  id: string;
  workerId: string;
  workerName: string;
  timestamp: number; // Date.now()
  type: 'LOGIN' | 'LOGOUT';
  location: {
    lat: number;
    lng: number;
    withinSite: boolean;
  };
}

export interface WorkLog {
  id: string;
  timestamp: number;
  imageUrl?: string;
  videoUrl?: string;
  description: string;
  uploadedBy: 'CONTRACTOR' | 'OWNER';
}

export enum AppView {
  HOME = 'HOME',
  SCANNER = 'SCANNER',
  ADMIN_DASHBOARD = 'ADMIN_DASHBOARD',
  REGISTER_WORKER = 'REGISTER_WORKER',
  WORK_LOG = 'WORK_LOG'
}