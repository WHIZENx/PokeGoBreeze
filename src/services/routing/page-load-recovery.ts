import { isTransientApiError } from '../api/api-error';

export async function retryTransientRead<T>(read: () => Promise<T>, signal: AbortSignal): Promise<T> {
  try {
    return await read();
  } catch (error) {
    if (signal.aborted || !navigator.onLine || document.hidden || !isTransientApiError(error)) {
      throw error;
    }
    await new Promise((resolve) => window.setTimeout(resolve, 500));
    signal.throwIfAborted();
    if (!navigator.onLine || document.hidden) {
      throw error;
    }
    return read();
  }
}

export function isPageAssetLoadError(error: unknown): boolean {
  return (
    error instanceof Error &&
    /failed to fetch dynamically imported module|error loading dynamically imported module|importing a module script failed|unable to preload css/i.test(
      error.message
    )
  );
}

export function reloadForPageAsset(): boolean {
  if (!navigator.onLine || document.hidden) {
    return false;
  }

  const key = 'pokego-page-asset-reload';
  try {
    // The built module URL identifies the release. Keep the guard across reloads in this tab.
    const build = import.meta.url;
    if (sessionStorage.getItem(key) === build) {
      return false;
    }
    sessionStorage.setItem(key, build);
  } catch {
    return false;
  }

  window.location.reload();
  return true;
}
