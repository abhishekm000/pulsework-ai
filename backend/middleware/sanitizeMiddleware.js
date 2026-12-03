const stripDangerousText = (value) => {
  return value
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<\/?[^>]+(>|$)/g, "")
    .replace(/\0/g, "")
    .trim();
};

/**
 * Recursively strips MongoDB operators ($, .) and sanitizes strings in place.
 */
const sanitizeValue = (input, keyName = "") => {
  if (typeof input === "string") {
    // Keep password exact characters except null bytes; sanitize all other text fields
    return keyName === "password"
      ? input.replace(/\0/g, "")
      : stripDangerousText(input);
  }

  if (Array.isArray(input)) {
    return input.map((item) => sanitizeValue(item));
  }

  if (input && typeof input === "object" && !(input instanceof Date)) {
    const clean = {};
    for (const [key, val] of Object.entries(input)) {
      if (key.startsWith("$") || key.includes(".")) {
        continue;
      }
      clean[key] = sanitizeValue(val, key);
    }
    return clean;
  }

  return input;
};

const sanitizeObjectInPlace = (target) => {
  if (!target || typeof target !== "object") return;
  for (const key of Object.keys(target)) {
    if (key.startsWith("$") || key.includes(".")) {
      delete target[key];
      continue;
    }
    target[key] = sanitizeValue(target[key], key);
  }
};

const sanitizeInputs = (req, _res, next) => {
  if (req.body && typeof req.body === "object") {
    req.body = sanitizeValue(req.body);
  }
  if (req.params && typeof req.params === "object") {
    sanitizeObjectInPlace(req.params);
  }
  if (req.query && typeof req.query === "object") {
    sanitizeObjectInPlace(req.query);
  }
  next();
};

const pickAllowedFields = (source = {}, allowedFields = []) => {
  const result = {};
  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(source, field)) {
      result[field] = source[field];
    }
  }
  return result;
};

module.exports = {
  sanitizeInputs,
  pickAllowedFields,
};
