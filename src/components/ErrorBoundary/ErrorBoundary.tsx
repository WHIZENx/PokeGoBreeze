import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Typography } from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import { VariantType } from '../../enums/type.enum';
import ButtonMui from '../Commons/Buttons/ButtonMui';
import loading from '../../assets/ui/loading.png';

interface Props {
  children: ReactNode;
  fallbackUI?: ReactNode;
  resetKey?: string;
}

interface IState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

class State implements IState {
  hasError = false;
  error: Error | null = null;
  errorInfo: ErrorInfo | null = null;

  static create(result: IState) {
    const obj = new State();
    Object.assign(obj, result);
    return obj;
  }
}

class ErrorBoundary extends Component<Props, IState> {
  constructor(props: Props) {
    super(props);
    this.state = new State();
  }

  static getDerivedStateFromError(error: Error) {
    return State.create({ hasError: true, error, errorInfo: null });
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState(
      State.create({
        hasError: true,
        error,
        errorInfo,
      })
    );
  }

  componentDidUpdate(prevProps: Props) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState(new State());
    }
  }

  handleGoHome = () => {
    window.location.href = '/';
  };

  handleRefresh = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallbackUI) {
        return this.props.fallbackUI;
      }

      return (
        <div className="tw-flex tw-flex-col tw-items-center tw-justify-center tw-text-center tw-p-4 tw-min-h-screen">
          <img width={64} height={64} alt="Pokémon Image" src={loading} />
          <Typography variant="h5" component="h2" gutterBottom>
            Something went wrong
          </Typography>
          <Typography variant="body1" gutterBottom>
            The application encountered an error.
          </Typography>
          <div className="tw-flex tw-gap-2 tw-mt-3">
            <ButtonMui onClick={this.handleGoHome} label="Back to Home" />
            <ButtonMui
              variant={VariantType.Outlined}
              onClick={this.handleRefresh}
              startIcon={<RefreshIcon />}
              label="Refresh Page"
            />
          </div>
          {process.env.REACT_APP_DEPLOYMENT_MODE !== 'production' && (
            <div className="tw-mt-4 tw-max-w-full tw-overflow-auto">
              <Typography variant="subtitle2" component="h3" gutterBottom>
                Error Details:
              </Typography>
              {this.state.error && (
                <pre className="tw-bg-revert tw-p-2 tw-rounded-sm tw-max-w-full tw-overflow-x-auto tw-text-left">
                  {this.state.error.toString()}
                  {this.state.errorInfo?.componentStack}
                </pre>
              )}
            </div>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
