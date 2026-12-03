const helmet = require("helmet");

const helmetConfig = helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
});

module.exports = helmetConfig;
