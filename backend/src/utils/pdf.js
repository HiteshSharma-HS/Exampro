import PDFDocument from 'pdfkit';

const fmtTime = (s) => `${Math.floor(s / 60)}m ${s % 60}s`;

export function streamResultPdf(res, { result, exam, student }) {
  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  const safe = exam.title.replace(/[^a-z0-9]+/gi, '-').slice(0, 40);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="ExamPro-Result-${safe}.pdf"`);
  doc.pipe(res);

  doc.rect(0, 0, doc.page.width, 100).fill('#0a1128');
  doc.fillColor('#ffffff').fontSize(26).font('Helvetica-Bold').text('ExamPro', 50, 32);
  doc.fontSize(11).font('Helvetica').fillColor('#93c5fd').text('Official Examination Result', 50, 64);

  doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(18).text(exam.title, 50, 130);
  doc.font('Helvetica').fontSize(11).fillColor('#475569').text(`Subject: ${exam.subject}`, 50, 156);

  const rows = [
    ['Student', student.name],
    ['Email', student.email],
    ['Roll number', student.rollNumber || '-'],
    ['Submitted on', new Date(result.submittedAt).toLocaleString('en-IN')],
    ['Time taken', fmtTime(result.timeTakenSeconds)],
  ];
  let y = 190;
  rows.forEach(([k, v]) => {
    doc.font('Helvetica-Bold').fillColor('#334155').text(k, 50, y, { width: 140 });
    doc.font('Helvetica').fillColor('#0f172a').text(String(v), 200, y);
    y += 22;
  });

  y += 15;
  doc.roundedRect(50, y, 495, 90, 10).fill(result.passed ? '#dcfce7' : '#fee2e2');
  doc.fillColor(result.passed ? '#166534' : '#991b1b').font('Helvetica-Bold').fontSize(30)
    .text(`${result.score} / ${result.totalMarks}`, 70, y + 18);
  doc.fontSize(12).text(`${result.percentage}%  |  ${result.passed ? 'PASSED' : 'NOT PASSED'}`, 70, y + 58);

  y += 120;
  const stats = [
    ['Correct answers', result.correct],
    ['Wrong answers', result.wrong],
    ['Unanswered', result.unanswered],
    ['Negative marking', exam.negativeMarking ? `${exam.negativeMarking * 100}% of question marks` : 'None'],
    ['Pass mark', `${exam.passPercentage}%`],
  ];
  stats.forEach(([k, v]) => {
    doc.font('Helvetica-Bold').fillColor('#334155').fontSize(11).text(k, 50, y, { width: 200 });
    doc.font('Helvetica').fillColor('#0f172a').text(String(v), 260, y);
    y += 22;
  });

  doc.fontSize(9).fillColor('#94a3b8')
    .text('This is a system-generated document from ExamPro. Scores were calculated securely on the server.', 50, 760, { align: 'center', width: 495 });
  doc.end();
}
