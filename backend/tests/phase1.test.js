const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test_jwt_secret_for_unit_tests";

const {
  ROLES,
  PERMISSIONS,
  normalizeRole,
  getPermissionsForRole,
  hasPermission,
  isAdminRole,
} = require("../config/permissions");
const {
  adminOnly,
  superAdminOnly,
  requireRole,
  requirePermission,
} = require("../middleware/adminMiddleware");
const {
  generateAccessToken,
  generateRefreshToken,
  hashToken,
  generateVerificationToken,
} = require("../utils/generateToken");
const {
  registerSchema,
  loginSchema,
  resetPasswordSchema,
  changePasswordSchema,
} = require("../middleware/validationMiddleware");

describe("Phase 1: RBAC Permissions", () => {
  it("normalizes canonical and legacy roles properly", () => {
    assert.equal(normalizeRole("super_admin"), ROLES.SUPER_ADMIN);
    assert.equal(normalizeRole("SuperAdmin"), ROLES.SUPER_ADMIN);
    assert.equal(normalizeRole("admin"), ROLES.ADMIN);
    assert.equal(normalizeRole("Admin"), ROLES.ADMIN);
    assert.equal(normalizeRole("Manager"), ROLES.ADMIN);
    assert.equal(normalizeRole("Member"), ROLES.USER);
    assert.equal(normalizeRole("Employee"), ROLES.USER);
    assert.equal(normalizeRole(undefined), ROLES.USER);
  });

  it("enforces role permission boundaries", () => {
    assert.equal(hasPermission(ROLES.SUPER_ADMIN, PERMISSIONS.MANAGE_ADMINS), true);
    assert.equal(hasPermission(ROLES.SUPER_ADMIN, PERMISSIONS.MANAGE_AI_CONFIG), true);

    assert.equal(hasPermission(ROLES.ADMIN, PERMISSIONS.MANAGE_ADMINS), false);
    assert.equal(hasPermission(ROLES.ADMIN, PERMISSIONS.MANAGE_TEAMS), true);

    assert.equal(hasPermission(ROLES.USER, PERMISSIONS.MANAGE_ALL_USERS), false);
    assert.equal(hasPermission(ROLES.USER, PERMISSIONS.MANAGE_PERSONAL_TASKS), true);
    assert.equal(hasPermission(ROLES.USER, PERMISSIONS.USE_AI_ASSISTANT), true);

    assert.ok(getPermissionsForRole(ROLES.SUPER_ADMIN).length > getPermissionsForRole(ROLES.ADMIN).length);
    assert.equal(isAdminRole(ROLES.SUPER_ADMIN), true);
    assert.equal(isAdminRole(ROLES.ADMIN), true);
    assert.equal(isAdminRole(ROLES.USER), false);
  });
});

describe("Phase 1: RBAC Middleware", () => {
  const runMiddleware = (mw, user) =>
    new Promise((resolve) => {
      const req = { user };
      mw(req, {}, (err) => resolve(err || null));
    });

  it("adminOnly allows admin and super_admin, blocks user", async () => {
    assert.equal(await runMiddleware(adminOnly, { role: "super_admin" }), null);
    assert.equal(await runMiddleware(adminOnly, { role: "admin" }), null);
    const err = await runMiddleware(adminOnly, { role: "user" });
    assert.equal(err.statusCode, 403);
  });

  it("superAdminOnly allows only super_admin", async () => {
    assert.equal(await runMiddleware(superAdminOnly, { role: "super_admin" }), null);
    const err = await runMiddleware(superAdminOnly, { role: "admin" });
    assert.equal(err.statusCode, 403);
  });

  it("requireRole and requirePermission enforce granular access", async () => {
    const mwRole = requireRole(ROLES.ADMIN, ROLES.SUPER_ADMIN);
    assert.equal(await runMiddleware(mwRole, { role: "admin" }), null);
    assert.equal((await runMiddleware(mwRole, { role: "user" })).statusCode, 403);

    const mwPerm = requirePermission(PERMISSIONS.MANAGE_SYSTEM_SETTINGS);
    assert.equal(await runMiddleware(mwPerm, { role: "super_admin" }), null);
    assert.equal((await runMiddleware(mwPerm, { role: "admin" })).statusCode, 403);
  });
});

describe("Phase 1: Token & Validation Utilities", () => {
  it("generates verifiable JWT access tokens and hashed opaque tokens", () => {
    const token = generateAccessToken("507f1f77bcf86cd799439011", "admin", "sess123");
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: "pulseworks-api",
      audience: "pulseworks-client",
    });
    assert.equal(decoded.id, "507f1f77bcf86cd799439011");
    assert.equal(decoded.role, "admin");
    assert.equal(decoded.sid, "sess123");

    const rt = generateRefreshToken();
    assert.equal(rt.length, 96);
    assert.notEqual(hashToken(rt), rt);
    assert.equal(hashToken(rt), hashToken(rt));

    const vt = generateVerificationToken();
    assert.equal(vt.hash, hashToken(vt.raw));
  });

  it("validates registration, login, and password schemas", () => {
    const validReg = registerSchema.safeParse({
      name: "Alice Johnson",
      email: "ALICE@Example.com",
      password: "Password1!",
    });
    assert.equal(validReg.success, true);
    assert.equal(validReg.data.email, "alice@example.com");

    const weakReg = registerSchema.safeParse({
      name: "Al",
      email: "bad-email",
      password: "weak",
    });
    assert.equal(weakReg.success, false);

    assert.equal(
      loginSchema.safeParse({
        email: "user@example.com",
        password: "Password1!",
        role: "super_admin",
      }).success,
      true
    );

    assert.equal(
      resetPasswordSchema.safeParse({
        token: "1234567890abcdef",
        password: "NewPassword1!",
      }).success,
      true
    );

    assert.equal(
      changePasswordSchema.safeParse({
        currentPassword: "OldPassword1!",
        newPassword: "NewPassword1!",
      }).success,
      true
    );
  });
});
