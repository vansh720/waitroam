/** localStorage can be blocked, for example in private windows. The app works without it. */
export const storage = {
  get(key: string) {
    try {
      return localStorage.getItem(`waitroam:${key}`);
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    try {
      localStorage.setItem(`waitroam:${key}`, value);
    } catch {
      // Nothing to do: the choice is simply not remembered.
    }
  },
};
