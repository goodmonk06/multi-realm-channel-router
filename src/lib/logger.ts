type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogContext {
  [key: string]: unknown;
}

class Logger {
  private context: LogContext = {};

  setContext(context: LogContext) {
    this.context = { ...this.context, ...context };
  }

  clearContext() {
    this.context = {};
  }

  private formatMessage(level: LogLevel, message: string, meta?: LogContext) {
    const timestamp = new Date().toISOString();
    const contextData = { ...this.context, ...meta };

    return JSON.stringify({
      timestamp,
      level,
      message,
      ...contextData,
    });
  }

  debug(message: string, meta?: LogContext) {
    if (process.env.NODE_ENV === 'development') {
      console.log(this.formatMessage('debug', message, meta));
    }
  }

  info(message: string, meta?: LogContext) {
    console.log(this.formatMessage('info', message, meta));
  }

  warn(message: string, meta?: LogContext) {
    console.warn(this.formatMessage('warn', message, meta));
  }

  error(message: string, error?: Error | unknown, meta?: LogContext) {
    const errorMeta = error instanceof Error
      ? { error: { message: error.message, stack: error.stack, name: error.name } }
      : { error };

    console.error(this.formatMessage('error', message, { ...errorMeta, ...meta }));
  }
}

export const logger = new Logger();
