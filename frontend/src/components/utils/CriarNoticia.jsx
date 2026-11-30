import React, { useState, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import { TextStyle } from '@tiptap/extension-text-style';
import { FontFamily } from '@tiptap/extension-font-family';
import { Youtube } from '@tiptap/extension-youtube';
import MathExtension from '@aarkue/tiptap-math-extension';
import { 
  Bold, Italic, Underline as UnderlineIcon, Quote, Code, List, 
  ListOrdered, AlignLeft, AlignCenter, AlignRight, AlignJustify, 
  Link as LinkIcon, Video, Image as ImageIcon, Upload, Sigma, ArrowLeft,
  FileText // Adicionado icone para PDF
} from 'lucide-react';
import 'katex/dist/katex.min.css';
import './CriarNoticia.css';

const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// Componente Interno: Barra de Ferramentas do Editor Tiptap
const MenuBar = ({ editor }) => {
  if (!editor) return null;

  const addLink = () => {
    const url = window.prompt('URL do link:');
    if (url) editor.chain().focus().setLink({ href: url }).run();
  };

  const addVideo = () => {
    const url = window.prompt('URL do vídeo do YouTube:');
    if (url) editor.chain().focus().setYoutubeVideo({ src: url }).run();
  };

  const addImageURL = () => {
    const url = window.prompt('URL da Imagem:');
    if (url) editor.chain().focus().setImage({ src: url }).run();
  };

  return (
    <div className="toolbar">
      <div className="toolbar-group">
        <select className="toolbar-select" onChange={(e) => editor.chain().focus().setFontFamily(e.target.value).run()}>
          <option value="">Fonte Padrão</option>
          <option value="Georgia, serif">Serifada (Georgia)</option>
          <option value="monospace">Monospace</option>
        </select>
        <select className="toolbar-select" onChange={(e) => e.target.value === 'p' ? editor.chain().focus().setParagraph().run() : editor.chain().focus().toggleHeading({ level: parseInt(e.target.value) }).run()}>
          <option value="p">Texto Normal</option>
          <option value="1">Título 1</option>
          <option value="2">Título 2</option>
          <option value="3">Título 3</option>
        </select>
      </div>
      
      <div className="toolbar-divider" />
      
      <div className="toolbar-group">
        <button type="button" onClick={() => editor.chain().focus().toggleBold().run()} className={editor.isActive('bold') ? 'is-active' : ''}><Bold size={18} /></button>
        <button type="button" onClick={() => editor.chain().focus().toggleItalic().run()} className={editor.isActive('italic') ? 'is-active' : ''}><Italic size={18} /></button>
        <button type="button" onClick={() => editor.chain().focus().toggleUnderline().run()} className={editor.isActive('underline') ? 'is-active' : ''}><UnderlineIcon size={18} /></button>
      </div>
      
      <div className="toolbar-divider" />
      
      <div className="toolbar-group">
        <button type="button" onClick={() => editor.chain().focus().setTextAlign('left').run()} className={editor.isActive({ textAlign: 'left' }) ? 'is-active' : ''}><AlignLeft size={18} /></button>
        <button type="button" onClick={() => editor.chain().focus().setTextAlign('center').run()} className={editor.isActive({ textAlign: 'center' }) ? 'is-active' : ''}><AlignCenter size={18} /></button>
        <button type="button" onClick={() => editor.chain().focus().setTextAlign('right').run()} className={editor.isActive({ textAlign: 'right' }) ? 'is-active' : ''}><AlignRight size={18} /></button>
        <button type="button" onClick={() => editor.chain().focus().setTextAlign('justify').run()} className={editor.isActive({ textAlign: 'justify' }) ? 'is-active' : ''}><AlignJustify size={18} /></button>
      </div>
      
      <div className="toolbar-divider" />
      
      <div className="toolbar-group">
        <button type="button" onClick={() => editor.chain().focus().toggleBulletList().run()} className={editor.isActive('bulletList') ? 'is-active' : ''}><List size={18} /></button>
        <button type="button" onClick={() => editor.chain().focus().toggleOrderedList().run()} className={editor.isActive('orderedList') ? 'is-active' : ''}><ListOrdered size={18} /></button>
      </div>
      
      <div className="toolbar-divider" />
      
      <div className="toolbar-group">
        <button type="button" onClick={() => editor.chain().focus().toggleBlockquote().run()} className={editor.isActive('blockquote') ? 'is-active' : ''}><Quote size={18} /></button>
        <button type="button" onClick={() => editor.chain().focus().toggleCodeBlock().run()} className={editor.isActive('codeBlock') ? 'is-active' : ''}><Code size={18} /></button>
        <button type="button" onClick={() => editor.chain().focus().insertContent('$$$$').run()} title="Inserir Fórmula Matemática"><Sigma size={18} /></button>
      </div>
      
      <div className="toolbar-divider" />
      
      <div className="toolbar-group">
        <button type="button" onClick={addLink} className={editor.isActive('link') ? 'is-active' : ''}><LinkIcon size={18} /></button>
        <button type="button" onClick={addVideo}><Video size={18} /></button>
        <button type="button" onClick={addImageURL}><ImageIcon size={18} /></button>
      </div>
    </div>
  );
};

export default function CriarNoticia({ voltarParaLista }) {
  const [titulo, setTitulo] = useState('');
  const [conteudo, setConteudo] = useState('');
  
  // Estados para suportar os Arquivos (File Objects)
  const [bannerUrl, setBannerUrl] = useState('');
  const [bannerFile, setBannerFile] = useState(null);
  const [pdfFile, setPdfFile] = useState(null);

  const [categoria, setCategoria] = useState('CIÊNCIA'); // Categoria padrão AMC
  const [tagsExtras, setTagsExtras] = useState('');

  const bannerInputRef = useRef(null);
  const pdfInputRef = useRef(null); // Ref para o arquivo PDF

  const editor = useEditor({
    extensions: [
      StarterKit, Underline, TextStyle, FontFamily,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Link.configure({ openOnClick: false }), Image,
      Youtube.configure({ width: 640, height: 480 }),
      MathExtension.configure({ evaluation: true }),
    ],
    content: '',
    onUpdate: ({ editor }) => setConteudo(editor.getHTML()),
  });

  const handleBannerUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      setBannerFile(file);
      setBannerUrl(''); 
    }
  };

  const handleBannerUrlChange = (e) => {
    setBannerUrl(e.target.value);
    if (bannerFile) setBannerFile(null);
  };

  const handlePdfUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      setPdfFile(file); // Salva o arquivo real PDF para envio
    }
  };

  const handlePublicarNoticia = async () => {
    if (!titulo.trim() || !conteudo || conteudo === '<p></p>') {
      alert("Por favor, preencha o título e o corpo da notícia.");
      return;
    }

    const palavrasChaveFinais = tagsExtras.trim() 
      ? `${categoria}, ${tagsExtras.trim().toUpperCase()}`
      : categoria;

    // Criando o FormData (Necessário para enviar arquivos e texto juntos)
    const formData = new FormData();
    formData.append('titulo', titulo);
    formData.append('corpo', conteudo);
    formData.append('palavrasChave', palavrasChaveFinais);

    // Se o usuário selecionou um arquivo, anexa no FormData. O backend (Multer) pega daqui.
    if (bannerFile) {
      formData.append('banner', bannerFile);
    } else if (bannerUrl) {
      formData.append('bannerUrl', bannerUrl);
    }
    if (pdfFile) {
      formData.append('pdf', pdfFile);
    }

    try {
      const token = localStorage.getItem('token');
      // Ajuste na rota POST caso seja diferente: POST /api/admin/news 
      const response = await fetch(`${apiURL}/api/news/register`, {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`
          // ATENÇÃO: NÃO definimos 'Content-Type' aqui. O Fetch com FormData calcula o "boundary" automaticamente.
        },
        body: formData
      }); 

      if (response.ok) {
        alert('Notícia publicada com sucesso! Ela ficará ativa por 2 anos no portal da AMC.');
        voltarParaLista();
      } else {
        const err = await response.json();
        alert(`Erro ao publicar: ${err.error}`);
      }
    } catch (error) {
      console.error(error);
      alert('Erro ao tentar se conectar com o servidor.');
    }
  };

  return (
    <div className='postagem-container'>
      <main className='conteudo-principal'>
        <header className='header-postagem'>
          <div className="header-esquerda">
            <button className="btn-voltar-seta" onClick={voltarParaLista}>
              <ArrowLeft size={18} /> Voltar
            </button>
            <h1>Nova Notícia AMC</h1>
          </div>
          <button className='btn-publicar' onClick={handlePublicarNoticia}>Publicar Notícia</button>
        </header>

        <div className='card-editor'>
          {/* Título da Notícia */}
          <input 
            type="text" 
            className="input-titulo" 
            placeholder="Digite o título da notícia..." 
            value={titulo} 
            onChange={(e) => setTitulo(e.target.value)} 
          />

          {/* Upload OU URL do Banner + Upload de PDF */}
          <div className='opcoes-extras banner-area' style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <input 
              type="text" 
              className="input-extra" 
              style={{ flex: 2, minWidth: '220px' }}
              placeholder={bannerFile ? `Arquivo selecionado: ${bannerFile.name}` : "Cole a URL da Capa ou carregue um arquivo 👉"} 
              value={bannerUrl} 
              onChange={handleBannerUrlChange} 
              disabled={!!bannerFile}
            />
            
            <button type="button" className="btn-upload-banner" onClick={() => bannerInputRef.current.click()}>
              <Upload size={16} /> {bannerFile ? 'Trocar Capa' : 'Subir Capa'}
            </button>
            {bannerFile && (
              <button 
                type="button" 
                onClick={() => setBannerFile(null)} 
                style={{ backgroundColor: '#ef4444', color: '#fff', border: 'none', borderRadius: '6px', padding: '0 10px', cursor: 'pointer' }}
                title="Remover arquivo de capa"
              >
                ✕
              </button>
            )}
            <input 
              type="file" 
              accept="image/*" 
              ref={bannerInputRef} 
              onChange={handleBannerUpload} 
              style={{ display: 'none' }} 
            />

            {/* Botão para Anexar PDF (Opcional) */}
            <button 
              type="button" 
              className="btn-upload-banner" 
              onClick={() => pdfInputRef.current.click()}
              style={{ backgroundColor: pdfFile ? '#16a34a' : '#475569' }}
            >
              <FileText size={16} /> {pdfFile ? `PDF: ${pdfFile.name}` : 'Anexar PDF (Opcional)'}
            </button>
            {pdfFile && (
              <button 
                type="button" 
                onClick={() => setPdfFile(null)} 
                style={{ backgroundColor: '#ef4444', color: '#fff', border: 'none', borderRadius: '6px', padding: '0 10px', cursor: 'pointer' }}
                title="Remover PDF"
              >
                ✕
              </button>
            )}
            <input 
              type="file" 
              accept="application/pdf" 
              ref={pdfInputRef} 
              onChange={handlePdfUpload} 
              style={{ display: 'none' }} 
            />
          </div>

          {/* Configuração de Categorias AMC e Palavras-chave */}
          <div className='opcoes-extras grid-inputs'>
            <div className="input-group-field">
              <label>Categoria Principal</label>
              <select className="input-extra-select" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                <option value="CIÊNCIA">CIÊNCIA</option>
                <option value="EVENTOS">EVENTOS</option>
                <option value="ACADEMIA">ACADEMIA</option>
                <option value="PARCERIAS">PARCERIAS</option>
                <option value="EDITAIS">EDITAIS</option>
              </select>
            </div>
            <div className="input-group-field">
              <label>Tags Complementares (Separadas por vírgula)</label>
              <input 
                type="text" 
                className="input-extra" 
                placeholder="Ex: INOVAÇÃO, TECNOLOGIA, UFMA" 
                value={tagsExtras} 
                onChange={(e) => setTagsExtras(e.target.value)} 
              />
            </div>
          </div>

          {/* Área Dinâmica do Tiptap */}
          <div className="tiptap-wrapper">
            <MenuBar editor={editor} />
            <EditorContent editor={editor} className="tiptap-editor-area" />
          </div>
        </div>
      </main>
    </div>
  );
}