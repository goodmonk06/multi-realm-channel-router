import { startServer } from './server';

startServer().catch((error) => {
  console.error('Fatal error during startup:', error);
  process.exit(1);
});
