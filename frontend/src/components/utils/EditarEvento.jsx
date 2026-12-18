import React, { useState, useRef, useEffect } from 'react';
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
  Link as LinkIcon, Video, Image as ImageIcon, Upload, Sigma, ArrowLeft, X,
} from 'lucide-react';
import 'katex/dist/katex.min.css';
import './CriarEvento.css';

const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const MAX_BANNER_BYTES = 8 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

// Formata Date para o input datetime-local respeitando o fuso horário local
const formatarParaDatetimeLocal = (isoStr) => {
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const resolverBannerUrl = (banner) => {
  if (!banner || !banner.trim()) return '';
  if (banner.startsWith('http') || banner.startsWith('data:image')) return banner;
  return `${apiURL}${banner.startsWith('/') ? '' : '/'}${banner}`;
};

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
        <select className="toolbar-select" onChange={(e) => e.target.value === 'p' ? editor.chain().focus().setParagraph().run() : editor.chain().focus().toggleHeading({ level: parseInt(e.target.value, 10) }).run()}>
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
        <button type="button" onClick={() => editor.chain().focus().insertContent('$$ $$').run()} title="Inserir Fórmula Matemática"><Sigma size={18} /></button>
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

export default function EditarEvento({ eventoId, voltarParaLista }) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [location, setLocation] = useState('');
  const [bannerAtual, setBannerAtual] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState('');
  const [removerBanner, setRemoverBanner] = useState(false);
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const bannerInputRef = useRef(null);

  const editor = useEditor({
    extensions: [
      StarterKit, Underline, TextStyle, FontFamily,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Link.configure({ openOnClick: false }), Image,
      Youtube.configure({ width: 640, height: 480 }),
      MathExtension.configure({ evaluation: false }),
    ],
    content: '',
    onUpdate: ({ editor: ed }) => setDescription(ed.getHTML()),
  });

  useEffect(() => {
    let ativo = true;

    const fetchEvento = async () => {
      try {
        const response = await fetch(`${apiURL}/api/events/${eventoId}`);
        if (!ativo) return;

        if (response.ok) {
          const data = await response.json();
          setTitle(data.title || '');
          setLocation(data.location || '');
          setBannerAtual(data.banner || '');
          setBannerUrl(data.banner && data.banner.startsWith('http') ? data.banner : '');
          setDescription(data.description || '');

          if (data.date) {
            setDate(formatarParaDatetimeLocal(data.date));
          }

          if (editor && data.description) {
            editor.commands.setContent(data.description);
          }
        } else {
          alert('Erro ao buscar dados do evento.');
          voltarParaLista();
        }
      } catch (error) {
        console.error('Erro:', error);
      } finally {
        if (ativo) setLoading(false);
      }
    };

    if (eventoId) {
      fetchEvento();
    }

    return () => {
      ativo = false;
    };
  }, [eventoId, editor, voltarParaLista]);

  useEffect(() => {
    return () => {
      if (bannerPreview) URL.revokeObjectURL(bannerPreview);
    };
  }, [bannerPreview]);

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
    setRemoverBanner(false);
  };

  const handleRemoverBanner = () => {
    if (bannerPreview) URL.revokeObjectURL(bannerPreview);
    setBannerFile(null);
    setBannerPreview('');
    setBannerUrl('');
    setRemoverBanner(true);
    if (bannerInputRef.current) bannerInputRef.current.value = '';
  };

  const handleAtualizarEvento = async () => {
    if (!title.trim() || !date || !location.trim()) {
      alert('Por favor, preencha os campos obrigatórios: Título, Data e Local.');
      return;
    }

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('date', date);
    formData.append('location', location.trim());
    formData.append('description', description);

    if (bannerFile) {
      formData.append('banner', bannerFile);
    } else if (removerBanner) {
      formData.append('removeBanner', 'true');
    } else if (bannerUrl.trim()) {
      formData.append('bannerUrl', bannerUrl.trim());
    }

    setSalvando(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${apiURL}/api/events/${eventoId}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (response.ok) {
        alert('Evento atualizado com sucesso!');
        voltarParaLista();
      } else {
        const err = await response.json().catch(() => ({}));
        alert(`Erro ao atualizar: ${err.error || 'Tente novamente.'}`);
      }
    } catch (error) {
      console.error(error);
      alert('Erro ao tentar se conectar com o servidor.');
    } finally {
      setSalvando(false);
    }
  };

  if (loading) {
    return <div style={{ padding: '2rem', textAlign: 'center' }}>Carregando dados do evento...</div>;
  }

  const previewExibida = removerBanner
    ? ''
    : bannerPreview || (bannerUrl.trim() ? bannerUrl.trim() : resolverBannerUrl(bannerAtual));

  return (
    <div className="postagem-container">
      <main className="conteudo-principal">
        <header className="header-postagem">
          <div className="header-esquerda">
            <button type="button" className="btn-voltar-seta" onClick={voltarParaLista}>
              <ArrowLeft size={18} /> Voltar
            </button>
            <h1>Editar Evento</h1>
          </div>
          <button
            type="button"
            className="btn-publicar"
            onClick={handleAtualizarEvento}
            disabled={salvando}
          >
            {salvando ? 'Salvando...' : 'Salvar Alterações'}
          </button>
        </header>

        <div className="card-editor">
          <input
            type="text"
            className="input-titulo"
            placeholder="Digite o título do evento..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <div className="opcoes-extras banner-area">
            <input
              type="text"
              className="input-extra"
              placeholder={
                bannerFile
                  ? `Novo arquivo: ${bannerFile.name}`
                  : 'Cole uma nova URL de banner ou carregue uma imagem...'
              }
              value={bannerUrl}
              onChange={(e) => {
                if (bannerFile) {
                  if (bannerPreview) URL.revokeObjectURL(bannerPreview);
                  setBannerFile(null);
                  setBannerPreview('');
                  if (bannerInputRef.current) bannerInputRef.current.value = '';
                }
                setRemoverBanner(false);
                setBannerUrl(e.target.value);
              }}
            />
            <button
              type="button"
              className="btn-upload-banner"
              onClick={() => bannerInputRef.current?.click()}
            >
              <Upload size={16} /> Trocar Imagem
            </button>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              ref={bannerInputRef}
              onChange={handleBannerUpload}
              style={{ display: 'none' }}
            />
          </div>

          {previewExibida && (
            <div className="evento-banner-preview-box">
              <img
                src={previewExibida}
                alt="Banner atual do evento"
                className="evento-banner-preview-img"
              />
              <div className="evento-banner-preview-bar">
                <span>
                  {bannerFile ? `Nova imagem selecionada: ${bannerFile.name}` : 'Banner atual do evento'}
                </span>
                <button type="button" className="btn-remover-banner" onClick={handleRemoverBanner}>
                  <X size={14} /> Remover banner
                </button>
              </div>
            </div>
          )}

          <div className="opcoes-extras grid-inputs">
            <div className="input-group-field">
              <label>Data e Hora *</label>
              <input
                type="datetime-local"
                className="input-extra"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="input-group-field">
              <label>Local *</label>
              <input
                type="text"
                className="input-extra"
                placeholder="Ex: Auditório Central"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="tiptap-wrapper">
            <h3 style={{ margin: '10px 15px', color: '#475569', fontSize: '14px' }}>
              Descrição do Evento
            </h3>
            <MenuBar editor={editor} />
            <EditorContent editor={editor} className="tiptap-editor-area" />
          </div>
        </div>
      </main>
    </div>
  );
}
