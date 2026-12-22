import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ESP_NEWS_MAX_LINES,
  ESP_NEWS_MAX_PAYLOAD_CHARS,
  buildEspNewsCommand,
  getCountryEdition,
  sanitizeForEspNews,
  simulateEspNewsLines,
} from './newsFormatting';

test('sanitizeForEspNews normalizes typography to printable ASCII and removes pipes', () => {
  const input = '1. “Power Grid” Upgrade — City | Read full article';
  assert.equal(sanitizeForEspNews(input), '"Power Grid" Upgrade - City');
});

test('buildEspNewsCommand respects the 600-character firmware buffer limit', () => {
  const headlines = [
    'Metro rail expansion approved for downtown loop',
    'National grid adds 4 GW solar storage capacity',
    'European space agency tests electric thruster',
  ];
  const packet = buildEspNewsCommand(headlines);
  assert.equal(packet.includedCount, 3);
  assert.equal(packet.truncated, false);
  assert.ok(packet.command.startsWith('NEWS:'));
  assert.ok(packet.payloadChars <= ESP_NEWS_MAX_PAYLOAD_CHARS);

  const manyHeadlines = Array.from({ length: 20 }, (_, i) => `Headline number ${i + 1} with detailed electronics report`);
  const capped = buildEspNewsCommand(manyHeadlines);
  assert.equal(capped.truncated, true);
  assert.ok(capped.payloadChars <= ESP_NEWS_MAX_PAYLOAD_CHARS);
  assert.ok(capped.includedCount < 20);
});

test('simulateEspNewsLines matches ESP32 25-column uppercase word wrapping', () => {
  const lines = simulateEspNewsLines('Grid update today|Solar output rises sharply across coast');
  assert.equal(lines[0], '1. GRID UPDATE TODAY');
  assert.equal(lines[1], '');
  assert.ok(lines[2].startsWith('2. '));
  for (const line of lines) {
    assert.ok(line.length <= 25, `Line exceeded 25 chars: "${line}"`);
  }
  assert.ok(lines.length <= ESP_NEWS_MAX_LINES);
});

test('getCountryEdition returns matching country or falls back safely to India / Kerala', () => {
  assert.equal(getCountryEdition('IN').defaultCity, 'Kerala');
  assert.equal(getCountryEdition('US').defaultCity, 'New York');
  assert.equal(getCountryEdition('unknown').code, 'IN');
});
