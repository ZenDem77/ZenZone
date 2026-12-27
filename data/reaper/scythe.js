const design = ({ blade = {}, pole = {}, ...settings }) => ({
  head: 76,
  butt: -48,
  core: null,
  second: null,
  ...settings,
  pole: { width: 5, color: '#1b1518', light: '#5d4c52', bone: '#2c2226', crack: '#6d0f19', wrap: '#a5988a', wraps: [[-32, 5], [-5, 5]], spine: [44, 72], step: 8, thorn: 0, ...pole },
  blade: { reach: 84, back: 30, bulge: 24, thick: 21, heel: 14, bones: 4, along: 0.4, thorn: 5, notches: [], steel: '#1d1619', shine: '#4b3b41', edge: '#741220', glint: '#d9a3a0', veins: 0, stain: '#9a1826', drips: false, ...blade },
});

export const REAPER_SCYTHES = {
  base: design({ pole: { spine: [52, 72], color: '#2b2224', wraps: [[-36, 7], [-6, 6], [36, 3]] }, blade: { reach: 80, thick: 18, bones: 3, along: 0.26, thorn: 4, heel: 11, notches: [0.34, 0.62], steel: '#2a2125', edge: '#5c1019', glint: '#bd9a94' } }),
  laughing: design({ head: 78, butt: -50, pole: { spine: [28, 74], wrap: '#741220' }, blade: { reach: 92, back: 36, bulge: 27, thick: 22, bones: 6, along: 0.52, thorn: 6, heel: 16 } }),
  psycho: design({ head: 80, butt: -54, pole: { width: 5.4, spine: [12, 76], thorn: 3, wrap: '#741220', wraps: [[-34, 6], [-5, 4]] }, blade: { reach: 104, back: 44, bulge: 30, thick: 25, bones: 9, along: 0.72, thorn: 9, heel: 22, notches: [0.2, 0.42, 0.66], veins: 3, steel: '#151013' }, second: { reach: 34, back: 6, thick: 10 } }),
  death: design({ head: 82, butt: -58, core: '#e0444e', pole: { width: 5.6, spine: [10, 78], thorn: 4, bone: '#3a2a2f', wrap: '#d8cdbd', wraps: [[-34, 6], [-5, 4]] }, blade: { reach: 118, back: 54, bulge: 34, thick: 28, bones: 11, along: 0.84, thorn: 12, heel: 28, notches: [0.16, 0.34, 0.52, 0.7], veins: 5, steel: '#0f0a0c', edge: '#841523', glint: '#f2d9d2', drips: true }, second: { reach: 48, back: 14, thick: 13 } }),
};
