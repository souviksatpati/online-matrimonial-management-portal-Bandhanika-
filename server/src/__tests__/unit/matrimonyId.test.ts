import { describe, it, expect } from 'vitest';
import { generateMatrimonyId, isValidMatrimonyId } from '../../utils/matrimonyId.js';

describe('Matrimony ID Generator', () => {
  it('should generate non-sequential IDs with prefix and correct length', () => {
    const id1 = generateMatrimonyId();
    const id2 = generateMatrimonyId();

    expect(id1).toHaveLength(10);
    expect(id2).toHaveLength(10);
    expect(id1).not.toEqual(id2);
    expect(id1.startsWith('MTR')).toBe(true);
    expect(id2.startsWith('MTR')).toBe(true);
  });

  it('should validate correctly formatted Matrimony IDs', () => {
    const validId = generateMatrimonyId();
    expect(isValidMatrimonyId(validId)).toBe(true);

    // Invalid format
    expect(isValidMatrimonyId('12345')).toBe(false);
    expect(isValidMatrimonyId('INVALID_ID_EXTRA_LONG')).toBe(false);
  });
});

