/** What this computer keeps from one time to the next besides the layouts: how loud it is to be, how finely things are drawn, and the like. Where nothing may be kept, there never is anything. */

export function recall(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function jot(key: string, text: string): void {
  try {
    localStorage.setItem(key, text);
  } catch {
    // not kept, then
  }
}
