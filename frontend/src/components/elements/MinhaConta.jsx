import { useState, useEffect, useRef } from 'react';
import {
  User,
  Mail,
  Lock,
  ShieldCheck,
  Camera,
  Trash2,
  RotateCcw,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  X,
  Save,
  Check,
} from 'lucide-react';
import DashboardHeader from '../utils/DashboardHeader';
import './MinhaConta.css';

const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const resolverAvatarUrl = (url) => {
  if (!url || url === 'default.png') return '';
  return url.startsWith('http') ? url : `${apiURL}${url}`;
};

export default function MinhaConta() {
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [fotoAtualUrl, setFotoAtualUrl] = useState('');
  const [fotoFile, setFotoFile] = useState(null);
  const [fotoPreviewLocal, setFotoPreviewLocal] = useState('');
  const [removerFoto, setRemoverFoto] = useState(false);
  const [erroImagem, setErroImagem] = useState(false);

  const [senhaAtual, setSenhaAtual] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mostrarSenhaAtual, setMostrarSenhaAtual] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [mostrarConfirmar, setMostrarConfirmar] = useState(false);

  const [feedback, setFeedback] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    let ativo = true;

    const carregarPerfil = async () => {
      try {
        const response = await fetch(`${apiURL}/api/admin/me`, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        });

        if (!ativo) return;

        if (response.ok) {
          const dados = await response.json();
          setNome(dados.name || '');
          setEmail(dados.email || '');
          setFotoAtualUrl(resolverAvatarUrl(dados.avatarUrl));
          setErroImagem(false);
        }
      } catch (error) {
        console.error('Erro ao buscar os dados do perfil:', error);
        if (ativo) {
          setFeedback({ tipo: 'erro', texto: 'Não foi possível carregar os dados da conta.' });
        }
      } finally {
        if (ativo) setCarregando(false);
      }
    };

    carregarPerfil();
    return () => {
      ativo = false;
    };
  }, []);

  // Libera memória do ObjectURL sempre que a prévia local muda ou o componente desmonta
  useEffect(() => {
    return () => {
      if (fotoPreviewLocal) URL.revokeObjectURL(fotoPreviewLocal);
    };
  }, [fotoPreviewLocal]);

  const handleFotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setFeedback({ tipo: 'erro', texto: 'Envie uma imagem nos formatos JPG, PNG, WEBP ou GIF.' });
      e.target.value = '';
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      setFeedback({ tipo: 'erro', texto: 'A imagem deve ter no máximo 5 MB.' });
      e.target.value = '';
      return;
    }

    if (fotoPreviewLocal) URL.revokeObjectURL(fotoPreviewLocal);
    setFotoFile(file);
    setFotoPreviewLocal(URL.createObjectURL(file));
    setRemoverFoto(false);
    setErroImagem(false);
    setFeedback(null);
  };

  const handleCancelarFoto = () => {
    if (fotoPreviewLocal) URL.revokeObjectURL(fotoPreviewLocal);
    setFotoFile(null);
    setFotoPreviewLocal('');
    setRemoverFoto(false);
    setErroImagem(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemoverFoto = () => {
    if (fotoPreviewLocal) URL.revokeObjectURL(fotoPreviewLocal);
    setFotoFile(null);
    setFotoPreviewLocal('');
    setRemoverFoto(true);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const regrasSenha = {
    tamanho: senha.length >= 8,
    letra: /[a-zA-Z]/.test(senha),
    numero: /\d/.test(senha),
    simbolo: /[\W_]/.test(senha),
    coincide: senha.length > 0 && senha === confirmPassword,
  };

  const avatarExibido = removerFoto ? '' : fotoPreviewLocal || (!erroImagem ? fotoAtualUrl : '');

  const statusAvatar = fotoFile
    ? { classe: 'pendente', texto: 'Nova foto (salve para aplicar)' }
    : removerFoto
    ? { classe: 'removida', texto: 'Foto será removida ao salvar' }
    : fotoAtualUrl && !erroImagem
    ? { classe: 'atual', texto: 'Foto atual' }
    : { classe: 'vazia', texto: 'Sem foto cadastrada' };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);

    if (senha || confirmPassword) {
      if (!senhaAtual) {
        setFeedback({ tipo: 'erro', texto: 'Informe sua senha atual para definir uma nova senha.' });
        return;
      }
      if (senha !== confirmPassword) {
        setFeedback({ tipo: 'erro', texto: 'A nova senha e a confirmação não coincidem.' });
        return;
      }
      if (!regrasSenha.tamanho || !regrasSenha.letra || !regrasSenha.numero || !regrasSenha.simbolo) {
        setFeedback({
          tipo: 'erro',
          texto: 'A nova senha deve ter no mínimo 8 caracteres, com letras, números e símbolos.',
        });
        return;
      }
    }

    const formData = new FormData();
    if (nome.trim()) formData.append('name', nome.trim());
    if (email.trim()) formData.append('email', email.trim());
    if (senha) {
      formData.append('currentPassword', senhaAtual);
      formData.append('password', senha);
    }
    if (fotoFile) {
      formData.append('foto', fotoFile);
    } else if (removerFoto) {
      formData.append('removeAvatar', 'true');
    }

    setSalvando(true);
    try {
      const response = await fetch(`${apiURL}/api/admin/update`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: formData,
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        const userAtualizado = data.user || {};
        if (userAtualizado.name) {
          setNome(userAtualizado.name);
          localStorage.setItem('nomeCompleto', userAtualizado.name);
        }
        if (userAtualizado.email) setEmail(userAtualizado.email);

        if (fotoPreviewLocal) URL.revokeObjectURL(fotoPreviewLocal);
        setFotoFile(null);
        setFotoPreviewLocal('');
        setRemoverFoto(false);
        setErroImagem(false);
        setFotoAtualUrl(resolverAvatarUrl(userAtualizado.avatarUrl));
        if (fileInputRef.current) fileInputRef.current.value = '';

        setSenhaAtual('');
        setSenha('');
        setConfirmPassword('');
        setFeedback({ tipo: 'sucesso', texto: data.message || 'Conta atualizada com sucesso!' });

        window.dispatchEvent(new CustomEvent('amc:account-updated', { detail: userAtualizado }));
      } else {
        setFeedback({
          tipo: 'erro',
          texto: data.error || 'Não foi possível atualizar a conta.',
        });
      }
    } catch (error) {
      console.error('Erro na requisição:', error);
      setFeedback({ tipo: 'erro', texto: 'Erro de conexão com o servidor.' });
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="conta-pagina">

      <div className="conta-container">
        {/* BANNER SUPERIOR COM A FOTO ATUAL */}
        <section className="conta-hero-card">
          <div className="conta-hero-esquerda">
            <div className="conta-hero-avatar">
              {avatarExibido ? (
                <img
                  src={avatarExibido}
                  alt={nome || 'Administrador'}
                  onError={() => setErroImagem(true)}
                />
              ) : (
                (nome || 'A').charAt(0).toUpperCase()
              )}
            </div>
            <div className="conta-hero-info">
              <h2 className="conta-hero-nome">{nome || 'Administrador AMC'}</h2>
              <div className="conta-hero-meta">
                <span className="conta-hero-pill">
                  <ShieldCheck size={13} /> Administrador
                </span>
                {email && <span>{email}</span>}
              </div>
            </div>
          </div>
        </section>

        {/* FORMULÁRIO DE CONTA */}
        <section className="conta-content">
          <div className="conta-card-header">
            <h2 className="conta-content-title">
              <User size={20} /> Configurações da Conta
            </h2>
            <p className="conta-content-subtitle">
              Gerencie sua foto de perfil, informações de acesso e credenciais administrativas.
            </p>
          </div>

          {feedback && (
            <div className={`conta-alerta ${feedback.tipo}`} role="status">
              <div className="conta-alerta-conteudo">
                {feedback.tipo === 'sucesso' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
                <span>{feedback.texto}</span>
              </div>
              <button
                type="button"
                className="conta-alerta-fechar"
                onClick={() => setFeedback(null)}
                aria-label="Fechar aviso"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {carregando ? (
            <div className="conta-loading">Carregando dados da conta...</div>
          ) : (
            <form onSubmit={handleSubmit} className="conta-content-form">
              {/* ÁREA DA FOTO DE PERFIL */}
              <div className="conta-avatar-box">
                <div className="conta-avatar-wrapper">
                  <div className="conta-avatar-circulo">
                    {avatarExibido ? (
                      <img
                        src={avatarExibido}
                        alt="Foto de perfil atual"
                        onError={() => setErroImagem(true)}
                      />
                    ) : (
                      (nome || 'A').charAt(0).toUpperCase()
                    )}
                  </div>

                  <label
                    className="conta-avatar-camera-btn"
                    title="Selecionar nova foto"
                    aria-label="Selecionar nova foto"
                  >
                    <Camera size={17} />
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleFotoChange}
                      style={{ display: 'none' }}
                    />
                  </label>
                </div>

                <div className="conta-avatar-detalhes">
                  <div className="conta-avatar-titulo-row">
                    <span className="conta-avatar-titulo">Foto de Perfil</span>
                    <span className={`conta-avatar-status ${statusAvatar.classe}`}>
                      {statusAvatar.texto}
                    </span>
                  </div>
                  <p className="conta-avatar-dica">
                    Formatos aceitos: JPG, PNG, WEBP ou GIF (máx. 5 MB). A imagem é otimizada
                    automaticamente para carregamento rápido.
                  </p>
                  <div className="conta-avatar-acoes">
                    <button
                      type="button"
                      className="conta-btn-secundario"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Camera size={15} /> {fotoAtualUrl || fotoFile ? 'Alterar foto' : 'Enviar foto'}
                    </button>

                    {(fotoFile || removerFoto) && (
                      <button
                        type="button"
                        className="conta-btn-secundario"
                        onClick={handleCancelarFoto}
                      >
                        <RotateCcw size={15} /> Restaurar atual
                      </button>
                    )}

                    {fotoAtualUrl && !erroImagem && !removerFoto && (
                      <button
                        type="button"
                        className="conta-btn-perigo"
                        onClick={handleRemoverFoto}
                      >
                        <Trash2 size={15} /> Remover foto
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* DADOS BÁSICOS */}
              <div className="conta-grid-2">
                <div className="conta-content-form-item">
                  <label htmlFor="admin-nome">Nome completo</label>
                  <div className="conta-content-form-input">
                    <span className="conta-content-form-input-icon">
                      <User size={18} />
                    </span>
                    <input
                      type="text"
                      id="admin-nome"
                      placeholder="Seu nome completo"
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      maxLength={120}
                      required
                    />
                  </div>
                </div>

                <div className="conta-content-form-item">
                  <label htmlFor="admin-email">E-mail de acesso</label>
                  <div className="conta-content-form-input">
                    <span className="conta-content-form-input-icon">
                      <Mail size={18} />
                    </span>
                    <input
                      type="email"
                      id="admin-email"
                      placeholder="exemplo@amc-ma.org"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>

              {/* SEGURANÇA / ALTERAÇÃO DE SENHA */}
              <div className="conta-secao-divisor">
                <div>
                  <h3 className="conta-secao-subtitulo">
                    <Lock size={16} /> Alterar Senha (opcional)
                  </h3>
                  <p className="conta-secao-desc">
                    Deixe os campos abaixo em branco para manter sua senha atual.
                  </p>
                </div>

                <div className="conta-content-form-item">
                  <label htmlFor="admin-senha-atual">Senha atual</label>
                  <div className="conta-content-form-input">
                    <span className="conta-content-form-input-icon">
                      <ShieldCheck size={18} />
                    </span>
                    <input
                      type={mostrarSenhaAtual ? 'text' : 'password'}
                      id="admin-senha-atual"
                      placeholder="Necessária apenas se for alterar a senha"
                      value={senhaAtual}
                      onChange={(e) => setSenhaAtual(e.target.value)}
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      className="conta-olho-btn"
                      onClick={() => setMostrarSenhaAtual((v) => !v)}
                      aria-label="Mostrar ou ocultar senha atual"
                    >
                      {mostrarSenhaAtual ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                <div className="conta-grid-2">
                  <div className="conta-content-form-item">
                    <label htmlFor="admin-senha-nova">Nova senha</label>
                    <div className="conta-content-form-input">
                      <span className="conta-content-form-input-icon">
                        <Lock size={18} />
                      </span>
                      <input
                        type={mostrarSenha ? 'text' : 'password'}
                        id="admin-senha-nova"
                        placeholder="Digite a nova senha"
                        value={senha}
                        onChange={(e) => setSenha(e.target.value)}
                        autoComplete="new-password"
                      />
                      <button
                        type="button"
                        className="conta-olho-btn"
                        onClick={() => setMostrarSenha((v) => !v)}
                        aria-label="Mostrar ou ocultar nova senha"
                      >
                        {mostrarSenha ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    </div>
                  </div>

                  <div className="conta-content-form-item">
                    <label htmlFor="admin-confirm-senha">Confirmar nova senha</label>
                    <div className="conta-content-form-input">
                      <span className="conta-content-form-input-icon">
                        <Lock size={18} />
                      </span>
                      <input
                        type={mostrarConfirmar ? 'text' : 'password'}
                        id="admin-confirm-senha"
                        placeholder="Repita a nova senha"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        autoComplete="new-password"
                      />
                      <button
                        type="button"
                        className="conta-olho-btn"
                        onClick={() => setMostrarConfirmar((v) => !v)}
                        aria-label="Mostrar ou ocultar confirmação de senha"
                      >
                        {mostrarConfirmar ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    </div>
                  </div>
                </div>

                {(senha.length > 0 || confirmPassword.length > 0) && (
                  <div className="conta-senha-regras">
                    <span className={`conta-senha-regra ${regrasSenha.tamanho ? 'ok' : ''}`}>
                      <Check size={14} /> Mínimo 8 caracteres
                    </span>
                    <span className={`conta-senha-regra ${regrasSenha.letra ? 'ok' : ''}`}>
                      <Check size={14} /> Letras
                    </span>
                    <span className={`conta-senha-regra ${regrasSenha.numero ? 'ok' : ''}`}>
                      <Check size={14} /> Números
                    </span>
                    <span className={`conta-senha-regra ${regrasSenha.simbolo ? 'ok' : ''}`}>
                      <Check size={14} /> Símbolos
                    </span>
                    <span className={`conta-senha-regra ${regrasSenha.coincide ? 'ok' : ''}`}>
                      <Check size={14} /> Senhas coincidem
                    </span>
                  </div>
                )}
              </div>

              <div className="conta-acoes-rodape">
                <button
                  type="submit"
                  className="conta-content-form-button"
                  disabled={salvando}
                >
                  <Save size={17} />
                  {salvando ? 'SALVANDO ALTERAÇÕES...' : 'SALVAR ALTERAÇÕES DA CONTA'}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
