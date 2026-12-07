// Unit tests for scoring function (pointsFor) - pure function, no models needed.
const { pointsFor } = require('../../src/services/session.service');

describe('pointsFor scoring function', () => {
  const question = {
    question_id: 1,
    base_points: 1000,
    time_limit_sec: 20,
  };

  it('0 ms gives full points', () => {
    expect(pointsFor(question, true, 0)).toBe(1000);
  });

  it('at the limit gives half points', () => {
    const limitMs = 20 * 1000;
    expect(pointsFor(question, true, limitMs)).toBe(500);
  });

  it('half-way gives three-quarter points', () => {
    const halfLimitMs = (20 * 1000) / 2;
    expect(pointsFor(question, true, halfLimitMs)).toBe(750);
  });

  it('wrong answer gives 0 points', () => {
    expect(pointsFor(question, false, 1000)).toBe(0);
  });

  it('1 ms late (past 2x limit) gives 0 points', () => {
    const twoLimitPlusOneMs = 2 * 20 * 1000 + 1;
    expect(pointsFor(question, true, twoLimitPlusOneMs)).toBe(0);
  });
});
