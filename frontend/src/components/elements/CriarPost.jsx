import './CriarPost.css';
import React, { useState, useEffect, useRef } from 'react';

// Core do Tiptap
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

// Ícones
import { 
  Bold, Italic, Underline as UnderlineIcon, Quote, Code, 
  List, ListOrdered, IndentIncrease, IndentDecrease, 
  AlignLeft, AlignCenter, AlignRight, AlignJustify, 
  Link as LinkIcon, Video, Image as ImageIcon, Upload, Sigma, X
} from 'lucide-react';

import 'katex/dist/katex.min.css';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_BANNER_BYTES = 8 * 1024 * 1024;

// --- COMPONENTE DA BARRA DE FERRAMENTAS ---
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

  const handleImageUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        editor.chain().focus().setImage({ src: e.target.result }).run();
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="toolbar">
      {/* Grupo 1: Fontes e Tamanhos */}
      <div className="toolbar-group">
        <select 
          className="toolbar-select"
          onChange={(e) => editor.chain().focus().setFontFamily(e.target.value).run()}
          value={editor.getAttributes('textStyle').fontFamily || ''}
        >
          <option value="">Fonte Padrão (Sem Serifa)</option>
          <option value="Georgia, serif">Com Serifa</option>
          <option value="monospace">Monospace</option>
        </select>

        <select 
          className="toolbar-select"
          onChange={(e) => {
            const val = e.target.value;
            if (val === 'p') editor.chain().focus().setParagraph().run();
            else editor.chain().focus().toggleHeading({ level: parseInt(val) }).run();
          }}
        >
          <option value="p">Texto Normal</option>
          <option value="1">Título 1</option>
          <option value="2">Título 2</option>
          <option value="3">Título 3</option>
        </select>
      </div>

      <div className="toolbar-divider" />

      {/* Grupo 2: Formatação Básica */}
      <div className="toolbar-group">
        <button onClick={() => editor.chain().focus().toggleBold().run()} className={editor.isActive('bold') ? 'is-active' : ''} title="Negrito"><Bold size={18} /></button>
        <button onClick={() => editor.chain().focus().toggleItalic().run()} className={editor.isActive('italic') ? 'is-active' : ''} title="Itálico"><Italic size={18} /></button>
        <button onClick={() => editor.chain().focus().toggleUnderline().run()} className={editor.isActive('underline') ? 'is-active' : ''} title="Sublinhado"><UnderlineIcon size={18} /></button>
      </div>

      <div className="toolbar-divider" />

      {/* Grupo 3: Alinhamento */}
      <div className="toolbar-group">
        <button onClick={() => editor.chain().focus().setTextAlign('left').run()} className={editor.isActive({ textAlign: 'left' }) ? 'is-active' : ''}><AlignLeft size={18} /></button>
        <button onClick={() => editor.chain().focus().setTextAlign('center').run()} className={editor.isActive({ textAlign: 'center' }) ? 'is-active' : ''}><AlignCenter size={18} /></button>
        <button onClick={() => editor.chain().focus().setTextAlign('right').run()} className={editor.isActive({ textAlign: 'right' }) ? 'is-active' : ''}><AlignRight size={18} /></button>
        <button onClick={() => editor.chain().focus().setTextAlign('justify').run()} className={editor.isActive({ textAlign: 'justify' }) ? 'is-active' : ''}><AlignJustify size={18} /></button>
      </div>

      <div className="toolbar-divider" />

      {/* Grupo 4: Listas e Recuos */}
      <div className="toolbar-group">
        <button onClick={() => editor.chain().focus().toggleBulletList().run()} className={editor.isActive('bulletList') ? 'is-active' : ''} title="Lista Pontos"><List size={18} /></button>
        <button onClick={() => editor.chain().focus().toggleOrderedList().run()} className={editor.isActive('orderedList') ? 'is-active' : ''} title="Lista Numérica"><ListOrdered size={18} /></button>
        <button onClick={() => editor.chain().focus().sinkListItem('listItem').run()} title="Aumentar Recuo (Listas)"><IndentIncrease size={18} /></button>
        <button onClick={() => editor.chain().focus().liftListItem('listItem').run()} title="Diminuir Recuo (Listas)"><IndentDecrease size={18} /></button>
      </div>

      <div className="toolbar-divider" />

      {/* Grupo 5: Blocos Especiais */}
      <div className="toolbar-group">
        <button onClick={() => editor.chain().focus().toggleBlockquote().run()} className={editor.isActive('blockquote') ? 'is-active' : ''} title="Citação"><Quote size={18} /></button>
        <button onClick={() => editor.chain().focus().toggleCodeBlock().run()} className={editor.isActive('codeBlock') ? 'is-active' : ''} title="Bloco de Código"><Code size={18} /></button>
        <button onClick={() => editor.chain().focus().insertContent('$$$$').run()} title="Fórmula Matemática"><Sigma size={18} /></button>
      </div>

      <div className="toolbar-divider" />

      {/* Grupo 6: Mídia */}
      <div className="toolbar-group">
        <button onClick={addLink} className={editor.isActive('link') ? 'is-active' : ''} title="Inserir Link"><LinkIcon size={18} /></button>
        <button onClick={addVideo} title="Inserir Vídeo do Youtube"><Video size={18} /></button>
        <button onClick={addImageURL} title="Imagem por URL"><ImageIcon size={18} /></button>
        <label className="upload-btn" title="Upload de Imagem">
          <Upload size={18} />
          <input type="file" accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
        </label>
      </div>
    </div>
  );
};


// --- COMPONENTE PRINCIPAL ---
export default function CriarPost({ voltarParaLista }) {
  const [titulo, setTitulo] = useState('');
  const [conteudo, setConteudo] = useState('');
  const [palavrasChave, setPalavrasChave] = useState('');
  
  // Estados para gerir os ficheiros físicos
  const [bannerUrl, setBannerUrl] = useState('');
  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState('');
  const [previewErro, setPreviewErro] = useState(false);
  const [pdfFile, setPdfFile] = useState(null);

  const bannerInputRef = useRef(null);
  const pdfInputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (bannerPreview) URL.revokeObjectURL(bannerPreview);
    };
  }, [bannerPreview]);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      TextStyle,
      FontFamily,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Link.configure({ openOnClick: false }),
      Image,
      Youtube.configure({ width: 640, height: 480 }),
      MathExtension,
    ],
    content: '',
    onUpdate: ({ editor }) => {
      setConteudo(editor.getHTML());
    },
  });

  // Funções para capturar os ficheiros físicos
  const handleBannerUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      alert('Envie uma imagem nos formatos JPG, PNG, WEBP ou GIF.');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_BANNER_BYTES) {
      alert('A imagem do banner deve ter no máximo 8 MB.');
      event.target.value = '';
      return;
    }

    if (bannerPreview) URL.revokeObjectURL(bannerPreview);
    setBannerFile(file);
    setBannerPreview(URL.createObjectURL(file));
    setBannerUrl('');
    setPreviewErro(false);
  };

  const handleBannerUrlChange = (e) => {
    const valor = e.target.value;
    setBannerUrl(valor);
    setPreviewErro(false);
    if (bannerFile) {
      if (bannerPreview) URL.revokeObjectURL(bannerPreview);
      setBannerFile(null);
      setBannerPreview('');
      if (bannerInputRef.current) bannerInputRef.current.value = '';
    }
  };

  const handleRemoverBanner = () => {
    if (bannerPreview) URL.revokeObjectURL(bannerPreview);
    setBannerFile(null);
    setBannerPreview('');
    setBannerUrl('');
    setPreviewErro(false);
    if (bannerInputRef.current) bannerInputRef.current.value = '';
  };

  const previewAtivo = bannerPreview || bannerUrl.trim();

  const handlePdfUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      setPdfFile(file);
    }
  };

  const handleSalvar = async () => {
    if (!titulo || conteudo === '' || conteudo === '<p></p>') {
      alert("O título e o conteúdo são obrigatórios.");
      return;
    }

    // Criar o FormData em vez do JSON
    const formData = new FormData();
    formData.append('titulo', titulo);
    formData.append('corpo', conteudo);
    formData.append('palavrasChave', palavrasChave);

    if (bannerFile) {
      formData.append('banner', bannerFile);
    } else if (bannerUrl) {
      formData.append('bannerUrl', bannerUrl);
    }

    if (pdfFile) {
      formData.append('pdf', pdfFile);
    }

    try {
      const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
      const token = localStorage.getItem('token');
      
      const response = await fetch(`${apiURL}/api/posts/register`, {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}` 
          // Omitir o 'Content-Type'. O navegador adiciona automaticamente o multipart/form-data e o boundary
        },
        body: formData
      }); 
      
      if (response.ok) {
        alert('Postagem criada com sucesso!');
        voltarParaLista({ preventDefault: () => {} });
      } else {
        const errorData = await response.json();
        alert(`Erro: ${errorData.error}`);
      }
    } catch (error) {
      console.error("Erro ao salvar:", error);
      alert('Erro na conexão com o servidor');
    }
  }

  return (
    <div className='postagem-container'>
      <main className='conteudo-principal'>
        <header className='header-postagem'>
          <h1>Nova Postagem de Blog</h1>
          <button className='btn-publicar' onClick={handleSalvar}>Publicar Post</button>
        </header>

        <div className='card-editor'>
          <input
            type="text"
            className="input-titulo"
            placeholder="Digite o título aqui ..."
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)} 
          />

          {/* ÁREA DA IMAGEM DE CAPA */}
          <div className='opcoes-extras banner-area'>
            <input 
              type="text" 
              className="input-extra" 
              placeholder={bannerFile ? `Arquivo selecionado: ${bannerFile.name}` : 'URL da Imagem de Capa (Banner)...'} 
              value={bannerUrl} 
              onChange={handleBannerUrlChange} 
              disabled={!!bannerFile}
            />
            <button type="button" className="btn-upload-banner" onClick={() => bannerInputRef.current.click()}>
              <Upload size={18} /> {bannerFile ? 'Trocar Banner' : 'Upload Banner'}
            </button>
            <input 
              type="file" 
              accept="image/jpeg,image/png,image/webp,image/gif" 
              ref={bannerInputRef} 
              onChange={handleBannerUpload} 
              style={{ display: 'none' }} 
            />
          </div>

          {previewAtivo && (
            <div className="banner-preview-box">
              {previewErro ? (
                <div className="banner-preview-erro">
                  Não foi possível carregar a pré-visualização desta imagem. Verifique a URL ou envie um arquivo.
                </div>
              ) : (
                <img
                  src={previewAtivo}
                  alt="Pré-visualização do banner da postagem"
                  className="banner-preview-img"
                  onError={() => setPreviewErro(true)}
                />
              )}
              <div className="banner-preview-bar">
                <span>
                  {bannerFile
                    ? `Arquivo pronto para envio: ${bannerFile.name}`
                    : 'Pré-visualização do banner (URL externa)'}
                </span>
                <button type="button" className="btn-remover-banner" onClick={handleRemoverBanner}>
                  <X size={14} /> Remover banner
                </button>
              </div>
            </div>
          )}

          {/* ÁREA DO PDF (NOVA) */}
          <div className='opcoes-extras banner-area' style={{ backgroundColor: '#f9fafb', borderRadius: '8px' }}>
            <span className="input-extra" style={{ display: 'flex', alignItems: 'center', color: '#4b5563', border: 'none', background: 'transparent' }}>
               {pdfFile ? `PDF selecionado: ${pdfFile.name}` : 'Nenhum PDF anexado (Opcional)'}
            </span>
            <button
              type="button"
              className="btn-upload-banner"
              style={{ backgroundColor: '#dc2626', color: '#ffffff', borderColor: '#dc2626' }}
              onClick={() => pdfInputRef.current.click()}
            >
              <Upload size={18} /> {pdfFile ? 'Substituir PDF' : 'Anexar PDF'}
            </button>
            <input 
              type="file" 
              accept="application/pdf" 
              ref={pdfInputRef} 
              onChange={handlePdfUpload} 
              style={{ display: 'none' }} 
            />
          </div>

          <div className='opcoes-extras'>
            <input 
              type="text" 
              className="input-extra" 
              placeholder="Palavras Chave (Separadas por vírgula)..." 
              value={palavrasChave} 
              onChange={(e) => setPalavrasChave(e.target.value)} 
            />
          </div>

          {/* Editor com Barra Fixa */}
          <div className="tiptap-wrapper">
            <MenuBar editor={editor} />
            <EditorContent editor={editor} className="tiptap-editor-area" />
          </div>
        </div>
      </main>
    </div>
  );
}