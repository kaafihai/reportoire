
import xmlData from './data/basic.xml?raw';
import { expect, test } from 'vitest'
import { parseJunit } from '../lib/parser';

test('parse basic.xml', () => {
  const parsedXml = parseJunit(xmlData);
  expect(parsedXml.countFailures()).toBe(1)
  expect(parsedXml.countTests()).toBe(9)
  expect(parsedXml.getTotalTime().toFixed(3)).toBe("15.683")
})