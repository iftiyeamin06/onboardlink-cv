try { process.loadEnvFile(); } catch { /* no .env locally — defaults apply */ }

const { default: app } = await import('./src/app.js');
const { startEmailWorker } = await import('./src/workers/emailWorker.js');

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`OnboardLink listening on http://localhost:${port}`));

// Outbox worker is opt-in so tests/dev servers don't poll.
if (process.env.RUN_WORKER === 'true') startEmailWorker();
