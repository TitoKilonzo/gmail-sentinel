/**
 * logger.js — Structured logging with Winston
 */

const { createLogger, format, transports } = require("winston");
const path = require("path");

const logger = createLogger({
  level: "info",
  format: format.combine(
    format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    format.printf(({ timestamp, level, message }) => {
      return `[${timestamp}] ${level.toUpperCase().padEnd(5)} ${message}`;
    })
  ),
  transports: [
    // Console output
    new transports.Console({
      format: format.combine(
        format.colorize(),
        format.timestamp({ format: "HH:mm:ss" }),
        format.printf(({ timestamp, level, message }) => `[${timestamp}] ${level} ${message}`)
      ),
    }),
    // File output
    new transports.File({
      filename: path.join(__dirname, "../logs/sentinel.log"),
      maxsize: 5 * 1024 * 1024, // 5MB max
      maxFiles: 3,
      tailable: true,
    }),
    // Error-only file
    new transports.File({
      filename: path.join(__dirname, "../logs/errors.log"),
      level: "error",
    }),
  ],
});

module.exports = logger;
