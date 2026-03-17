import { Worker, AttendanceLog, WorkLog } from '../types';

const KEYS = {
    WORKERS: 'sitesafe_workers',
    ATTENDANCE: 'sitesafe_attendance',
    WORK_LOGS: 'sitesafe_worklogs',
    ADMIN_PIN_HASH: 'sitesafe_admin_pin_hash',
    ADMIN_AUTH_ATTEMPTS: 'sitesafe_admin_auth_attempts',
};

const WORKER_PIN_KEY = (id: string) => `sitesafe_worker_pin_${id}`;
const WORKER_AUTH_ATTEMPTS_KEY = (id: string) => `sitesafe_worker_auth_attempts_${id}`;

const MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 5 * 60 * 1000; // 5 minutes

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

// --- PIN hashing (PBKDF2 with random salt) ---

interface StoredPin {
    v: 2;
    salt: string; // base64
    hash: string; // base64
}

async function deriveKey(pin: string, salt: Uint8Array): Promise<ArrayBuffer> {
    const keyMaterial = await crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(pin),
        'PBKDF2',
        false,
        ['deriveBits']
    );
    return crypto.subtle.deriveBits(
        { name: 'PBKDF2', salt, iterations: 200_000, hash: 'SHA-256' },
        keyMaterial,
        256
    );
}

function bufToBase64(buf: ArrayBuffer): string {
    return btoa(String.fromCharCode(...new Uint8Array(buf)));
}

function base64ToBuf(b64: string): Uint8Array {
    return Uint8Array.from(atob(b64), c => c.charCodeAt(0));
}

/** Hash a PIN using PBKDF2 with a fresh random salt. Returns a serialised StoredPin JSON string. */
export async function hashPin(pin: string): Promise<string> {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const hash = await deriveKey(pin, salt);
    const stored: StoredPin = {
        v: 2,
        salt: bufToBase64(salt.buffer),
        hash: bufToBase64(hash),
    };
    return JSON.stringify(stored);
}

/**
 * Verify a PIN against a stored hash string.
 * Returns false for any malformed or legacy (v1 SHA-256) value — those require re-setup.
 */
export async function verifyPin(pin: string, storedJson: string): Promise<boolean> {
    let stored: StoredPin;
    try {
        stored = JSON.parse(storedJson);
        if (stored.v !== 2) return false;
    } catch {
        return false;
    }
    const salt = base64ToBuf(stored.salt);
    const candidateHash = await deriveKey(pin, salt);
    return bufToBase64(candidateHash) === stored.hash;
}

// --- Admin PIN ---

export function getAdminPinHash(): string | null {
    return localStorage.getItem(KEYS.ADMIN_PIN_HASH);
}

export function saveAdminPinHash(hash: string): void {
    localStorage.setItem(KEYS.ADMIN_PIN_HASH, hash);
}

// --- Per-worker PIN ---

export function getWorkerPinHash(workerId: string): string | null {
    return localStorage.getItem(WORKER_PIN_KEY(workerId));
}

export function saveWorkerPinHash(workerId: string, hash: string): void {
    localStorage.setItem(WORKER_PIN_KEY(workerId), hash);
}

// --- Brute-force protection ---

interface AuthAttempts {
    count: number;
    lockedUntil: number | null;
}

function loadAttempts(key: string): AuthAttempts {
    return load<AuthAttempts>(key, { count: 0, lockedUntil: null });
}

export function isLockedOut(key: string): { locked: boolean; remainingSecs: number } {
    const a = loadAttempts(key);
    if (a.lockedUntil && Date.now() < a.lockedUntil) {
        return { locked: true, remainingSecs: Math.ceil((a.lockedUntil - Date.now()) / 1000) };
    }
    return { locked: false, remainingSecs: 0 };
}

export function recordFailedAttempt(key: string): { locked: boolean; attemptsLeft: number } {
    const a = loadAttempts(key);
    // Reset counter if a previous lockout has already expired
    const count = (a.lockedUntil && Date.now() >= a.lockedUntil) ? 1 : a.count + 1;
    const lockedUntil = count >= MAX_ATTEMPTS ? Date.now() + LOCKOUT_DURATION_MS : null;
    save(key, { count, lockedUntil });
    return { locked: lockedUntil !== null, attemptsLeft: Math.max(0, MAX_ATTEMPTS - count) };
}

export function clearAuthAttempts(key: string): void {
    localStorage.removeItem(key);
}

export const adminAttemptsKey = KEYS.ADMIN_AUTH_ATTEMPTS;
export const workerAttemptsKey = (id: string) => WORKER_AUTH_ATTEMPTS_KEY(id);
