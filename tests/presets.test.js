import test from 'node:test';
import assert from 'node:assert/strict';

import { holidaySplitSelectValue } from '../js/ui/dialogs.js';
import { HOLIDAY_REGIONS, presetAlreadyInPlan } from '../js/data/holiday-presets.js';

function item(regionId, key) {
  const region = HOLIDAY_REGIONS.find((entry) => entry.id === regionId);
  return region.items.find((entry) => entry.key === key);
}

test('editing a whole-stretch holiday keeps the whole split selected', () => {
  assert.equal(holidaySplitSelectValue({ split: 'whole' }), 'whole');
  assert.equal(holidaySplitSelectValue({ split: 'weeks' }), 'weeks');
  assert.equal(holidaySplitSelectValue({ split: 'halves' }), 'halves');
  assert.equal(holidaySplitSelectValue(null), 'halves');
});

test('Father’s Day presets from different regions are not treated as the same rule', () => {
  const usFathers = item('us', 'us-fathers');
  const auFathers = item('au', 'au-fathers');
  const ukFathers = item('uk', 'uk-fathers');
  const holidays = [{ name: usFathers.name, ...usFathers.rule }];

  assert.equal(presetAlreadyInPlan(holidays, usFathers), true);
  assert.equal(presetAlreadyInPlan(holidays, ukFathers), true, 'UK Father’s Day is the same June Sunday');
  assert.equal(presetAlreadyInPlan(holidays, auFathers), false, 'Australian Father’s Day is a different Sunday');
});
