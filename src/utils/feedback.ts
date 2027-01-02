export function playKeyFeedback(...args: any[]) {
  try {
    if (args.some((a) => a === false)) return;
    if (navigator.vibrate) navigator.vibrate(8);
  } catch {}
}

export default playKeyFeedback;
