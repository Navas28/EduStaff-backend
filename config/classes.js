const GRADES = [5, 6, 7, 8, 9, 10];
const SECTIONS = ["A", "B", "C", "D"];

const CLASSES = GRADES.flatMap((grade) => SECTIONS.map((section) => `${grade}-${section}`));

module.exports = CLASSES;
