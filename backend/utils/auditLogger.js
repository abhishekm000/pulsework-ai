const AuditLog = require("../models/AuditLog");

const recordAuditLog = async ({
  req = null,
  actor = null,
  action,
  resourceType,
  resourceId = "",
  details = {},
  status = "success",
}) => {
  try {
    const actorUser = actor || req?.user || null;
    const ipAddress =
      req?.headers?.["x-forwarded-for"]?.split(",")[0]?.trim() ||
      req?.ip ||
      req?.socket?.remoteAddress ||
      "Unknown";

    await AuditLog.create({
      actorId: actorUser?._id || actorUser?.id || null,
      actorEmail: actorUser?.email || "system",
      actorRole: actorUser?.role || "system",
      action,
      resourceType,
      resourceId: resourceId ? String(resourceId) : "",
      details,
      ipAddress,
      status,
    });
  } catch (err) {
    // Audit logging should never crash the primary request
    console.error("AuditLog write failed:", err.message);
  }
};

module.exports = { recordAuditLog };
