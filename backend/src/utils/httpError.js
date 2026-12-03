// Small helper to throw errors that carry an HTTP status code
class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
module.exports = HttpError;
