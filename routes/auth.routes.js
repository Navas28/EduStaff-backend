const express = require("express");
const authenticate = require("../middleware/auth.middleware");
const {
  login,
  logout,
  refreshAccessToken,
  getMe,
  changePassword,
} = require("../controllers/auth.controller");

const router = express.Router();

router.post("/login", login);
router.post("/logout", logout);
router.post("/refresh-token", refreshAccessToken);
router.get("/me", authenticate, getMe);
router.patch("/change-password", authenticate, changePassword);

module.exports = router;
