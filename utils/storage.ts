import { Worker, AttendanceLog, WorkLog } from '../types';

const KEYS = {
    WORKERS: 'sitesafe_workers',
    ATTENDANCE: 'sitesafe_attendance',
    WORK_LOGS: 'sitesafe_worklogs',
    ADMIN_PIN_HASH: 'sitesafe_admin_pin_hash',
};

// --- Generic helpers ---

function load<T>(key: string, fallback: T): T {
    try {
        const raw = localStorage.getItem(key);
        return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
        return fallback;
    }
}

function save<T>(key: string, data: T): void {
    localStorage.setItem(key, JSON.stringify(data));
}

// --- Workers ---

export const loadWorkers = (fallback: Worker[]): Worker[] =>
    load<Worker[]>(KEYS.WORKERS, fallback);

export const saveWorkers = (workers: Worker[]): void =>
    save(KEYS.WORKERS, workers);

// --- Attendance Logs ---

export const loadAttendanceLogs = (): AttendanceLog[] =>
    load<AttendanceLog[]>(KEYS.ATTENDANCE, []);

export const saveAttendanceLogs = (logs: AttendanceLog[]): void =>
    save(KEYS.ATTENDANCE, logs);

// --- Work Logs ---

export const loadWorkLogs = (): WorkLog[] =>
    load<WorkLog[]>(KEYS.WORK_LOGS, []);

export const saveWorkLogs = (logs: WorkLog[]): void =>
    save(KEYS.WORK_LOGS, logs);

// --- Admin PIN ---

export async function hashPin(pin: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(pin);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export function getAdminPinHash(): string | null {
    return localStorage.getItem(KEYS.ADMIN_PIN_HASH);
}

export function saveAdminPinHash(hash: string): void {
    localStorage.setItem(KEYS.ADMIN_PIN_HASH, hash);
}
