export function measureAppLaunchMs(): number {
  try {
    const nav = performance.getEntriesByType('navigation')[0] as any;
    if (nav && nav.domContentLoadedEventEnd) {
      return Math.round(nav.domContentLoadedEventEnd);
    }
    return Math.round(performance.now());
  } catch {
    return 0;
  }
}

export function getDeviceMetrics() {
  return {
    launchMs: measureAppLaunchMs(),
    userAgent: navigator.userAgent,
    screenWidth: window.screen.width,
    screenHeight: window.screen.height,
    memory: (navigator as any).deviceMemory || null,
    cores: navigator.hardwareConcurrency || null,
  };
}

export default measureAppLaunchMs;
