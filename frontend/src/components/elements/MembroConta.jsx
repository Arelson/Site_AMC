import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  Briefcase,
  Armchair,
  Landmark,
  Link2,
  FileText,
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
  ExternalLink,
  Award,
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

export default function MembroConta() {
  const [carregando, setCarregando] = useState(true);
  const [membroId, setMembroId] = useState(null);

  // Perfil público (Member)
  const [nome, setNome] = useState('');
  const [cargo, setCargo] = useState('Membro Efetivo');
  const [cadeiraOcupacao, setCadeiraOcupacao] = useState('');
  const [patronoId, setPatronoId] = useState('');
  const [patronos, setPatronos] = useState([]);
  const [carregandoPatronos, setCarregandoPatronos] = useState(true);
  const [linkLattes, setLinkLattes] = useState('');
  const [linkORCID, setLinkORCID] = useState('');
  const [bio, setBio] = useState('');

  // Conta e foto (User)
  const [fotoAtualUrl, setFotoAtualUrl] = useState('');
  const [fotoFile, setFotoFile] = useState(null);
  const [fotoPreviewLocal, setFotoPreviewLocal] = useState('');
  const [removerFoto, setRemoverFoto] = useState(false);
  const [erroImagem, setErroImagem] = useState(false);
  const [email, setEmail] = useState('');
  const [senhaAtual, setSenhaAtual] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mostrarSenhaAtual, setMostrarSenhaAtual] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [mostrarConfirmar, setMostrarConfirmar] = useState(false);

  const [salvandoPerfil, setSalvandoPerfil] = useState(false);
  const [salvandoConta, setSalvandoConta] = useState(false);
  const [feedbackPerfil, setFeedbackPerfil] = useState(null);
  const [feedbackConta, setFeedbackConta] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    let ativo = true;

    const carregarDados = async () => {
      try {
        // Busca em paralelo: perfil do membro (já com user.avatarUrl/email) e apenas os patronos
        const [resPerfil, resPatronos] = await Promise.all([
          fetch(`${apiURL}/api/auth/profile`, {
            headers: {
              Authorization: `Bearer ${localStorage.getItem('token')}`,
            },
          }),
          fetch(`${apiURL}/api/auth/members?onlyPatronos=true`),
        ]);

        if (!ativo) return;

        let meuMembroId = null;

        if (resPerfil.ok) {
          const dados = await resPerfil.json();
          meuMembroId = dados.id ?? null;
          setMembroId(meuMembroId);

          setNome(dados.name || dados.user?.name || '');
          setCargo(dados.cargo || 'Membro Efetivo');
          setCadeiraOcupacao(
            dados.cadeiraOcupacao ? String(dados.cadeiraOcupacao).replace(/\D/g, '') : '',
          );

          const idPatronoSalvo = dados.patronoId ?? dados.patrono?.id ?? '';
          setPatronoId(idPatronoSalvo ? String(idPatronoSalvo) : '');

          setLinkLattes(dados.linkLattes || '');
          setLinkORCID(dados.linkORCID || '');
          setBio(dados.bio || '');
          setEmail(dados.user?.email || dados.email || '');

          const avatar = dados.user?.avatarUrl || dados.avatarUrl;
          setFotoAtualUrl(resolverAvatarUrl(avatar));
          setErroImagem(false);
        }

        if (resPatronos.ok) {
          const dadosPatronos = await resPatronos.json();
          const lista = Array.isArray(dadosPatronos) ? dadosPatronos : [];
          setPatronos(
            lista.filter((m) => meuMembroId === null || String(m.id) !== String(meuMembroId)),
          );
        }
      } catch (error) {
        console.error('Erro ao buscar os dados do perfil:', error);
        if (ativo) {
          setFeedbackPerfil({ tipo: 'erro', texto: 'Erro ao carregar informações do perfil.' });
        }
      } finally {
        if (ativo) {
          setCarregandoPatronos(false);
          setCarregando(false);
        }
      }
    };

    carregarDados();
    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (fotoPreviewLocal) URL.revokeObjectURL(fotoPreviewLocal);
    };
  }, [fotoPreviewLocal]);

  const ehPatrono = cargo === 'Patrono' || cargo === 'Patronesse';

  const handleCargoChange = (novoCargo) => {
    setCargo(novoCargo);
    if (novoCargo === 'Patrono' || novoCargo === 'Patronesse') {
      setPatronoId('');
    }
  };

  const handleFotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setFeedbackConta({
        tipo: 'erro',
        texto: 'Envie uma imagem nos formatos JPG, PNG, WEBP ou GIF.',
      });
      e.target.value = '';
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      setFeedbackConta({ tipo: 'erro', texto: 'A imagem deve ter no máximo 5 MB.' });
      e.target.value = '';
      return;
    }

    if (fotoPreviewLocal) URL.revokeObjectURL(fotoPreviewLocal);
    setFotoFile(file);
    setFotoPreviewLocal(URL.createObjectURL(file));
    setRemoverFoto(false);
    setErroImagem(false);
    setFeedbackConta(null);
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

  // =========================================================================
  // SUBMIT 1: DADOS DA CONTA & FOTO -> /api/auth/account (FormData)
  // =========================================================================
  const handleSubmitConta = async (e) => {
    e.preventDefault();
    setFeedbackConta(null);

    if (senha || confirmPassword) {
      if (!senhaAtual) {
        setFeedbackConta({
          tipo: 'erro',
          texto: 'Informe sua senha atual para definir uma nova senha.',
        });
        return;
      }
      if (senha !== confirmPassword) {
        setFeedbackConta({ tipo: 'erro', texto: 'A nova senha e a confirmação não coincidem.' });
        return;
      }
      if (!regrasSenha.tamanho || !regrasSenha.letra || !regrasSenha.numero || !regrasSenha.simbolo) {
        setFeedbackConta({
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

    setSalvandoConta(true);
    try {
      const response = await fetch(`${apiURL}/api/auth/account`, {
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
        setFeedbackConta({
          tipo: 'sucesso',
          texto: data.message || 'Dados da conta atualizados com sucesso!',
        });

        window.dispatchEvent(new CustomEvent('amc:account-updated', { detail: userAtualizado }));
      } else {
        setFeedbackConta({
          tipo: 'erro',
          texto: data.error || 'Não foi possível atualizar a conta.',
        });
      }
    } catch (error) {
      console.error('Erro ao atualizar conta:', error);
      setFeedbackConta({ tipo: 'erro', texto: 'Erro de conexão com o servidor.' });
    } finally {
      setSalvandoConta(false);
    }
  };

  // =========================================================================
  // SUBMIT 2: PERFIL PÚBLICO (Member) -> /api/auth/profile (JSON)
  // =========================================================================
  const handleSubmitPerfil = async (e) => {
    e.preventDefault();
    setFeedbackPerfil(null);
    setSalvandoPerfil(true);

    const payload = {
      name: nome.trim(),
      cargo,
      cadeiraOcupacao: cadeiraOcupacao ? cadeiraOcupacao.padStart(2, '0') : '',
      patronoId: !ehPatrono && patronoId ? Number(patronoId) : null,
      linkLattes: linkLattes.trim(),
      linkORCID: linkORCID.trim(),
      bio: bio.trim(),
    };

    try {
      const response = await fetch(`${apiURL}/api/auth/profile`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        if (nome.trim()) localStorage.setItem('nomeCompleto', nome.trim());
        setFeedbackPerfil({
          tipo: 'sucesso',
          texto: data.message || 'Perfil público atualizado com sucesso!',
        });
        window.dispatchEvent(
          new CustomEvent('amc:account-updated', {
            detail: { name: nome.trim(), avatarUrl: data.member?.user?.avatarUrl },
          }),
        );
      } else {
        setFeedbackPerfil({
          tipo: 'erro',
          texto: data.error || 'Não foi possível atualizar o perfil público.',
        });
      }
    } catch (error) {
      console.error('Erro ao atualizar perfil:', error);
      setFeedbackPerfil({ tipo: 'erro', texto: 'Erro de conexão com o servidor.' });
    } finally {
      setSalvandoPerfil(false);
    }
  };

  return (
    <div className="conta-pagina">
      <div className="conta-container">
        {/* BANNER SUPERIOR COM FOTO ATUAL E ATALHO PARA PERFIL PÚBLICO */}
        <section className="conta-hero-card">
          <div className="conta-hero-esquerda">
            <div className="conta-hero-avatar">
              {avatarExibido ? (
                <img
                  src={avatarExibido}
                  alt={nome || 'Membro'}
                  onError={() => setErroImagem(true)}
                />
              ) : (
                (nome || 'M').charAt(0).toUpperCase()
              )}
            </div>
            <div className="conta-hero-info">
              <h2 className="conta-hero-nome">{nome || 'Membro da Academia'}</h2>
              <div className="conta-hero-meta">
                <span className="conta-hero-pill">
                  <Award size={13} /> {cargo}
                </span>
                {cadeiraOcupacao && <span>Cadeira n° {cadeiraOcupacao.padStart(2, '0')}</span>}
                {email && <span>• {email}</span>}
              </div>
            </div>
          </div>

          {membroId && (
            <Link
              to={`/members/${membroId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="conta-hero-link"
            >
              Ver perfil público <ExternalLink size={15} />
            </Link>
          )}
        </section>

        {carregando ? (
          <div className="conta-content">
            <div className="conta-loading">Carregando dados do membro...</div>
          </div>
        ) : (
          <>
            {/* CARD 1: FOTO E DADOS DE ACESSO */}
            <section className="conta-content">
              <div className="conta-card-header">
                <h2 className="conta-content-title">
                  <ShieldCheck size={20} /> Foto e Configurações da Conta
                </h2>
                <p className="conta-content-subtitle">
                  Atualize sua foto de perfil, e-mail de acesso e senha da conta.
                </p>
              </div>

              {feedbackConta && (
                <div className={`conta-alerta ${feedbackConta.tipo}`} role="status">
                  <div className="conta-alerta-conteudo">
                    {feedbackConta.tipo === 'sucesso' ? (
                      <CheckCircle2 size={18} />
                    ) : (
                      <AlertCircle size={18} />
                    )}
                    <span>{feedbackConta.texto}</span>
                  </div>
                  <button
                    type="button"
                    className="conta-alerta-fechar"
                    onClick={() => setFeedbackConta(null)}
                    aria-label="Fechar aviso"
                  >
                    <X size={16} />
                  </button>
                </div>
              )}

              <form onSubmit={handleSubmitConta} className="conta-content-form">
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
                        (nome || 'M').charAt(0).toUpperCase()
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
                      Esta foto é exibida no seu perfil público de membro, nas publicações e no
                      painel. Formatos: JPG, PNG, WEBP ou GIF (máx. 5 MB).
                    </p>
                    <div className="conta-avatar-acoes">
                      <button
                        type="button"
                        className="conta-btn-secundario"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <Camera size={15} />{' '}
                        {fotoAtualUrl || fotoFile ? 'Alterar foto' : 'Enviar foto'}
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

                <div className="conta-grid-2">
                  <div className="conta-content-form-item">
                    <label htmlFor="membro-nome-conta">Nome completo</label>
                    <div className="conta-content-form-input">
                      <span className="conta-content-form-input-icon">
                        <User size={18} />
                      </span>
                      <input
                        type="text"
                        id="membro-nome-conta"
                        placeholder="Seu nome completo"
                        value={nome}
                        onChange={(e) => setNome(e.target.value)}
                        maxLength={120}
                        required
                      />
                    </div>
                  </div>

                  <div className="conta-content-form-item">
                    <label htmlFor="membro-email">E-mail de acesso</label>
                    <div className="conta-content-form-input">
                      <span className="conta-content-form-input-icon">
                        <Mail size={18} />
                      </span>
                      <input
                        type="email"
                        id="membro-email"
                        placeholder="exemplo@amc-ma.org"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="conta-secao-divisor">
                  <div>
                    <h3 className="conta-secao-subtitulo">
                      <Lock size={16} /> Alterar Senha (opcional)
                    </h3>
                    <p className="conta-secao-desc">
                      Deixe em branco para manter sua senha atual.
                    </p>
                  </div>

                  <div className="conta-content-form-item">
                    <label htmlFor="membro-senha-atual">Senha atual</label>
                    <div className="conta-content-form-input">
                      <span className="conta-content-form-input-icon">
                        <ShieldCheck size={18} />
                      </span>
                      <input
                        type={mostrarSenhaAtual ? 'text' : 'password'}
                        id="membro-senha-atual"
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
                      <label htmlFor="membro-senha-nova">Nova senha</label>
                      <div className="conta-content-form-input">
                        <span className="conta-content-form-input-icon">
                          <Lock size={18} />
                        </span>
                        <input
                          type={mostrarSenha ? 'text' : 'password'}
                          id="membro-senha-nova"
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
                      <label htmlFor="membro-confirm-senha">Confirmar nova senha</label>
                      <div className="conta-content-form-input">
                        <span className="conta-content-form-input-icon">
                          <Lock size={18} />
                        </span>
                        <input
                          type={mostrarConfirmar ? 'text' : 'password'}
                          id="membro-confirm-senha"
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
                    disabled={salvandoConta}
                  >
                    <Save size={17} />
                    {salvandoConta ? 'SALVANDO CONTA...' : 'SALVAR ALTERAÇÕES DA CONTA'}
                  </button>
                </div>
              </form>
            </section>

            {/* CARD 2: PERFIL PÚBLICO */}
            <section className="conta-content">
              <div className="conta-card-header">
                <h2 className="conta-content-title">
                  <Award size={20} /> Perfil Público na Academia
                </h2>
                <p className="conta-content-subtitle">
                  Informações acadêmicas exibidas publicamente na página de membros da AMC.
                </p>
              </div>

              {feedbackPerfil && (
                <div className={`conta-alerta ${feedbackPerfil.tipo}`} role="status">
                  <div className="conta-alerta-conteudo">
                    {feedbackPerfil.tipo === 'sucesso' ? (
                      <CheckCircle2 size={18} />
                    ) : (
                      <AlertCircle size={18} />
                    )}
                    <span>{feedbackPerfil.texto}</span>
                  </div>
                  <button
                    type="button"
                    className="conta-alerta-fechar"
                    onClick={() => setFeedbackPerfil(null)}
                    aria-label="Fechar aviso"
                  >
                    <X size={16} />
                  </button>
                </div>
              )}

              <form onSubmit={handleSubmitPerfil} className="conta-content-form">
                <div className="conta-content-form-item">
                  <label htmlFor="membro-nome-perfil">Nome de exibição</label>
                  <div className="conta-content-form-input">
                    <span className="conta-content-form-input-icon">
                      <User size={18} />
                    </span>
                    <input
                      type="text"
                      id="membro-nome-perfil"
                      placeholder="Como seu nome deve aparecer no site"
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      maxLength={120}
                      required
                    />
                  </div>
                </div>

                <div className="conta-grid-2">
                  <div className="conta-content-form-item">
                    <label htmlFor="membro-cargo">Cargo / Categoria</label>
                    <div className="conta-content-form-input">
                      <span className="conta-content-form-input-icon">
                        <Briefcase size={18} />
                      </span>
                      <select
                        id="membro-cargo"
                        className="conta-select-input"
                        value={cargo}
                        onChange={(e) => handleCargoChange(e.target.value)}
                      >
                        <option value="Membro Efetivo">Membro Efetivo</option>
                        <option value="Membro Emérito">Membro Emérito</option>
                        <option value="Membro Correspondente">Membro Correspondente</option>
                        <option value="Membro Jovem Cientista">Membro Jovem Cientista</option>
                        <option value="Membro Juvenil">Membro Juvenil</option>
                        <option value="Membro Colaborador">Membro Colaborador</option>
                        <option value="Membro Institucional">Membro Institucional</option>
                        <option value="Membro Contribuinte">Membro Contribuinte</option>
                        <option value="Membro Benemérito">Membro Benemérito</option>
                      </select>
                    </div>
                  </div>

                  <div className="conta-content-form-item">
                    <label htmlFor="membro-cadeira">Cadeira de ocupação</label>
                    <div className="conta-content-form-input conta-input-prefix-wrapper">
                      <span className="conta-content-form-input-icon">
                        <Armchair size={18} />
                      </span>
                      <span className="conta-input-prefix">Cadeira n°</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        id="membro-cadeira"
                        placeholder="Ex: 05"
                        maxLength={3}
                        value={cadeiraOcupacao}
                        onChange={(e) => setCadeiraOcupacao(e.target.value.replace(/\D/g, ''))}
                      />
                    </div>
                  </div>
                </div>

                {!ehPatrono && (
                  <div className="conta-content-form-item">
                    <label htmlFor="membro-patrono">Patrono / Patronesse da cadeira</label>
                    <div className="conta-content-form-input">
                      <span className="conta-content-form-input-icon">
                        <Landmark size={18} />
                      </span>
                      <select
                        id="membro-patrono"
                        className="conta-select-input"
                        value={patronoId}
                        onChange={(e) => setPatronoId(e.target.value)}
                        disabled={carregandoPatronos}
                      >
                        <option value="">
                          {carregandoPatronos
                            ? 'Carregando patronos...'
                            : patronos.length === 0
                            ? 'Nenhum patrono cadastrado ainda'
                            : 'Nenhum patrono vinculado'}
                        </option>

                        {patronos.map((p) => (
                          <option key={p.id} value={String(p.id)}>
                            {p.name}
                            {p.cadeiraOcupacao ? ` — Cadeira ${p.cadeiraOcupacao}` : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <div className="conta-grid-2">
                  <div className="conta-content-form-item">
                    <label htmlFor="membro-lattes">Currículo Lattes</label>
                    <div className="conta-content-form-input">
                      <span className="conta-content-form-input-icon">
                        <Link2 size={18} />
                      </span>
                      <input
                        type="url"
                        id="membro-lattes"
                        placeholder="https://lattes.cnpq.br/..."
                        value={linkLattes}
                        onChange={(e) => setLinkLattes(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="conta-content-form-item">
                    <label htmlFor="membro-orcid">Currículo ORCID</label>
                    <div className="conta-content-form-input">
                      <span className="conta-content-form-input-icon">
                        <Link2 size={18} />
                      </span>
                      <input
                        type="url"
                        id="membro-orcid"
                        placeholder="https://orcid.org/0000-0000-0000-0000"
                        value={linkORCID}
                        onChange={(e) => setLinkORCID(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                <div className="conta-content-form-item">
                  <label htmlFor="membro-bio">Biografia</label>
                  <div className="conta-content-form-input conta-textarea-wrapper">
                    <span className="conta-content-form-input-icon">
                      <FileText size={18} />
                    </span>
                    <textarea
                      id="membro-bio"
                      placeholder="Escreva um breve resumo sobre você, sua área de pesquisa e sua trajetória acadêmica..."
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      maxLength={5000}
                    />
                  </div>
                  <div className="conta-campo-rodape">
                    <span>Exibida na sua página pública de membro.</span>
                    <span>{bio.length}/5000</span>
                  </div>
                </div>

                <div className="conta-acoes-rodape">
                  <button
                    type="submit"
                    className="conta-content-form-button"
                    disabled={salvandoPerfil}
                  >
                    <Save size={17} />
                    {salvandoPerfil ? 'SALVANDO PERFIL...' : 'SALVAR PERFIL PÚBLICO'}
                  </button>
                </div>
              </form>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
