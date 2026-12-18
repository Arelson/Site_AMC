import prisma from "../database/prisma.js";
import { logAction } from "../utils/logger.js";
import { encrypt, decrypt } from "../utils/crypto.js";
import { processEventBannerUpload, removeUploadSafe } from "../utils/fileUtils.js";
import { gerarPdfInscritos } from "../utils/eventPdf.js";
import {
  formatCpf,
  isSafeUrl,
  isValidCpf,
  isValidEmail,
  normalizeEmail,
} from "../utils/validators.js";

// CREATE - Criar um novo evento (suporta upload físico de imagem ou URL externa)
export const createEvent = async (req, res) => {
  let bannerSalvo = null;

  try {
    const { title, banner, bannerUrl, description, date, location } = req.body ?? {};

    if (!title || !String(title).trim() || !date || !location || !String(location).trim()) {
      return res.status(400).json({ error: 'Título, data e local são obrigatórios.' });
    }

    const urlInformada = (bannerUrl ?? banner ?? '').trim();
    if (!req.file && urlInformada && !isSafeUrl(urlInformada)) {
      return res.status(400).json({ error: 'A URL do banner deve começar com http:// ou https://.' });
    }

    let bannerFinal = urlInformada || null;
    if (req.file) {
      bannerSalvo = await processEventBannerUpload(req.file);
      bannerFinal = bannerSalvo;
    }

    const newEvent = await prisma.events.create({
      data: {
        title: String(title).trim().slice(0, 200),
        banner: bannerFinal,
        description: description || "",
        date: new Date(date),
        location: String(location).trim().slice(0, 200),
      },
    });

    const dataEventoBr = new Date(newEvent.date).toLocaleDateString('pt-BR');
    await logAction(
      req.userId,
      'CREATE',
      'Event',
      newEvent.id,
      {
        title: newEvent.title,
        message: `Evento "${newEvent.title}" criado para ${dataEventoBr} (${newEvent.location}).`,
      }
    );

    return res.status(201).json(newEvent);
  } catch (error) {
    if (bannerSalvo) await removeUploadSafe(bannerSalvo);
    if (error.status === 400 && error.expose) {
      return res.status(400).json({ error: error.message });
    }
    console.error('Erro ao criar evento:', error);
    return res.status(500).json({ error: 'Erro interno ao criar o evento.' });
  }
};

// READ - Buscar todos os eventos (com contagem de inscritos para a gestão)
export const getAllEvents = async (req, res) => {
  try {
    const events = await prisma.events.findMany({
      orderBy: { date: 'asc' },
      include: {
        _count: {
          select: { registrations: true },
        },
      },
    });

    return res.status(200).json(events);
  } catch (error) {
    console.error('Erro ao buscar eventos:', error);
    return res.status(500).json({ error: 'Erro interno ao buscar os eventos.' });
  }
};

// READ - Buscar um evento específico pelo ID
export const getEventById = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'ID de evento inválido.' });
    }

    const event = await prisma.events.findUnique({
      where: { id },
      include: {
        _count: {
          select: { registrations: true },
        },
      },
    });

    if (!event) {
      return res.status(404).json({ error: 'Evento não encontrado.' });
    }

    return res.status(200).json(event);
  } catch (error) {
    console.error('Erro ao buscar evento:', error);
    return res.status(500).json({ error: 'Erro interno ao buscar o evento.' });
  }
};

// UPDATE - Atualizar as informações e o banner do evento
export const updateEvent = async (req, res) => {
  let novoBannerSalvo = null;

  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'ID de evento inválido.' });
    }

    const { title, banner, bannerUrl, description, date, location, removeBanner } = req.body ?? {};
    const querRemoverBanner = removeBanner === true || removeBanner === 'true';

    const eventoAntigo = await prisma.events.findUnique({
      where: { id },
      select: { id: true, title: true, banner: true },
    });

    if (!eventoAntigo) {
      return res.status(404).json({ error: 'Evento não encontrado para atualização.' });
    }

    let bannerFinal = eventoAntigo.banner;
    let deveApagarBannerAntigo = false;

    if (req.file) {
      novoBannerSalvo = await processEventBannerUpload(req.file);
      bannerFinal = novoBannerSalvo;
      deveApagarBannerAntigo = true;
    } else if (querRemoverBanner) {
      bannerFinal = null;
      deveApagarBannerAntigo = true;
    } else {
      const urlInformada = bannerUrl !== undefined ? bannerUrl : banner;
      if (urlInformada !== undefined) {
        const urlLimpa = String(urlInformada || '').trim();
        if (urlLimpa === '') {
          bannerFinal = null;
          deveApagarBannerAntigo = Boolean(eventoAntigo.banner);
        } else if (urlLimpa !== eventoAntigo.banner) {
          if (!urlLimpa.startsWith('/uploads/') && !isSafeUrl(urlLimpa)) {
            return res.status(400).json({ error: 'A URL do banner deve começar com http:// ou https://.' });
          }
          bannerFinal = urlLimpa;
          deveApagarBannerAntigo = Boolean(eventoAntigo.banner?.startsWith('/uploads/'));
        }
      }
    }

    const updatedEvent = await prisma.events.update({
      where: { id },
      data: {
        ...(title !== undefined ? { title: String(title).trim().slice(0, 200) } : {}),
        ...(description !== undefined ? { description } : {}),
        banner: bannerFinal,
        ...(date ? { date: new Date(date) } : {}),
        ...(location !== undefined ? { location: String(location).trim().slice(0, 200) } : {}),
      },
    });

    if (deveApagarBannerAntigo && eventoAntigo.banner && eventoAntigo.banner !== bannerFinal) {
      removeUploadSafe(eventoAntigo.banner);
    }

    await logAction(
      req.userId,
      'UPDATE',
      'Event',
      updatedEvent.id,
      {
        title: updatedEvent.title,
        message: `Informações do evento "${updatedEvent.title}" atualizadas${novoBannerSalvo ? ' (banner atualizado)' : ''}.`,
      }
    );

    return res.status(200).json(updatedEvent);
  } catch (error) {
    if (novoBannerSalvo) await removeUploadSafe(novoBannerSalvo);
    if (error.status === 400 && error.expose) {
      return res.status(400).json({ error: error.message });
    }
    console.error('Erro ao atualizar evento:', error);
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Evento não encontrado para atualização.' });
    }
    return res.status(500).json({ error: 'Erro interno ao atualizar o evento.' });
  }
};

// DELETE - Apagar um evento e limpar o banner físico se houver
export const deleteEvent = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'ID de evento inválido.' });
    }

    const deletedEvent = await prisma.events.delete({
      where: { id },
    });

    if (deletedEvent.banner) {
      removeUploadSafe(deletedEvent.banner);
    }

    await logAction(
      req.userId,
      'DELETE',
      'Event',
      deletedEvent.id,
      {
        title: deletedEvent.title,
        message: `Evento "${deletedEvent.title}" excluído.`,
      }
    );

    return res.status(200).json({ message: 'Evento deletado com sucesso.' });
  } catch (error) {
    console.error('Erro ao deletar evento:', error);
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Evento não encontrado para deleção.' });
    }
    return res.status(500).json({ error: 'Erro interno ao deletar o evento.' });
  }
};

export const registerForEvent = async (req, res) => {
  try {
    const eventId = Number(req.params.id);
    const { nome, cpf, matricula, email, telefone } = req.body ?? {};

    if (!Number.isInteger(eventId)) {
      return res.status(400).json({ error: "Evento inválido." });
    }
    if (typeof nome !== 'string' || !nome.trim() || nome.length > 150) {
      return res.status(400).json({ error: "Informe um nome válido." });
    }
    if (!isValidCpf(cpf)) {
      return res.status(400).json({ error: "CPF inválido." });
    }
    const emailNormalizado = normalizeEmail(email);
    if (!isValidEmail(emailNormalizado)) {
      return res.status(400).json({ error: "E-mail inválido." });
    }

    const evento = await prisma.events.findUnique({ where: { id: eventId } });
    if (!evento) {
      return res.status(404).json({ error: "Evento não encontrado." });
    }

    const cpfDigitos = String(cpf).replace(/\D/g, '');
    const existentes = await prisma.eventRegistration.findMany({
      where: { eventId },
      select: { cpf: true },
    });
    if (existentes.some((i) => String(decrypt(i.cpf)).replace(/\D/g, '') === cpfDigitos)) {
      return res.status(409).json({ error: "Este CPF já está inscrito neste evento." });
    }

    const novaInscricao = await prisma.eventRegistration.create({
      data: {
        eventId,
        nome: nome.trim(),
        cpf: encrypt(cpfDigitos),
        email: encrypt(emailNormalizado),
        matricula: matricula ? encrypt(String(matricula).trim().slice(0, 50)) : '',
        telefone: telefone ? encrypt(String(telefone).trim().slice(0, 30)) : null,
      }
    });

    res.status(201).json({ message: "Inscrição realizada com sucesso!", inscricao: { id: novaInscricao.id } });
  } catch (error) {
    console.error('Erro ao realizar inscrição:', error);
    res.status(500).json({ error: "Erro ao realizar inscrição" });
  }
};

// READ (Admin) - Lista inscritos do evento (nome, e-mail, telefone e data)
export const getEventRegistrations = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: "Evento inválido." });
    }

    const [evento, inscricoes] = await Promise.all([
      prisma.events.findUnique({
        where: { id },
        select: { id: true, title: true, date: true, location: true },
      }),
      prisma.eventRegistration.findMany({
        where: { eventId: id },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    if (!evento) {
      return res.status(404).json({ error: "Evento não encontrado." });
    }

    const inscritos = inscricoes.map((i) => ({
      id: i.id,
      nome: i.nome,
      email: decrypt(i.email),
      telefone: decrypt(i.telefone) || '-',
      matricula: decrypt(i.matricula) || '-',
      createdAt: i.createdAt,
    }));

    return res.status(200).json({
      evento,
      totalInscritos: inscritos.length,
      inscritos,
    });
  } catch (error) {
    console.error('Erro ao listar inscritos do evento:', error);
    return res.status(500).json({ error: "Erro ao carregar a lista de inscritos." });
  }
};

// Evita "CSV injection" (células que começam com = + - @ viram fórmulas no Excel)
const csvCell = (value) => {
  let texto = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
  return `"${texto.replace(/"/g, '""')}"`;
};

export const exportRegistrations = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: "Evento inválido." });
    }

    const [evento, inscricoes] = await Promise.all([
      prisma.events.findUnique({ where: { id }, select: { title: true } }),
      prisma.eventRegistration.findMany({
        where: { eventId: id },
        orderBy: { createdAt: 'asc' }
      }),
    ]);

    if (!evento) {
      return res.status(404).json({ error: "Evento não encontrado." });
    }

    const linhas = [['Nome', 'CPF', 'Matricula', 'Email', 'Telefone', 'Data de inscricao']];
    inscricoes.forEach(i => {
      linhas.push([
        i.nome,
        formatCpf(decrypt(i.cpf)),
        decrypt(i.matricula) || '-',
        decrypt(i.email),
        decrypt(i.telefone) || '-',
        new Date(i.createdAt).toLocaleString('pt-BR'),
      ]);
    });

    const csv = '\uFEFF' + linhas.map(l => l.map(csvCell).join(';')).join('\n') + '\n';

    await logAction(req.userId, 'EXPORT', 'EventRegistration', id, {
      title: evento.title,
      message: `Lista com ${inscricoes.length} inscrito(s) do evento "${evento.title}" exportada em CSV.`,
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="inscritos_evento_${id}.csv"`);
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).send(csv);
  } catch (error) {
    console.error('Erro ao exportar inscritos em CSV:', error);
    res.status(500).json({ error: "Erro ao exportar o documento." });
  }
};

// EXPORT PDF (Admin) - Gera e envia o PDF formatado da planilha de inscritos
export const exportRegistrationsPdf = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: "Evento inválido." });
    }

    const [evento, inscricoes] = await Promise.all([
      prisma.events.findUnique({
        where: { id },
        select: { id: true, title: true, date: true, location: true },
      }),
      prisma.eventRegistration.findMany({
        where: { eventId: id },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    if (!evento) {
      return res.status(404).json({ error: "Evento não encontrado." });
    }

    const inscritosDescriptografados = inscricoes.map((i) => ({
      nome: i.nome,
      cpf: formatCpf(decrypt(i.cpf)),
      matricula: decrypt(i.matricula) || '-',
      email: decrypt(i.email),
      telefone: decrypt(i.telefone) || '-',
      createdAt: i.createdAt,
    }));

    const pdfBuffer = await gerarPdfInscritos({
      evento,
      inscritos: inscritosDescriptografados,
    });

    await logAction(req.userId, 'EXPORT', 'EventRegistration', id, {
      title: evento.title,
      message: `Planilha em PDF com ${inscricoes.length} inscrito(s) do evento "${evento.title}" exportada.`,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="inscritos_evento_${id}.pdf"`);
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).send(pdfBuffer);
  } catch (error) {
    console.error('Erro ao exportar inscritos em PDF:', error);
    res.status(500).json({ error: "Erro ao gerar o PDF de inscritos." });
  }
};
