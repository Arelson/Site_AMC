import PDFDocument from 'pdfkit';

const NAVY = '#1a1a40';
const GOLD = '#fcc019';
const TEXT_DARK = '#0f172a';
const TEXT_MUTED = '#475569';
const BORDER = '#cbd5e1';
const ROW_ALT = '#f8fafc';

const truncar = (texto, max) => {
  const s = String(texto ?? '-').replace(/\s+/g, ' ').trim() || '-';
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
};

/**
 * Gera um Buffer PDF (A4 paisagem) com a planilha de inscritos de um evento
 * no padrão visual institucional da AMC.
 */
export const gerarPdfInscritos = ({ evento, inscritos }) =>
  new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      layout: 'landscape',
      margins: { top: 36, bottom: 42, left: 36, right: 36 },
      bufferPages: true,
      info: {
        Title: `Lista de Inscritos - ${evento.title}`,
        Author: 'Academia Maranhense de Ciências (AMC)',
      },
    });

    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const pageWidth = doc.page.width;
    const contentWidth = pageWidth - 72; // margens 36 + 36

    // 1. Cabeçalho institucional
    doc.rect(0, 0, pageWidth, 74).fill(NAVY);
    doc.rect(0, 74, pageWidth, 4).fill(GOLD);

    doc
      .fillColor('#ffffff')
      .font('Helvetica-Bold')
      .fontSize(15)
      .text('ACADEMIA MARANHENSE DE CIÊNCIAS — AMC', 36, 20, { width: contentWidth });

    doc
      .fillColor(GOLD)
      .font('Helvetica-Bold')
      .fontSize(10)
      .text('PLANILHA OFICIAL DE INSCRITOS EM EVENTO', 36, 42, { width: contentWidth });

    // 2. Bloco de metadados do evento
    const dataEvento = evento.date
      ? new Date(evento.date).toLocaleString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : '-';

    let y = 94;
    doc.roundedRect(36, y, contentWidth, 56, 6).fillAndStroke('#f8fafc', BORDER);

    doc
      .fillColor(NAVY)
      .font('Helvetica-Bold')
      .fontSize(12)
      .text(truncar(evento.title, 105), 48, y + 10, { width: contentWidth - 24 });

    doc
      .fillColor(TEXT_MUTED)
      .font('Helvetica')
      .fontSize(9.5)
      .text(
        `Data: ${dataEvento}   •   Local: ${truncar(evento.location, 55)}   •   Total de inscritos: ${inscritos.length}`,
        48,
        y + 32,
        { width: contentWidth - 24 },
      );

    y += 72;

    // 3. Definição das colunas (soma = 770pt em A4 paisagem 842 - 72)
    const colunas = [
      { key: 'num', label: '#', width: 28, align: 'center' },
      { key: 'nome', label: 'Nome Completo', width: 195, align: 'left' },
      { key: 'email', label: 'E-mail', width: 195, align: 'left' },
      { key: 'telefone', label: 'Telefone', width: 102, align: 'left' },
      { key: 'cpf', label: 'CPF', width: 92, align: 'left' },
      { key: 'matricula', label: 'Matrícula', width: 78, align: 'left' },
      { key: 'data', label: 'Inscrição', width: 80, align: 'left' },
    ];

    const desenharCabecalhoTabela = (topY) => {
      doc.rect(36, topY, contentWidth, 24).fill(NAVY);
      let x = 36;
      doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(8.5);
      for (const col of colunas) {
        doc.text(col.label, x + 5, topY + 7, {
          width: col.width - 10,
          align: col.align,
          lineBreak: false,
        });
        x += col.width;
      }
      return topY + 24;
    };

    y = desenharCabecalhoTabela(y);

    if (inscritos.length === 0) {
      doc
        .fillColor(TEXT_MUTED)
        .font('Helvetica-Oblique')
        .fontSize(10)
        .text('Nenhum participante inscrito neste evento até o momento.', 36, y + 20, {
          width: contentWidth,
          align: 'center',
        });
    } else {
      const rowHeight = 23;
      const bottomLimit = doc.page.height - 54;

      inscritos.forEach((item, index) => {
        if (y + rowHeight > bottomLimit) {
          doc.addPage();
          y = 36;
          y = desenharCabecalhoTabela(y);
        }

        if (index % 2 === 1) {
          doc.rect(36, y, contentWidth, rowHeight).fill(ROW_ALT);
        }

        doc
          .moveTo(36, y + rowHeight)
          .lineTo(36 + contentWidth, y + rowHeight)
          .lineWidth(0.5)
          .strokeColor('#e2e8f0')
          .stroke();

        const valores = {
          num: String(index + 1),
          nome: truncar(item.nome, 36),
          email: truncar(item.email, 36),
          telefone: truncar(item.telefone || '-', 18),
          cpf: truncar(item.cpf || '-', 16),
          matricula: truncar(item.matricula || '-', 14),
          data: item.createdAt
            ? new Date(item.createdAt).toLocaleDateString('pt-BR')
            : '-',
        };

        let x = 36;
        doc.fillColor(TEXT_DARK).font('Helvetica').fontSize(8.5);
        for (const col of colunas) {
          doc.text(valores[col.key], x + 5, y + 7, {
            width: col.width - 10,
            align: col.align,
            lineBreak: false,
          });
          x += col.width;
        }

        y += rowHeight;
      });
    }

    // 4. Rodapé em todas as páginas
    const range = doc.bufferedPageRange();
    const geradoEm = new Date().toLocaleString('pt-BR');
    for (let i = range.start; i < range.start + range.count; i++) {
      doc.switchToPage(i);
      const footerY = doc.page.height - 28;
      doc
        .fillColor(TEXT_MUTED)
        .font('Helvetica')
        .fontSize(8)
        .text(`Emitido em ${geradoEm} — Portal AMC`, 36, footerY, {
          width: contentWidth / 2,
          align: 'left',
        })
        .text(`Página ${i + 1} de ${range.count}`, 36 + contentWidth / 2, footerY, {
          width: contentWidth / 2,
          align: 'right',
        });
    }

    doc.end();
  });
