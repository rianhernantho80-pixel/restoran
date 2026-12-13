// Light presets = the mood. Story picks one per shot (SHOTS[i].light). Keys are read by applyLight() in main.js.
// day = normal / setup | golden = morning or decline, warm drama | night = calm explanation, quiet
// rain = tense night, storm (rain:1 turns on the rain streaks) | blue = clear vivid sky for the climax / payoff
// Add your own by copying one; every key below is required except gain/lift/sunDisc/sunSize/rain.
export const LIGHTS_LIB = {
  day: { az: 140, el: 46, sky: '#c4d6f2', ground: '#8a8262', hemi: 1.15, sun: '#fff1dc', sunI: 2.5, fog: '#cadcf0', fogNear: 70, fogFar: 900,
    skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.1, waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff', vig: 0.2, shadowExt: 18 },
  golden: { az: 8, el: 9, sky: '#9a90c8', ground: '#6a4c40', hemi: 1.0, sun: '#ffb46c', sunI: 2.9, fog: '#f0b88c', fogNear: 60, fogFar: 760,
    skyTop: '#6f6eb0', skyHor: '#ffc27e', sunDisc: '#fff0c8', sunSize: 0.0035, sat: 1.12, gain: '#fff2e2', waterDeep: '#3d5a86', waterShal: '#d99a6e',
    glint: '#ffe2a8', vig: 0.26, shadowExt: 18 },
  night: { az: 210, el: 38, sky: '#4a5a96', ground: '#2a2c44', hemi: 0.95, sun: '#a9bcff', sunI: 1.5, fog: '#1d2748', fogNear: 40, fogFar: 520,
    skyTop: '#0b1233', skyHor: '#2b3a78', sunDisc: '#e8eeff', sunSize: 0.002, sat: 1.0, gain: '#dfe6ff', waterDeep: '#0f1c3c', waterShal: '#2c4a86',
    glint: '#bcd0ff', vig: 0.34, shadowExt: 18 },
  rain: { az: 200, el: 30, sky: '#56648a', ground: '#2b3042', hemi: 0.9, sun: '#b8c4e8', sunI: 1.1, fog: '#2c3550', fogNear: 25, fogFar: 330,
    skyTop: '#161d36', skyHor: '#4a587e', sat: 0.88, gain: '#d4ddf2', waterDeep: '#18263f', waterShal: '#3b5a80',
    glint: '#9fb4d8', vig: 0.4, shadowExt: 18, rain: 1 },
  blue: { az: 125, el: 55, sky: '#b6d4ff', ground: '#8ea0a8', hemi: 1.25, sun: '#fffaf0', sunI: 2.7, fog: '#bfe0ff', fogNear: 90, fogFar: 1100,
    skyTop: '#1f6fe0', skyHor: '#a8d4ff', sat: 1.22, gain: '#ffffff', waterDeep: '#1b6fa8', waterShal: '#52c4dc',
    glint: '#ffffff', vig: 0.16, shadowExt: 18 },
};
