const isMac =
  typeof navigator !== 'undefined' &&
  /Mac|iPhone|iPad/.test(navigator.platform);

/** "⌘" on Apple devices, "Ctrl" elsewhere. */
export const MOD_KEY = isMac ? '⌘' : 'Ctrl';
