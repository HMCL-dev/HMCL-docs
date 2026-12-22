<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue';

const props = defineProps<{
  src?: string;
  code?: string;
}>();

let injectedScript: HTMLScriptElement | null = null;
const cleanups: Array<() => void> = [];

onMounted(() => {
  if (typeof window === 'undefined') return;

  if (props.src) {
    const script = document.createElement('script');
    script.src = props.src;
    script.async = false;
    document.body.appendChild(script);
    injectedScript = script;
    return;
  }

  if (props.code) {
    const timeouts = new Set<number>();
    const intervals = new Set<number>();

    const wrappedSetTimeout = ((fn: TimerHandler, delay?: number, ...args: any[]) => {
      const id = window.setTimeout(fn, delay, ...args);
      timeouts.add(id);
      return id;
    }) as typeof window.setTimeout;

    const wrappedClearTimeout = ((id?: number) => {
      if (id !== undefined) timeouts.delete(id);
      window.clearTimeout(id);
    }) as typeof window.clearTimeout;

    const wrappedSetInterval = ((fn: TimerHandler, delay?: number, ...args: any[]) => {
      const id = window.setInterval(fn, delay, ...args);
      intervals.add(id);
      return id;
    }) as typeof window.setInterval;

    const wrappedClearInterval = ((id?: number) => {
      if (id !== undefined) intervals.delete(id);
      window.clearInterval(id);
    }) as typeof window.clearInterval;

    const wrappedDocument = new Proxy(document, {
      get(target, prop) {
        if (prop === 'addEventListener') {
          return (
            type: string,
            listener: EventListenerOrEventListenerObject,
            options?: boolean | AddEventListenerOptions
          ) => {
            if (type === 'DOMContentLoaded' && target.readyState !== 'loading') {
              if (typeof listener === 'function') {
                listener.call(target, new Event('DOMContentLoaded'));
              } else if (listener && typeof listener.handleEvent === 'function') {
                listener.handleEvent(new Event('DOMContentLoaded'));
              }
              return;
            }
            target.addEventListener(type, listener, options);
            cleanups.push(() => target.removeEventListener(type, listener, options));
          };
        }
        const value = Reflect.get(target, prop, target);
        return typeof value === 'function' ? value.bind(target) : value;
      },
    });

    const wrappedWindow = new Proxy(window, {
      get(target, prop) {
        if (prop === 'addEventListener') {
          return (
            type: string,
            listener: EventListenerOrEventListenerObject,
            options?: boolean | AddEventListenerOptions
          ) => {
            if (type === 'load' && target.document.readyState === 'complete') {
              if (typeof listener === 'function') {
                listener.call(target, new Event('load'));
              } else if (listener && typeof listener.handleEvent === 'function') {
                listener.handleEvent(new Event('load'));
              }
              return;
            }
            target.addEventListener(type, listener, options);
            cleanups.push(() => target.removeEventListener(type, listener, options));
          };
        }
        if (prop === 'setTimeout') return wrappedSetTimeout;
        if (prop === 'clearTimeout') return wrappedClearTimeout;
        if (prop === 'setInterval') return wrappedSetInterval;
        if (prop === 'clearInterval') return wrappedClearInterval;
        const value = Reflect.get(target, prop, target);
        return typeof value === 'function' ? value.bind(target) : value;
      },
    });

    cleanups.push(() => {
      for (const id of timeouts) window.clearTimeout(id);
      for (const id of intervals) window.clearInterval(id);
      timeouts.clear();
      intervals.clear();
    });

    try {
      const runner = new Function(
        'window',
        'document',
        'setTimeout',
        'clearTimeout',
        'setInterval',
        'clearInterval',
        props.code
      );
      runner(
        wrappedWindow,
        wrappedDocument,
        wrappedSetTimeout,
        wrappedClearTimeout,
        wrappedSetInterval,
        wrappedClearInterval
      );
    } catch (err) {
      console.error('[ClientScript] Failed to execute inline script:', err);
    }
  }
});

onBeforeUnmount(() => {
  for (const fn of cleanups.splice(0)) {
    fn();
  }
  if (injectedScript) {
    injectedScript.remove();
    injectedScript = null;
  }
});
</script>

<template>
  <span class="hmcl-client-script" style="display: none" aria-hidden="true" />
</template>
