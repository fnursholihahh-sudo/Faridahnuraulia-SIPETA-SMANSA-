import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { ReportData } from '../types.ts';
import { formatDateIndo, formatDateTimeIndo } from './api.ts';

/**
 * Menghasilkan dan mengunduh Laporan Rekapitulasi Kunjungan Tamu SMA Negeri 1 Bandung
 * HANYA dalam format PDF ukuran A4 (tanpa mengubah data di database).
 */
export function generateAndDownloadReportPDF(report: ReportData, mode: 'download' | 'print' = 'download'): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;

  // Kop Surat Resmi SMA Negeri 1 Bandung
  doc.setFillColor(15, 41, 82); // Navy #0F2952
  doc.rect(margin, 12, 16, 16, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('SMAN', margin + 8, 19, { align: 'center' });
  doc.text('1 BDG', margin + 8, 24, { align: 'center' });

  doc.setTextColor(11, 30, 61);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(report.settings.schoolName.toUpperCase(), margin + 20, 17);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text(`NPSN: ${report.settings.npsn}  |  ${report.settings.address}`, margin + 20, 21.8);
  doc.text(
    `Telp: ${report.settings.phone}  |  Email: ${report.settings.email}`,
    margin + 20,
    26.2
  );

  // Garis Kop
  doc.setDrawColor(15, 41, 82);
  doc.setLineWidth(0.7);
  doc.line(margin, 31, pageWidth - margin, 31);
  doc.setLineWidth(0.2);
  doc.line(margin, 32.2, pageWidth - margin, 32.2);

  // Judul Laporan
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(11, 30, 61);
  doc.text(
    'LAPORAN REKAPITULASI KUNJUNGAN TAMU',
    pageWidth / 2,
    40,
    { align: 'center' }
  );
  doc.setFontSize(10.5);
  doc.text(
    report.settings.schoolName.toUpperCase(),
    pageWidth / 2,
    45,
    { align: 'center' }
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Periode Laporan: ${report.periodLabel}`, margin, 53);
  doc.text(
    `Tanggal Pembuatan: ${formatDateTimeIndo(report.generatedAt)}`,
    pageWidth - margin,
    53,
    { align: 'right' }
  );

  // Ringkasan Statistik (5 kotak rapi)
  const boxTop = 57;
  const boxGap = 2.5;
  const boxWidth = (pageWidth - margin * 2 - boxGap * 4) / 5;
  const summaryItems = [
    { label: 'Total Pengajuan', value: report.summary.totalRequests },
    { label: 'Disetujui', value: report.summary.approved },
    { label: 'Ditolak', value: report.summary.rejected },
    { label: 'Menunggu', value: report.summary.pending },
    { label: 'Selesai', value: report.summary.completed },
  ];

  summaryItems.forEach((item, idx) => {
    const x = margin + idx * (boxWidth + boxGap);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.25);
    doc.roundedRect(x, boxTop, boxWidth, 14, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 41, 82);
    doc.text(String(item.value), x + boxWidth / 2, boxTop + 6.5, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(71, 85, 105);
    doc.text(item.label, x + boxWidth / 2, boxTop + 11.2, { align: 'center' });
  });

  // Tabel Data Kunjungan
  const bodyRows = report.rows.map((r, idx) => [
    String(idx + 1),
    r.registrationNumber,
    r.fullName,
    r.origin,
    r.purpose,
    formatDateIndo(r.visitDate),
    r.visitTime,
    r.status,
  ]);

  autoTable(doc, {
    startY: boxTop + 19,
    margin: { left: margin, right: margin },
    head: [
      [
        'No.',
        'No. Registrasi',
        'Nama Pengunjung',
        'Asal Instansi',
        'Tujuan Kunjungan',
        'Tanggal',
        'Jam',
        'Status',
      ],
    ],
    body:
      bodyRows.length > 0
        ? bodyRows
        : [
            [
              '-',
              '-',
              'Tidak ada data kunjungan pada periode ini',
              '-',
              '-',
              '-',
              '-',
              '-',
            ],
          ],
    theme: 'grid',
    styles: {
      fontSize: 7.5,
      cellPadding: 2.2,
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
      valign: 'middle',
    },
    headStyles: {
      fillColor: [15, 41, 82],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.2,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 8 },
      1: { cellWidth: 27, fontStyle: 'bold' },
      5: { cellWidth: 23 },
      6: { halign: 'center', cellWidth: 12 },
      7: { cellWidth: 25, fontSize: 6.7 },
    },
  });

  const finalY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120;
  const pageHeight = doc.internal.pageSize.getHeight();

  // Jumlah keseluruhan data
  let footerY = finalY + 6;
  if (footerY + 42 > pageHeight) {
    doc.addPage();
    footerY = 18;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Jumlah keseluruhan data: ${report.rows.length} pengajuan kunjungan`, margin, footerY);

  // Ruang Tanda Tangan / Pengesahan
  const signX = pageWidth - margin - 62;
  const signY = footerY + 10;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Bandung, ${formatDateIndo(report.generatedAt.slice(0, 10))}`, signX, signY);
  doc.text(report.settings.picTitle || 'Petugas / Penanggung Jawab,', signX, signY + 4.8);
  doc.line(signX, signY + 23, signX + 58, signY + 23);
  doc.setFont('helvetica', 'bold');
  doc.text(report.settings.picName || 'SMA Negeri 1 Bandung', signX, signY + 27.5);

  // Footer halaman
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `SIPETA SMANSA — ${report.settings.schoolName} (NPSN ${report.settings.npsn})`,
      margin,
      pageHeight - 8
    );
    doc.text(`Halaman ${i} dari ${totalPages}`, pageWidth - margin, pageHeight - 8, {
      align: 'right',
    });
  }

  if (mode === 'print') {
    doc.autoPrint();
    const blobUrl = doc.output('bloburl');
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.src = String(blobUrl);
    document.body.appendChild(iframe);
    iframe.onload = () => {
      try {
        iframe.contentWindow?.print();
      } catch {
        window.print();
      }
      window.setTimeout(() => {
        iframe.remove();
      }, 60000);
    };
  } else {
    doc.save(`Laporan-SIPETA-SMANSA-${report.period}-${report.startDate}.pdf`);
  }
}
