import prisma from "../database/prisma.js";
import { fromPath } from "pdf2pic";
import { logAction } from "../utils/logger.js";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { title } from "process";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const apagarArquivoFisico = (caminhoRelativo) => {

  if (!caminhoRelativo || !caminhoRelativo.startsWith("/uploads")) return;
  
  if (!caminhoRelativo) return;
  try {
    // Remove a barra inicial se existir (Ex: "/uploads/news/arquivo.jpg" vira "uploads/news/arquivo.jpg")
    const urlLimpa = caminhoRelativo.replace(/^\//, "");
    const caminhoAbsoluto = path.resolve(__dirname, "..", '..', '..', urlLimpa);

    if (fs.existsSync(caminhoAbsoluto)) {
      fs.unlinkSync(caminhoAbsoluto);
      console.log(`🗑️ Arquivo apagado do servidor: ${caminhoAbsoluto}`);
    }
  } catch (error) {
    console.error(`Erro ao tentar apagar o arquivo ${caminhoRelativo}:`, error);
  }
};

export const createDocs = async (req, res) => {
    const { titulo, desc, categoria } = req.body;
    const PDFfile = req.file;

    if (!PDFfile) {
        return res.status(400).json({
            error: "O arquivo pdf é obrigatorio",
        });
    }

    const PDFurl = `/uploads/documents/${PDFfile.filename}`
    const nomeAqv = PDFfile.originalname;

    try {
        const newDocs = await prisma.publicDocument.create({
            data: {
                title: titulo,
                description: desc,
                category: categoria,
                fileUrl: PDFurl,
                fileName: nomeAqv,
            },
        });

        await logAction(
            req.userId,
            'CREATE',
            'docs',
            newDocs.id,
            { title: "Documento criado" }
        );
    
        return res.status(201).json(newDocs)
    } catch (e) {
        console.error("Erro ao criar o documento:", e);
        return res.status(500).json({
            error: "Erro interno ao processar o documento.",
        });
    }
};

export const deleteDocs = async (req, res) => {
    const { id } = req.params;
    const DocsID = Number(id);

    if (isNaN(DocsID)) {
        return res.status(400).json({ error: "ID do documento inválido." });
    }

    try {
        const docs = await prisma.publicDocument.findUnique({ where: {id: DocsID} });
        if (!docs) {
            return res.staus(404).json({error: "Documento não encontrado ou ja deletado"})
        }

        apagarArquivoFisico(docs.fileUrl);

        await prisma.publicDocument.delete({ where: { id: Number(DocsID) } });
        
        await logAction(req.userId, "DELETE", "docs", null, {
            title: "Documento deletado",
        });

        return res.status(200).json({
            message: "Documento excluído permanentemente do portal da AMC.",
        });
    } catch (error) {
        console.error("Erro ao deletar o Documento:", error);
        return res
            .status(500)
            .json({ error: "Falha interna ao tentar deletar o registro." });
    }
}

export const listDocuments = async (req, res) => {
    try {
    const { category, search } = req.query;

    const where = {};

    if (category && category !== "Todos") {
        where.category = category;
    }

    if (search) {
        where.OR = [
            { title: { contains: search, mode: "insensitive" } },
            { description: { contains: search, mode: "insensitive" } },
        ];
    }

    const documents = await prisma.publicDocument.findMany({
        where,
        orderBy: { createdAt: "desc" },
    });

    return res.status(200).json(documents);
    } catch (error) {
        console.error("Erro ao listar documentos públicos:", error);
        return res
            .status(500)
            .json({ error: "Erro interno ao buscar documentos." });
    }
};
