const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

const chunkToWords = (chunk) => {
  if (chunk === 0) return "";
  if (chunk < 20) return ONES[chunk];
  if (chunk < 100) {
    return `${TENS[Math.floor(chunk / 10)]}${chunk % 10 ? ` ${ONES[chunk % 10]}` : ""}`;
  }
  return `${ONES[Math.floor(chunk / 100)]} Hundred${chunk % 100 ? ` ${chunkToWords(chunk % 100)}` : ""}`;
};

const integerToWords = (value) => {
  if (value === 0) return "Zero";

  const SCALES = [
    { value: 1000000000, label: "Billion" },
    { value: 1000000, label: "Million" },
    { value: 1000, label: "Thousand" },
    { value: 1, label: "" },
  ];

  let remaining = value;
  const parts = [];

  for (const { value: scaleValue, label } of SCALES) {
    const count = Math.floor(remaining / scaleValue);
    if (count > 0) {
      parts.push(`${chunkToWords(count)}${label ? ` ${label}` : ""}`);
      remaining %= scaleValue;
    }
  }

  return parts.join(" ").trim();
};

const amountToWords = (amount, currencyLabel = "Rupees") => {
  const rounded = Math.round(amount * 100) / 100;
  const rupees = Math.floor(rounded);
  const paise = Math.round((rounded - rupees) * 100);

  const rupeesWords = `${integerToWords(rupees)} ${currencyLabel}`;
  if (paise === 0) return `${rupeesWords} Only`;

  return `${rupeesWords} and ${integerToWords(paise)} Paise Only`;
};

module.exports = amountToWords;
