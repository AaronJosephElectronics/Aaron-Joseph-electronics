/**
 * Global fix for controlled <input type="number"> fields across the whole site and all apps.
 *
 * Prevents three frustrating bugs caused by React syncing clamped/fallback numbers back
 * into the DOM while the user is still typing:
 *   1. Clearing a box snaps back to "0" or "0.5" so typing "450" becomes "0450" or "0.5450".
 *   2. Typing digits after a default "0" leaves a stuck leading zero ("0450" instead of "450").
 *   3. Typing a decimal like "0." or clearing to empty gets wiped out before finishing the number.
 *
 * While a number input is focused and being typed into, React's state still updates on every
 * keystroke, while the visible text stays exactly what the user typed (with bogus leading
 * zeros stripped). When the user leaves the field (blur) or presses Enter / Arrow keys,
 * any blank or out-of-range input settles cleanly to the validated React value.
 */

interface Tracker {
  getValue?: () => string;
  setValue?: (value: string) => void;
}

interface TrackedInput extends HTMLInputElement {
  _valueTracker?: Tracker;
}

const INSTALLED_KEY = '__aje_smart_number_inputs_installed__';

export function installSmartNumberInputs(): void {
  if (typeof window === 'undefined' || typeof HTMLInputElement === 'undefined') return;
  const win = window as unknown as Record<string, unknown>;
  if (win[INSTALLED_KEY]) return;
  win[INSTALLED_KEY] = true;

  const proto = HTMLInputElement.prototype;
  const desc = Object.getOwnPropertyDescriptor(proto, 'value');
  if (!desc || !desc.get || !desc.set) return;

  const origGet = desc.get;
  const origSet = desc.set;

  const userEditing = new WeakSet<HTMLInputElement>();
  const pendingValue = new WeakMap<HTMLInputElement, string>();
  let bypassGuard = false;

  const syncTracker = (el: HTMLInputElement, val: string) => {
    const tracker = (el as TrackedInput)._valueTracker;
    if (tracker && typeof tracker.setValue === 'function') {
      tracker.setValue(val);
    }
  };

  Object.defineProperty(proto, 'value', {
    configurable: true,
    enumerable: true,
    get(this: HTMLInputElement) {
      return origGet.call(this);
    },
    set(this: HTMLInputElement, next: unknown) {
      const strVal = next == null ? '' : String(next);
      if (
        !bypassGuard &&
        this.type === 'number' &&
        document.activeElement === this &&
        userEditing.has(this)
      ) {
        const current = origGet.call(this);
        // Remember what React wanted so we can settle cleanly on blur if left blank/invalid
        pendingValue.set(this, strVal);
        // Only suppress overwrites that fight the user's active typing
        if (current !== strVal) {
          syncTracker(this, current);
          return;
        }
      }
      pendingValue.delete(this);
      origSet.call(this, strVal);
    },
  });

  // Strip bogus leading integer zeros (e.g., "04" -> "4", "-04" -> "-4") BEFORE React reads it,
  // while leaving "0", "0.5", and "-0.5" completely intact.
  document.addEventListener(
    'input',
    (event) => {
      const target = event.target;
      if (!(target instanceof HTMLInputElement) || target.type !== 'number') return;
      userEditing.add(target);

      const raw = origGet.call(target);
      if (/^-?0+\d/.test(raw)) {
        const cleaned = raw.replace(/^(-?)0+(\d)/, '$1$2');
        const prevTracker = (target as TrackedInput)._valueTracker?.getValue?.();
        bypassGuard = true;
        try {
          origSet.call(target, cleaned);
        } finally {
          bypassGuard = false;
        }
        // Keep tracker at the pre-input value so React sees the change and fires onChange
        if (prevTracker !== undefined) {
          syncTracker(target, prevTracker);
        }
      }
    },
    true
  );

  // ArrowUp / ArrowDown / Enter should apply the browser/React value immediately
  document.addEventListener(
    'keydown',
    (event) => {
      const target = event.target;
      if (!(target instanceof HTMLInputElement) || target.type !== 'number') return;
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown' || event.key === 'Enter') {
        userEditing.delete(target);
        pendingValue.delete(target);
      }
    },
    true
  );

  // On blur, settle any empty/partial/clamped input cleanly to React's validated value
  document.addEventListener(
    'focusout',
    (event) => {
      const target = event.target;
      if (!(target instanceof HTMLInputElement) || target.type !== 'number') return;
      userEditing.delete(target);

      const pending = pendingValue.get(target);
      pendingValue.delete(target);
      const current = origGet.call(target);

      if (pending !== undefined && (current === '' || target.validity.badInput || current !== pending)) {
        bypassGuard = true;
        try {
          origSet.call(target, pending);
        } finally {
          bypassGuard = false;
        }
        syncTracker(target, pending);
      }
    },
    true
  );
}
