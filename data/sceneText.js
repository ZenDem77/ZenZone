export const SCENE_TEXT = {
  label: { standard: 'Cinematics: {state}', simple: 'Big scenes: {state}' },
  modes: { solid: '3D', flat: '2D' },
  details: {
    solid: { standard: 'Ultimates and story scenes', simple: 'Ultimates and story scenes' },
    flat: { standard: 'Ultimates and story scenes', simple: 'Ultimates and story scenes' },
    missing: { standard: 'This device can’t show 3D, so 2D plays', simple: 'No 3D on this device, so 2D plays' },
    slow: { standard: 'Too slow here, so some play in 2D', simple: '3D is too slow here, so some are 2D' },
    lost: { standard: '3D stopped working, so 2D plays', simple: '3D stopped, so 2D plays' },
  },
  notices: {
    missing: { standard: 'This device can’t show 3D cinematics, so they play in 2D. Damage and rules stay the same.', simple: 'This device can’t show 3D scenes, so they are in 2D. The game plays the same.' },
    slow: { standard: '3D cinematics run too slowly on this device, so some play in 2D. Damage and rules stay the same. To try 3D again, switch Cinematics to 2D and back in the pause menu.', simple: '3D scenes are too slow on this device, so some are in 2D. The game plays the same.' },
    lost: { standard: '3D cinematics stopped working, so they play in 2D for now. To try 3D again, switch Cinematics to 2D and back in the pause menu.', simple: '3D scenes stopped working, so they are in 2D for now. The game plays the same.' },
  },
  loading: { standard: 'Setting the stage', simple: 'Getting the big scenes ready' },
};
