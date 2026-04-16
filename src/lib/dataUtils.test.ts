import { describe, it, expect } from 'vitest';
import { preparePlantData, prepareSupplyData, prepareCareLogData } from './dataUtils';

describe('dataUtils', () => {
  describe('preparePlantData', () => {
    it('should correctly format plant data with defaults', () => {
      const result = {
        name: 'Tomato',
        healthScore: 85
      };
      const userId = 'user123';
      const url = '/uploads/tomato.jpg';
      const zones = ['Backyard'];

      const prepared = preparePlantData(result, userId, url, zones);

      expect(prepared.name).toBe('Tomato');
      expect(prepared.uid).toBe(userId);
      expect(prepared.healthScore).toBe(85);
      expect(prepared.species).toBe('Unknown Species');
      expect(prepared.zone).toBe('Backyard');
      expect(prepared.photos).toHaveLength(1);
      expect(prepared.photos![0].url).toBe(url);
    });

    it('should include representativeImageUrl if provided', () => {
      const result = { name: 'Rose', representativeImageUrl: 'https://example.com/rose.jpg' };
      const prepared = preparePlantData(result, 'u1', 'url', []);
      expect(prepared.representativeImageUrl).toBe('https://example.com/rose.jpg');
    });

    it('should handle missing healthScore by defaulting to 50', () => {
      const prepared = preparePlantData({ name: 'Basil' }, 'u1', 'url', []);
      expect(prepared.healthScore).toBe(50);
      expect(prepared.scores![0].score).toBe(50);
    });

    it('should initialize nested objects if missing', () => {
      const prepared = preparePlantData({ name: 'Basil' }, 'u1', 'url', []);
      expect(prepared.watering).toBeDefined();
      expect(prepared.watering!.nextTimestamp).toBeDefined();
      expect(prepared.conditions).toBeDefined();
      expect(prepared.conditions!.sun).toBe('Full Sun');
      expect(prepared.dimensionalScores).toBeDefined();
      expect(prepared.dimensionalScores!.foliage).toBe(50);
    });
  });

  describe('prepareSupplyData', () => {
    it('should correctly format supply data', () => {
      const result = { name: 'Fertilizer' };
      const prepared = prepareSupplyData(result, 'u1');
      expect(prepared.name).toBe('Fertilizer');
      expect(prepared.type).toBe('Other');
      expect(prepared.depleted).toBe(false);
      expect(prepared.uid).toBe('u1');
    });
  });

  describe('prepareCareLogData', () => {
    it('should correctly format care log data', () => {
      const prepared = prepareCareLogData('p1', 'u1', 'Watered');
      expect(prepared.plantId).toBe('p1');
      expect(prepared.uid).toBe('u1');
      expect(prepared.action).toBe('Watered');
      expect(prepared.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    });
  });
});
