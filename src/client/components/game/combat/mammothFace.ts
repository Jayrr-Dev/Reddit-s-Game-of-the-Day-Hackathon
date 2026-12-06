// Hand-drawn eye planes registered to the idle and three action cels.
export const mammothEyes = [
  [[206.3, 69.8, -8, .96], [229.2, 69.5, 7, .96]],
  [[329.8, 81.1, -7, 1], [350.7, 81.2, 7, 1]],
  [[313.1, 92.5, -8, 1.04], [343.3, 92.3, 9, 1.04]],
  [[311.3, 69.5, -7, 1], [338.7, 69.5, 7, 1]],
] as const;

export const mammothEyePaint = [
  { d: 'M-7 0 Q-3.6-3.3 .6-2.7 Q4.5-2.2 7 .6 Q3.8 3.4-.4 3.1 Q-4.4 2.8-7 0Z', fill: '#dbc1a8' },
  { d: 'M-2.7-2.1 Q-.6-3.1 2.5-1.9 L2.9 .8 1.1 2.6-1.4 2.5-3.1 .7Z', fill: '#536579' },
  { d: 'M-.95-1.8 1.25-1.6 1.6 .8 .15 1.75-1.4 1Z', fill: '#343644' },
  { d: 'M-7 .1 Q-3.8-4.2 1-3.2 Q4.9-2.6 7 .6 L5.1 .3 Q.5-3.1-4.5-.6Z', fill: '#574036' },
] as const;

export const mammothEyeTransform = ([x, y, tilt, scale]: readonly [number, number, number, number], offset = 0) =>
  'translate(' + (x + offset) + ' ' + y + ') rotate(' + tilt + ') scale(' + scale + ' 1)';
