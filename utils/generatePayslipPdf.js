const PDFDocument = require("pdfkit");
const amountToWords = require("./numberToWords");

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const formatCurrency = (amount) => `Rs. ${amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;

const drawTable = (doc, title, rows, startY) => {
  doc.fontSize(11).font("Helvetica-Bold").text(title, 50, startY);
  let y = startY + 20;
  rows.forEach(({ title: rowTitle, amount }) => {
    doc.fontSize(10).font("Helvetica").text(rowTitle, 50, y);
    doc.text(formatCurrency(amount), 400, y, { width: 100, align: "right" });
    y += 18;
  });
  return y;
};

const generatePayslipPdf = (record) => {
  const doc = new PDFDocument({ size: "A4", margin: 50 });

  const staff = record.staffId;
  const user = staff.userId;

  doc.fontSize(18).font("Helvetica-Bold").text("EduStaff", { align: "center" });
  doc.fontSize(10).font("Helvetica").text("School Staff Management System", { align: "center" });
  doc.moveDown();
  doc.fontSize(14).font("Helvetica-Bold").text("Payslip", { align: "center" });
  doc
    .fontSize(10)
    .font("Helvetica")
    .text(`${MONTH_NAMES[record.month - 1]} ${record.year}`, { align: "center" });
  doc.moveDown(1.5);

  doc
    .fontSize(10)
    .font("Helvetica-Bold")
    .text("Staff ID: ", { continued: true })
    .font("Helvetica")
    .text(staff.staffCode);
  doc.font("Helvetica-Bold").text("Name: ", { continued: true }).font("Helvetica").text(user.name);
  doc
    .font("Helvetica-Bold")
    .text("Designation: ", { continued: true })
    .font("Helvetica")
    .text(staff.designation);
  doc.moveDown();

  const earningsRows = [{ title: "Base Salary", amount: record.baseSalary }, ...record.earnings];
  const deductionRows = [...record.deductions];
  if (record.absentDeductionAmount > 0) {
    deductionRows.push({
      title: `Unpaid Absent Days (${record.unpaidAbsentDays})`,
      amount: record.absentDeductionAmount,
    });
  }

  let cursorY = doc.y + 10;
  cursorY = drawTable(doc, "Earnings", earningsRows, cursorY);
  doc.fontSize(10).font("Helvetica-Bold").text("Gross Earnings", 50, cursorY);
  doc.text(formatCurrency(record.grossSalary), 400, cursorY, { width: 100, align: "right" });

  cursorY += 30;
  cursorY = drawTable(doc, "Deductions", deductionRows, cursorY);
  doc.fontSize(10).font("Helvetica-Bold").text("Total Deductions", 50, cursorY);
  doc.text(formatCurrency(record.totalDeductions), 400, cursorY, { width: 100, align: "right" });

  cursorY += 40;
  doc.fontSize(12).font("Helvetica-Bold").text("Net Pay", 50, cursorY);
  doc.text(formatCurrency(record.netSalary), 400, cursorY, { width: 100, align: "right" });

  cursorY += 25;
  doc
    .fontSize(9)
    .font("Helvetica-Oblique")
    .text(`In words: ${amountToWords(record.netSalary)}`, 50, cursorY, { width: 450 });

  doc.end();
  return doc;
};

module.exports = generatePayslipPdf;
