import { getApiErrorMessage, isTransientApiError } from './services/api/api-error';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { flushSync } from 'react-dom';
import { matchRoutes, Route, Routes, useLocation, useNavigationType, type Location } from 'react-router-dom';

import './App.scss';

import AssistantLauncher from './components/Assistant/AssistantLauncher';
import AssistantProvider from './components/Assistant/AssistantProvider';
import Spinner from './components/Spinner/Spinner';
import { useLocalStorage } from 'usehooks-ts';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import { getDesignThemes } from './utils/models/overrides/themes.model';
import { TypeTheme } from './enums/type.enum';
import { LocalStorageConfig } from './store/constants/local-storage';
import ErrorBoundary from './components/ErrorBoundary/ErrorBoundary';
import { clearLocalStorageExcept } from './utils/configs/local-storage.config';
import { getStyleList } from './utils/helpers/utils';
import { defaultOptions, OptionsContext } from './contexts/options.context';
import useOptionsObserver from './utils/hooks/useOptionsObserver';
import { loadDataDelay } from './utils/helpers/options-context.helpers';
import useTimestamp from './composables/useTimestamp';
import useSpinner from './composables/useSpinner';
import useDevice from './composables/useDevice';
import ResponsiveAppBar from './components/Commons/Navbars/ResponsiveAppBar';
import { SnackbarProvider } from './contexts/snackbar.context';
import { createProgressHelpers, finishStartupProgress } from './utils/helpers/progress-helpers';
import { useDispatch } from 'react-redux';
import useDataStore from './composables/useDataStore';
import { getProcessedDataSectionsForRoute } from './utils/configs/processed-data-routes.config';
import { UnsupportedProcessedDataSchemaError, type ProcessedDataSection } from './services/data/processed-data.service';
import { flushPendingNavigationScroll } from './components/Link/LinkToTop';
import { prepareRouteDetails, resolvePokemonRouteId, type RouteDetails } from './services/routing/detail-route.service';
import { appRoutes, type RenderPage } from './app-routes';
import { isPageAssetLoadError, reloadForPageAsset, retryTransientRead } from './services/routing/page-load-recovery';
import useRetryOnResume from './utils/hooks/useRetryOnResume';

const ColorModeContext = createContext({
  toggleColorMode: () => true,
});

interface LoadFailure {
  scope: string;
  message: string;
  retryOnResume?: boolean;
  reload?: boolean;
}

function RouteReady({ location, resetScroll }: { location: Location; resetScroll: boolean }) {
  const dispatch = useDispatch();
  useLayoutEffect(() => {
    if (resetScroll) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
    flushPendingNavigationScroll();
    finishStartupProgress();
    createProgressHelpers(dispatch).hideProgress();
  }, [dispatch, location, resetScroll]);
  return null;
}

function App() {
  const { timestampGameMaster } = useTimestamp();
  const { startProgress } = useSpinner();
  const { setDevice } = useDevice();
  const navigationType = useNavigationType();
  const location = useLocation();
  const { pathname } = location;
  const { loadProcessedData, loadProcessedSections, pokemonsData } = useDataStore();

  const colorMode = useContext(ColorModeContext);

  const [, setStateTimestamp] = useLocalStorage(LocalStorageConfig.Timestamp, 0);
  const [, setStateVersion] = useLocalStorage(LocalStorageConfig.Version, '');
  const [isBootstrapLoaded, setIsBootstrapLoaded] = useState(false);
  const [loadedRouteDataKey, setLoadedRouteDataKey] = useState<string | null>(null);
  const [displayRoute, setDisplayRoute] = useState<{
    location: Location;
    path: string;
    render: RenderPage;
    details: RouteDetails;
    resetScroll: boolean;
  }>();
  const dispatch = useDispatch();
  const [retryAttempt, setRetryAttempt] = useState(0);
  const [loadFailure, setLoadFailure] = useState<LoadFailure>();

  const [currentVersion, setCurrentVersion] = useState<string>();
  const styleSheet = useRef(getStyleList());
  const routeDataKey = useMemo(() => getProcessedDataSectionsForRoute(pathname).join('|'), [pathname]);
  const previousPath = displayRoute?.location.pathname;
  const sectionScope = `sections:${routeDataKey}`;
  const pageScope = `page:${location.key}`;
  const activeFailure =
    loadFailure && ['bootstrap', sectionScope, pageScope].includes(loadFailure.scope) ? loadFailure : undefined;

  const showLoadFailure = (failure: LoadFailure) => {
    finishStartupProgress();
    createProgressHelpers(dispatch).hideProgress();
    setLoadFailure(failure);
  };

  const retryLoad = useCallback(() => {
    setLoadFailure(undefined);
    createProgressHelpers(dispatch).startProgress();
    setRetryAttempt((attempt) => attempt + 1);
  }, [dispatch]);
  const retryOnResume = useCallback(() => {
    if (activeFailure?.reload) {
      reloadForPageAsset();
    } else {
      retryLoad();
    }
  }, [activeFailure, retryLoad]);
  useRetryOnResume(activeFailure?.retryOnResume ? retryOnResume : undefined);

  useOptionsObserver();

  useLayoutEffect(() => {
    document.getElementById('seo-content')?.remove();
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      clearLocalStorageExcept();
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: 'instant',
      });
    }, 400);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (timestampGameMaster) {
      setStateTimestamp(timestampGameMaster);
    }
  }, [timestampGameMaster]);

  useEffect(() => {
    const currentVersion = process.env.REACT_APP_VERSION;
    setCurrentVersion(currentVersion);
    setStateVersion(currentVersion || '');
  }, []);

  useEffect(() => {
    if (isBootstrapLoaded) {
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    startProgress();
    const timer = window.setTimeout(() => {
      retryTransientRead(loadProcessedData, signal)
        .then((loaded) => {
          if (signal.aborted) {
            return;
          }
          if (loaded) {
            setIsBootstrapLoaded(true);
          } else {
            showLoadFailure({
              scope: 'bootstrap',
              message: 'The Pokémon data service is missing from the Web configuration.',
              reload: true,
            });
          }
        })
        .catch((error: unknown) => {
          if (signal.aborted) {
            return;
          }
          showLoadFailure({
            scope: 'bootstrap',
            message:
              error instanceof UnsupportedProcessedDataSchemaError
                ? 'This version of the app cannot read the server data. Refresh the app and try again.'
                : getApiErrorMessage(error, 'Unable to load Pokémon data.'),
            reload: error instanceof UnsupportedProcessedDataSchemaError,
            retryOnResume: isTransientApiError(error),
          });
        });
    }, loadDataDelay());
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [isBootstrapLoaded, retryAttempt]);

  useEffect(() => {
    if (isBootstrapLoaded && previousPath !== undefined && pathname !== previousPath) {
      startProgress();
    }
  }, [isBootstrapLoaded, pathname, previousPath]);

  useEffect(() => {
    if (!isBootstrapLoaded) {
      return;
    }
    const routeDataSections = routeDataKey.split('|').filter(Boolean) as ProcessedDataSection[];
    if (routeDataSections.length === 0) {
      setLoadedRouteDataKey(routeDataKey);
      return;
    }
    const controller = new AbortController();
    retryTransientRead(() => loadProcessedSections(routeDataSections), controller.signal)
      .then(() => {
        if (!controller.signal.aborted) {
          setLoadFailure((failure) => (failure?.scope === sectionScope ? undefined : failure));
          setLoadedRouteDataKey(routeDataKey);
        }
      })
      .catch((e: unknown) => {
        if (!controller.signal.aborted) {
          showLoadFailure({
            scope: sectionScope,
            message: getApiErrorMessage(e, 'Unable to load the data for this page.'),
            retryOnResume: isTransientApiError(e),
            reload: e instanceof UnsupportedProcessedDataSchemaError,
          });
        }
      });
    return () => controller.abort();
  }, [isBootstrapLoaded, routeDataKey, retryAttempt]);

  useEffect(() => {
    if (!isBootstrapLoaded || displayRoute?.location === location) {
      return;
    }
    const route = matchRoutes(appRoutes, pathname)?.at(-1)?.route;
    if (!route) {
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    const page = route.load();
    if (loadedRouteDataKey !== routeDataKey) {
      // Start downloading the page while its shared sections are still loading.
      void page.catch(() => {});
      return;
    }
    Promise.all([
      page,
      prepareRouteDetails(location, previousPath, (key) => resolvePokemonRouteId(key, pokemonsData), signal),
    ])
      .then(([render, details]) => {
        if (!signal.aborted) {
          setLoadFailure((failure) => (failure?.scope === pageScope ? undefined : failure));
          setDisplayRoute({ location, path: route.path, render, details, resetScroll: navigationType === 'POP' });
        }
      })
      .catch((error: unknown) => {
        if (!signal.aborted) {
          controller.abort();
          const assetError = isPageAssetLoadError(error);
          if (assetError && reloadForPageAsset()) {
            return;
          }
          showLoadFailure({
            scope: pageScope,
            message: getApiErrorMessage(error, 'Unable to open this page. Try again.'),
            reload: assetError,
            retryOnResume: assetError && (document.hidden || !navigator.onLine),
          });
        }
      });
    return () => controller.abort();
  }, [
    displayRoute?.location,
    isBootstrapLoaded,
    loadedRouteDataKey,
    location,
    navigationType,
    pathname,
    pokemonsData,
    previousPath,
    retryAttempt,
    routeDataKey,
  ]);

  useEffect(() => {
    setDevice();
  }, []);

  return (
    <Box className="app-theme-root tw-min-h-full" sx={{ backgroundColor: 'background.default' }}>
      <ResponsiveAppBar toggleColorMode={colorMode.toggleColorMode} version={currentVersion} />
      {displayRoute && (
        <>
          <Routes location={displayRoute.location}>
            <Route
              path={displayRoute.path}
              element={displayRoute.render({
                location: displayRoute.location,
                styleSheet: styleSheet.current,
                details: displayRoute.details,
              })}
            />
          </Routes>
          <RouteReady location={displayRoute.location} resetScroll={displayRoute.resetScroll} />
        </>
      )}
      <AssistantLauncher pathname={pathname} />
      <Spinner
        loadError={activeFailure?.message}
        onRetry={activeFailure && (activeFailure.reload ? () => window.location.reload() : retryLoad)}
      />
    </Box>
  );
}

export default function Main() {
  const { key: locationKey } = useLocation();
  const [mode, setMode] = useLocalStorage(LocalStorageConfig.Theme, TypeTheme.Light);
  const modeRef = useRef(mode);
  const colorMode = useMemo(
    () => ({
      toggleColorMode: () => {
        const nextMode = modeRef.current === TypeTheme.Light ? TypeTheme.Dark : TypeTheme.Light;
        modeRef.current = nextMode;

        const applyTheme = () => flushSync(() => setMode(nextMode));
        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const documentWithTransition = document as Document & {
          startViewTransition?: (update: () => void) => {
            ready: Promise<void>;
            finished: Promise<void>;
          };
        };

        if (!documentWithTransition.startViewTransition || prefersReducedMotion) {
          applyTheme();
          return true;
        }

        document.documentElement.classList.add('theme-view-transition');
        const transition = documentWithTransition.startViewTransition(applyTheme);
        const finishThemeTransition = () => document.documentElement.classList.remove('theme-view-transition');
        transition.ready.then(finishThemeTransition, finishThemeTransition);
        transition.finished.then(finishThemeTransition, finishThemeTransition);
        return true;
      },
    }),
    [setMode]
  );

  const theme = useMemo(() => createTheme(getDesignThemes(mode)), [mode]);

  useLayoutEffect(() => {
    modeRef.current = mode;
    document.documentElement.setAttribute('data-theme', mode);
    document.documentElement.style.colorScheme = mode;
    document
      .querySelector<HTMLMetaElement>('meta[name="theme-color"]')
      ?.setAttribute('content', theme.palette.background.default);
  }, [mode, theme.palette.background.default]);

  return (
    <ColorModeContext.Provider value={colorMode}>
      <ThemeProvider theme={theme}>
        <ErrorBoundary resetKey={locationKey}>
          <OptionsContext.Provider value={defaultOptions}>
            <SnackbarProvider>
              <AssistantProvider>
                <App />
              </AssistantProvider>
            </SnackbarProvider>
          </OptionsContext.Provider>
        </ErrorBoundary>
      </ThemeProvider>
    </ColorModeContext.Provider>
  );
}
