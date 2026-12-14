import React, { Fragment } from 'react';
import loading from '../../assets/ui/loading.png';
import './Spinner.scss';
import { clearLocalStorageExcept } from '../../utils/configs/local-storage.config';
import useSpinner from '../../composables/useSpinner';
import BackdropMui from '../Commons/Backdrops/BackdropMui';

const Spinner = ({ loadError, onRetry }: { loadError?: string; onRetry?: () => void }) => {
  const { spinnerIsLoading, spinnerIsError, spinnerMessage } = useSpinner();
  const isError = Boolean(loadError) || spinnerIsError;
  const message = loadError ?? spinnerMessage;

  return (
    <BackdropMui open={spinnerIsLoading || Boolean(loadError)} ariaHidden={!isError}>
      <div className="tw-flex tw-flex-col tw-items-center tw-justify-center">
        <img className={isError ? '' : 'loading'} width={64} height={64} alt="Pokémon Image" src={loading} />
        <span className="caption tw-text-center !tw-text-white text-shadow-black !tw-text-lg">
          <b>
            {isError ? (
              <Fragment>
                Oops
                <br />
                {message ? (
                  <span className="tw-text-error" role="alert">
                    {message}
                  </span>
                ) : (
                  'Something went wrong. Try again.'
                )}
                <button
                  type="button"
                  className="reload-text tw-block tw-w-full"
                  onClick={() => {
                    if (onRetry) {
                      onRetry();
                    } else {
                      clearLocalStorageExcept();
                      window.location.reload();
                    }
                  }}
                >
                  Retry Again
                </button>
              </Fragment>
            ) : (
              <Fragment>
                Loading<span id="p1">.</span>
                <span id="p2">.</span>
                <span id="p3">.</span>
              </Fragment>
            )}
          </b>
        </span>
      </div>
    </BackdropMui>
  );
};

export default Spinner;
