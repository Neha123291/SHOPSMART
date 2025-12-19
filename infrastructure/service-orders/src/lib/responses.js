const jsonResponse = (statusCode, body) => ({
  statusCode,
  headers: {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
    "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
  },
  body: JSON.stringify(body),
});

module.exports = {
  ok: (body) => jsonResponse(200, body),
  created: (body) => jsonResponse(201, body),
  badRequest: (msg) => jsonResponse(400, { error: msg }),
  unauthorized: (msg = "Authentication required") =>
    jsonResponse(401, { error: msg }),
  forbidden: (msg = "Access denied") =>
    jsonResponse(403, { error: msg }),
  notFound: (msg = "Resource not found") =>
    jsonResponse(404, { error: msg }),
  conflict: (msg) => jsonResponse(409, { error: msg }),
  serverError: (err) =>
    jsonResponse(500, { error: "Internal server error" }),
};