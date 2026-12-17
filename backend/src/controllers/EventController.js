import prisma from "../database/prisma.js";
import { logAction } from "../utils/logger.js";
import { encrypt, decrypt } from "../utils/crypto.js";
import { formatCpf, isValidCpf, isValidEmail, normalizeEmail } from "../utils/validators.js";

// CREATE - Criar um novo evento
export const createEvent = async (req, res) => {
  try {
    // 1. Pegamos os dados que o Front-end enviou no 'corpo' da requisição
    const { title, banner, description, date, location } = req.body;

    // 2. Validação básica de segurança
    if (!title || !date || !location) {
      return res.status(400).json({ error: 'Título, data e local são obrigatórios.' });
    }

    // 3. Pedimos ao Prisma para salvar no banco de dados
    const newEvent = await prisma.events.create({
      data: {
        title,
        banner: banner || null,
        description: description || "", // Se vier vazio, salva como texto vazio
        date: new Date(date),           // Converte a string de data para o formato nativo do Date
        location,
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
    )

    // 4. Devolvemos o evento recém-criado com status 201 (Created)
    return res.status(201).json(newEvent);
    
  } catch (error) {
    console.error('Erro ao criar evento:', error);
    return res.status(500).json({ error: 'Erro interno ao criar o evento.' });
  }
};

// READ - Buscar todos os eventos
export const getAllEvents = async (req, res) => {
  try {
    const events = await prisma.events.findMany({
      // Ordenamos para que os eventos mais próximos (data mais antiga/recente) apareçam primeiro
      orderBy: {
        date: 'asc',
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
    const { id } = req.params; // Pegamos o ID da URL

    const event = await prisma.events.findUnique({
      where: { id: Number(id) },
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

// UPDATE - Atualizar as informações de um evento
export const updateEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, banner, description, date, location } = req.body;

    const updatedEvent = await prisma.events.update({
      where: { id: Number(id)},
      data: {
        title,
        description,
        banner,
        // Só tenta converter a data se ela tiver sido enviada
        date: date ? new Date(date) : undefined, 
        location,
      },
    });

    await logAction(
      req.userId,
      'UPDATE',
      'Event',
      updatedEvent.id,
      {
        title: updatedEvent.title,
        message: `Informações do evento "${updatedEvent.title}" atualizadas.`,
      }
    )

    return res.status(200).json(updatedEvent);
  } catch (error) {
    console.error('Erro ao atualizar evento:', error);
    // Erro P2025 do Prisma significa que o ID não existe no banco
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Evento não encontrado para atualização.' });
    }
    return res.status(500).json({ error: 'Erro interno ao atualizar o evento.' });
  }
};

// DELETE - Apagar um evento do banco
export const deleteEvent = async (req, res) => {
  try {
    const { id } = req.params;

    const deletedEvent = await prisma.events.delete({
      where: { id: Number(id) },
    });

    await logAction(
      req.userId,
      'DELETE',
      'Event',
      deletedEvent.id,
      {
        title: deletedEvent.title,
        message: `Evento "${deletedEvent.title}" excluído.`,
      }
    )

    return res.status(200).json({ message: 'Evento deletado com sucesso.' });
  } catch (error) {
    console.error('Erro ao deletar evento:', error);
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Evento não encontrado para deleção.' });
    }
    return res.status(500).json({ error: 'Erro interno ao deletar o evento.' });
  }
};

export const registerForEvent = async (req, res) =>{
  try{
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

    // CPF fica criptografado (não dá para consultar direto no banco),
    // então a checagem de duplicidade compara os valores já descriptografados.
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

    // Não devolve os dados pessoais na resposta
    res.status(201).json({ message: "Inscrição realizada com sucesso!", inscricao: { id: novaInscricao.id } });
  } catch(error){
    console.error('Erro ao realizar inscrição:', error);
    res.status(500).json({error: "Erro ao realizar inscrição"});
  }
};

// Evita "CSV injection" (células que começam com = + - @ viram fórmulas no Excel)
const csvCell = (value) => {
  let texto = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
  return `"${texto.replace(/"/g, '""')}"`;
};

export const exportRegistrations = async (req, res) =>{
  try{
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

    // BOM para o Excel abrir acentos corretamente
    const csv = '\uFEFF' + linhas.map(l => l.map(csvCell).join(';')).join('\n') + '\n';

    // Exportar dados pessoais (LGPD) fica registrado no histórico de ações
    const nomeEvento = evento?.title || `Evento #${id}`;
    await logAction(req.userId, 'EXPORT', 'EventRegistration', id, {
      title: nomeEvento,
      message: `Lista com ${inscricoes.length} inscrito(s) do evento "${nomeEvento}" exportada em CSV.`,
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="inscritos_evento_${id}.csv"`);
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).send(csv);
  } catch(error){
    console.error('Erro ao exportar inscritos:', error);
    res.status(500).json({error: "Erro ao exportar o documento."});
  }
};
