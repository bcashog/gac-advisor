import app from "./app";
import { logger } from "./lib/logger";
import { startComlink } from "./comlink/manager";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");

  // Start Comlink in the background — does not block the server
  startComlink().catch((err) => {
    logger.error({ err }, "[comlink] startup error");
  });
});
