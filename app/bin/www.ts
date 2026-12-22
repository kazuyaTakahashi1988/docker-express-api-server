#!/usr/bin/env node

/**
 * Module dependencies.
 */

import * as http from "http";

import createDebug from "debug";

import app from "../app";

const debug = createDebug("dockerexpressapiserver:server");

/**
 * Get port from environment and store in Express.
 */

const port = normalizePort(process.env.PORT || "3030");
app.set("port", port);

/**
 * Create HTTP server.
 */

const server = http.createServer(app);

/**
 * Listen on provided port, on all network interfaces.
 */

server.listen(port);
server.on("error", onError);
server.on("listening", onListening);

/**
 * Normalize a port into a number, string, or false.
 */

function normalizePort(val) {
  const port = parseInt(val, 10);

  if (isNaN(port)) {
    // named pipe
    return val;
  }

  if (port >= 0) {
    // port number
    return port;
  }

  return false;
}

/**
 * Event listener for HTTP server "error" event.
 */

function onError(error: NodeJS.ErrnoException) {
  if (error.syscall !== "listen") {
    throw error;
  }

  const bind = typeof port === "string" ? "Pipe " + port : "Port " + port;

  const messages = new Map([
    ["EACCES", " requires elevated privileges"],
    ["EADDRINUSE", " is already in use"],
  ]);
  const message = error.code && messages.get(error.code);
  if (!message) {
    throw error;
  }
  console.error(bind + message);
  process.exit(1);
}

/**
 * Event listener for HTTP server "listening" event.
 */

function onListening() {
  const addr = server.address();
  if (!addr) {
    return;
  }
  const bind = typeof addr === "string" ? "pipe " + addr : "port " + addr.port;
  debug("Listening on " + bind);
}
