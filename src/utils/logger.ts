const levelPrefixes: Record<'debug' | 'info' | 'warn' | 'error', string> = {
  debug: '[debug]',
  info: '[info]',
  warn: '[warn]',
  error: '[error]'
};

export interface Logger {
  debug: (message: string) => void;
  info: (message: string) => void;
  warn: (message: string) => void;
  error: (message: string | Error) => void;
}

const formatMessage = (level: keyof typeof levelPrefixes, message: string): string => {
  const stamp = new Date().toISOString();
  return `${stamp} ${levelPrefixes[level]} ${message}`;
};

export const createLogger = (verbose: boolean): Logger => {
  return {
    debug: (message: string) => {
      if (verbose) {
        console.debug(formatMessage('debug', message));
      }
    },
    info: (message: string) => {
      console.info(formatMessage('info', message));
    },
    warn: (message: string) => {
      console.warn(formatMessage('warn', message));
    },
    error: (message: string | Error) => {
      const payload = message instanceof Error ? message.stack ?? message.message : message;
      console.error(formatMessage('error', payload));
    }
  };
};
