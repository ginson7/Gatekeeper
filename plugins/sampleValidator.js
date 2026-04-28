module.exports = function sampleValidator(req) {
  if (!req.body || typeof req.body.email !== "string" || !req.body.email.includes("@")) {
    throw new Error("Invalid email in request body");
  }
};
