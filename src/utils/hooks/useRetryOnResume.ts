import { useEffect } from 'react';

export default function useRetryOnResume(retry: (() => void) | undefined) {
  useEffect(() => {
    if (!retry) {
      return;
    }

    let retried = false;
    const resume = () => {
      if (!retried && !document.hidden && navigator.onLine) {
        retried = true;
        retry();
      }
    };
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) {
        resume();
      }
    };

    document.addEventListener('visibilitychange', resume);
    window.addEventListener('online', resume);
    window.addEventListener('pageshow', restore);
    return () => {
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('online', resume);
      window.removeEventListener('pageshow', restore);
    };
  }, [retry]);
}
