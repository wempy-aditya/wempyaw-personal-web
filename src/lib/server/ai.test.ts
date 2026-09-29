import { describe, expect, it } from 'vitest';
import { decryptSecret, encryptSecret } from '$lib/server/ai';

const SECRET = 'test-secret-value-for-encryption';

describe('secret envelope', () => {
	it('uses a versioned iv/tag/cipher envelope', () => {
		const payload = encryptSecret('sk-super-secret', SECRET);
		expect(payload.startsWith('v1.')).toBe(true);
		expect(payload.split('.')).toHaveLength(4);
	});

	it('never stores the plaintext in the payload', () => {
		expect(encryptSecret('sk-super-secret', SECRET)).not.toContain('sk-super-secret');
	});

	it('round-trips a secret through encrypt/decrypt', () => {
		expect(decryptSecret(encryptSecret('sk-abc-123', SECRET), SECRET)).toBe('sk-abc-123');
	});

	it('produces a different ciphertext each time (random IV)', () => {
		expect(encryptSecret('sk-abc-123', SECRET)).not.toBe(encryptSecret('sk-abc-123', SECRET));
	});

	it('rejects a tampered ciphertext', () => {
		const parts = encryptSecret('sk-abc-123', SECRET).split('.');
		parts[3] = Buffer.from('tampered').toString('base64url');
		expect(() => decryptSecret(parts.join('.'), SECRET)).toThrow();
	});

	it('rejects a ciphertext encrypted under a different key', () => {
		const payload = encryptSecret('sk-abc-123', SECRET);
		expect(() => decryptSecret(payload, 'a-completely-different-secret')).toThrow();
	});

	it('rejects an unknown envelope version', () => {
		expect(() => decryptSecret('v9.a.b.c', SECRET)).toThrow('tidak dikenali');
	});
});
