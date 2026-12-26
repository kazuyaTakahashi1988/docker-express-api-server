#!/usr/bin/env node

/**
 * Module dependencies.
 */

import * as http from "http";

import createDebug from "debug";

import app from "../app";
import { serverPort as port } from "../config";

const debug = createDebug("dockerexpressapiserver:server");

/**
 * Store the configured port in Express.
 */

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
