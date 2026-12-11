import app from './app.js';
import { env } from './config/env.js';

app.listen(env.port, () => {
  console.log(`[TaniLereng API] Server running on http://localhost:${env.port} (${env.nodeEnv})`);
});
