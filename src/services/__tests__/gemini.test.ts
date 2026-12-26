import { describe, it, expect } from 'vitest';
import { extractJsonObject } from '../gemini';

describe('extractJsonObject', () => {
  it('parses fenced JSON blocks cleanly', () => {
    const raw = 'Yanıt:\n```json\n{"patisaglik_triyaj":{"level":"SARI","summary":"Kontrol gerekli"}}\n```';
    const result = extractJsonObject<{ patisaglik_triyaj: { level: string; summary: string } }>(raw);
    expect(result).toEqual({
      patisaglik_triyaj: { level: 'SARI', summary: 'Kontrol gerekli' },
    });
  });

  it('parses unfenced raw JSON objects', () => {
    const raw = '{"patisaglik_beslenme":[{"name":"Mama A"}]}';
    const result = extractJsonObject(raw);
    expect(result).toEqual({ patisaglik_beslenme: [{ name: 'Mama A' }] });
  });

  it('returns null for empty or non-JSON text', () => {
    expect(extractJsonObject('')).toBeNull();
    expect(extractJsonObject('Sadece düz metin')).toBeNull();
  });

  it('returns null for malformed JSON', () => {
    const raw = '```json\n{"broken": }\n```';
    expect(extractJsonObject(raw)).toBeNull();
  });
});
