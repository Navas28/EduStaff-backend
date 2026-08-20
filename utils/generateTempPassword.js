const crypto = require("crypto");

const WORDS = ["Swift", "Bright", "Bold", "Calm", "Sharp", "Quick", "Solid", "Prime"];
const SYMBOLS = "!@#$%";

const generateTempPassword = () => {
  const word = WORDS[crypto.randomInt(WORDS.length)];
  const symbol = SYMBOLS[crypto.randomInt(SYMBOLS.length)];
  const digits = crypto.randomInt(1000, 9999);
  return `${word}${symbol}${digits}`;
};

module.exports = generateTempPassword;
