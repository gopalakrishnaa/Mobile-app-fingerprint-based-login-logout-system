/**
 * WebAuthn helpers for real biometric (fingerprint / Face ID) verification.
 *
 * Credentials are registered per-worker and their IDs stored in localStorage.
 * The authenticator type is limited to "platform" so only built-in biometrics
 * (Touch ID, fingerprint sensor, Windows Hello, etc.) are used.
 */

const CREDENTIAL_STORE_KEY = 'sitesafe_webauthn_creds';

// ---- Feature detection ----

export function isWebAuthnSupported(): boolean {
    return (
        typeof window !== 'undefined' &&
        !!window.PublicKeyCredential &&
        typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function'
    );
}

export async function isPlatformAuthenticatorAvailable(): Promise<boolean> {
    if (!isWebAuthnSupported()) return false;
    try {
        return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    } catch {
        return false;
    }
}

// ---- Credential storage (localStorage) ----

interface StoredCredential {
    workerId: string;
    credentialId: string; // base64url
}

function loadCredentials(): StoredCredential[] {
    try {
        const raw = localStorage.getItem(CREDENTIAL_STORE_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}

function saveCredentials(creds: StoredCredential[]): void {
    localStorage.setItem(CREDENTIAL_STORE_KEY, JSON.stringify(creds));
}

function base64urlEncode(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let str = '';
    for (const b of bytes) str += String.fromCharCode(b);
    return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64urlDecode(str: string): Uint8Array {
    const padded = str.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
}

// ---- Public API ----

export function hasCredential(workerId: string): boolean {
    return loadCredentials().some(c => c.workerId === workerId);
}

/**
 * Register a new WebAuthn credential for the given worker.
 * This will prompt the user for biometric enrollment (fingerprint, Face ID, etc.).
 */
export async function registerCredential(workerId: string, workerName: string): Promise<boolean> {
    try {
        const challenge = crypto.getRandomValues(new Uint8Array(32));
        const userId = new TextEncoder().encode(workerId);

        const credential = (await navigator.credentials.create({
            publicKey: {
                rp: { name: 'SiteSafe Attendance', id: window.location.hostname },
                user: {
                    id: userId,
                    name: workerId,
                    displayName: workerName,
                },
                challenge,
                pubKeyCredParams: [
                    { type: 'public-key', alg: -7 },   // ES256
                    { type: 'public-key', alg: -257 },  // RS256
                ],
                authenticatorSelection: {
                    authenticatorAttachment: 'platform',
                    userVerification: 'required',
                    residentKey: 'preferred',
                },
                timeout: 60000,
            },
        })) as PublicKeyCredential | null;

        if (!credential) return false;

        const credId = base64urlEncode(credential.rawId);
        const creds = loadCredentials().filter(c => c.workerId !== workerId); // replace existing
        creds.push({ workerId, credentialId: credId });
        saveCredentials(creds);
        return true;
    } catch (err) {
        console.error('WebAuthn registration failed:', err);
        return false;
    }
}

/**
 * Verify the worker's identity using their registered WebAuthn credential.
 * This will prompt the device biometric (fingerprint, face, etc.).
 */
export async function verifyCredential(workerId: string): Promise<boolean> {
    const stored = loadCredentials().find(c => c.workerId === workerId);
    if (!stored) return false;

    try {
        const challenge = crypto.getRandomValues(new Uint8Array(32));

        const assertion = (await navigator.credentials.get({
            publicKey: {
                challenge,
                allowCredentials: [
                    {
                        type: 'public-key',
                        id: base64urlDecode(stored.credentialId),
                        transports: ['internal'],
                    },
                ],
                userVerification: 'required',
                timeout: 60000,
            },
        })) as PublicKeyCredential | null;

        return !!assertion;
    } catch (err) {
        console.error('WebAuthn verification failed:', err);
        return false;
    }
}
