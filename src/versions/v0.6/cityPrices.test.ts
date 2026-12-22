// @ts-nocheck
import { describe, expect, it } from 'vitest';
import { PRICE_ITEMS, PRICE_LEVELS, cityPrice } from '../../data/cities.js';
import { CITIES } from './Game';

describe('city prices', () => {
  it('has a price level for every city', () => {
    expect(Object.keys(PRICE_LEVELS).sort()).toEqual(Object.keys(CITIES).sort());
  });
  it.each(Object.keys(CITIES))('%s prices match the World Bank price levels', city => {
    for (const item of Object.keys(PRICE_ITEMS)) expect([item, CITIES[city][item]]).toEqual([item, cityPrice(city, item)]);
  });
});
