import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Search, X } from 'lucide-react';
import './GestaoConteudo.css';

import DashboardHeader from '../utils/DashboardHeader';
import Paginacao from '../layouts/Paginacao.jsx';
import GestaoNoticias from '../utils/GestaoNoticias';
import GestaoBlogMember from '../utils/GestaoBlogMember.jsx';
import GestaoEventos from '../utils/GestaoEventos.jsx';
import GestaoBlogAdmin from '../utils/GestaoBlogAdm.jsx';
import GestaoArtigosMember from '../utils/GestaoArtigoMember.jsx';
import GestaoDocumentos from '../utils/GestaoDocs.jsx';
import GestaoAbout from '../utils/GestaoAbout.jsx';
import GestaoRevista from '../utils/GestaoRevista.jsx';
import FormCriarMembro from './CriarMembro.jsx';
import FormEditarMembro from './EditarMembro.jsx';

const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const ITENS_POR_PAGINA_MEMBROS = 10;
const ITENS_POR_PAGINA_CONVITES = 10;

const normalizarTexto = (valor = '') =>
  String(valor)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

const ABAS_ADMIN = [
  { key: 'MEMBROS', label: 'MEMBROS' },
  { key: 'NOTICIAS', label: 'NOTÍCIAS' },
  { key: 'EVENTOS', label: 'EVENTOS' },
  { key: 'REVISTAS', label: 'REVISTAS/EBOOKS' },
  { key: 'DOCUMENTOS', label: 'DOCUMENTOS PÚBLICOS' },
  { key: 'BLOG', label: 'BLOG' },
  { key: 'SOBRE', label: 'SOBRE' },
];

export default function GestaoConteudo({
  handleCriarPost = () => {},
  handleEditarPost = () => {},
  handleCriarArtigo = () => {},
  handleEditarArtigo = () => {},
  adm,
}) {
  // Navegação principal (Admin e Membro)
  const [abaAdmin, setAbaAdmin] = useState('MEMBROS');
  const [abaMembro, setAbaMembro] = useState('BLOG');
  const [abaMembrosAdmin, setAbaMembrosAdmin] = useState('REGISTRADOS');

  // Dados de Membros e Convites (Admin)
  const [membrosLista, setMembrosLista] = useState([]);
  const [invites, setInvites] = useState([]);
  const [criandoMembro, setCriandoMembro] = useState(false);
  const [editandoMembroId, setEditandoMembroId] = useState(null);

  // Pesquisa, Filtros e Paginação — Membros Registrados
  const [buscaMembro, setBuscaMembro] = useState('');
  const [filtroCargoMembro, setFiltroCargoMembro] = useState('TODOS');
  const [filtroVinculoMembro, setFiltroVinculoMembro] = useState('TODOS');
  const [paginaMembros, setPaginaMembros] = useState(1);

  // Pesquisa, Filtros e Paginação — Códigos de Convite
  const [buscaConvite, setBuscaConvite] = useState('');
  const [filtroStatusConvite, setFiltroStatusConvite] = useState('TODOS');
  const [filtroRoleConvite, setFiltroRoleConvite] = useState('TODOS');
  const [paginaConvites, setPaginaConvites] = useState(1);

  // Estados do Menu Suspenso e Popup de Convite
  const [inviteMenuOpen, setInviteMenuOpen] = useState(false);
  const [invitePopup, setInvitePopup] = useState(false);
  const [codeGenerated, setCodeGenerated] = useState('');
  const [roleGenerated, setRoleGenerated] = useState('MEMBER');
  const [copy, setCopy] = useState(false);

  const inviteDropdownRef = useRef(null);

  // =========================================================================
  // CARREGAMENTO DE DADOS
  // =========================================================================
  const carregarMembros = useCallback(async () => {
    try {
      const response = await fetch(`${apiURL}/api/auth/members`);
      if (response.ok) {
        const data = await response.json();
        setMembrosLista(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      console.error('Erro ao buscar membros:', error);
    }
  }, []);

  useEffect(() => {
    if (!adm) return;

    let ativo = true;

    const carregarDadosAdmin = async () => {
      try {
        const [resInvites, resMembers] = await Promise.all([
          fetch(`${apiURL}/api/admin/invites`, {
            headers: {
              Authorization: `Bearer ${localStorage.getItem('token')}`,
            },
          }),
          fetch(`${apiURL}/api/auth/members`),
        ]);

        if (!ativo) return;

        if (resInvites.ok) {
          const dataInvites = await resInvites.json();
          setInvites(Array.isArray(dataInvites) ? dataInvites : []);
        }

        if (resMembers.ok) {
          const dataMembers = await resMembers.json();
          setMembrosLista(Array.isArray(dataMembers) ? dataMembers : []);
        }
      } catch (error) {
        console.error('Erro ao buscar dados do painel admin:', error);
      }
    };

    carregarDadosAdmin();

    return () => {
      ativo = false;
    };
  }, [adm]);

  // Fecha o menu suspenso de convite ao clicar fora
  useEffect(() => {
    const handleClickFora = (event) => {
      if (
        inviteDropdownRef.current &&
        !inviteDropdownRef.current.contains(event.target)
      ) {
        setInviteMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickFora);
    return () => document.removeEventListener('mousedown', handleClickFora);
  }, []);

  // =========================================================================
  // HANDLERS DE NAVEGAÇÃO
  // =========================================================================
  const handleTrocarAbaAdmin = (novaAba) => {
    setAbaAdmin(novaAba);
    setInvitePopup(false);
    setInviteMenuOpen(false);
    setCriandoMembro(false);
    setEditandoMembroId(null);
  };

  const handleVoltarListaMembros = () => {
    setCriandoMembro(false);
    setEditandoMembroId(null);
    carregarMembros();
  };

  // =========================================================================
  // HANDLERS DE CONVITES E MEMBROS
  // =========================================================================
  const handleGeneratedCode = async (roleSelecionada) => {
    setInviteMenuOpen(false);

    try {
      const response = await fetch(`${apiURL}/api/admin/invites`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ role: roleSelecionada }),
      });

      if (response.ok) {
        const data = await response.json();
        setCodeGenerated(data.code);
        setRoleGenerated(data.role || roleSelecionada);
        setInvitePopup(true);
        setInvites((prev) => [data, ...prev]);
        setAbaMembrosAdmin('CODIGOS');
      } else {
        const erroData = await response.json().catch(() => ({}));
        alert(erroData.error || 'Erro ao gerar convite.');
      }
    } catch (error) {
      console.error('Erro ao gerar código no servidor:', error);
      alert('Erro ao gerar código no servidor.');
    }
  };

  const handleCopiarCodigo = async () => {
    try {
      await navigator.clipboard.writeText(codeGenerated);
      setCopy(true);
      setTimeout(() => setCopy(false), 2000);
    } catch (error) {
      console.error('Falha ao copiar:', error);
      alert('Erro ao copiar o código.');
    }
  };

  const handleDeleteCode = async (id) => {
    if (!window.confirm('Tem certeza que deseja excluir este código?')) return;

    try {
      const response = await fetch(`${apiURL}/api/admin/invites/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (response.ok) {
        setInvites((prev) => prev.filter((invite) => invite.id !== id));
      } else {
        alert('Erro ao tentar excluir código no servidor.');
      }
    } catch (error) {
      console.error('Erro de conexão ao excluir código:', error);
      alert('Erro de conexão ao excluir código.');
    }
  };

  const handleDeleteMember = async (id) => {
    if (!window.confirm('Tem certeza que deseja deletar esse membro?')) return;

    try {
      const response = await fetch(`${apiURL}/api/admin/member/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (response.ok) {
        alert('Membro deletado com sucesso.');
        setMembrosLista((prev) => prev.filter((membro) => membro.id !== id));
      } else {
        const erroData = await response.json().catch(() => ({}));
        alert(`Erro: ${erroData.error || 'Não foi possível deletar o membro.'}`);
      }
    } catch (error) {
      console.error('Erro ao deletar o membro:', error);
      alert('Erro interno ao deletar membro.');
    }
  };

  // =========================================================================
  // FILTRAGEM E PAGINAÇÃO (MEMBROS E CONVITES)
  // =========================================================================
  const cargosDisponiveis = useMemo(() => {
    const mapa = new Map();
    let possuiSemCargo = false;

    membrosLista.forEach((m) => {
      const cargoLimpo = (m.cargo || '').trim();
      if (!cargoLimpo) {
        possuiSemCargo = true;
        return;
      }
      const chave = normalizarTexto(cargoLimpo);
      if (!mapa.has(chave)) {
        mapa.set(chave, cargoLimpo);
      }
    });

    const lista = Array.from(mapa.entries())
      .sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'))
      .map(([value, label]) => ({ value, label }));

    if (possuiSemCargo) {
      lista.push({ value: '__SEM_CARGO__', label: 'Sem cargo definido' });
    }

    return lista;
  }, [membrosLista]);

  const membrosFiltrados = useMemo(() => {
    const termo = normalizarTexto(buscaMembro);

    return membrosLista.filter((membro) => {
      const cargoLimpo = (membro.cargo || '').trim();
      const cargoNorm = normalizarTexto(cargoLimpo);

      if (filtroCargoMembro === '__SEM_CARGO__') {
        if (cargoLimpo) return false;
      } else if (filtroCargoMembro !== 'TODOS' && cargoNorm !== filtroCargoMembro) {
        return false;
      }

      if (filtroVinculoMembro === 'COM_CONTA' && !membro.userId) return false;
      if (filtroVinculoMembro === 'SEM_CONTA' && membro.userId) return false;

      if (!termo) return true;

      const email = membro.email || membro.user?.email || '';
      const cadeira = membro.cadeiraOcupacao || '';

      return (
        normalizarTexto(membro.name).includes(termo) ||
        normalizarTexto(email).includes(termo) ||
        cargoNorm.includes(termo) ||
        normalizarTexto(cadeira).includes(termo)
      );
    });
  }, [membrosLista, buscaMembro, filtroCargoMembro, filtroVinculoMembro]);

  const totalPaginasMembros = Math.ceil(membrosFiltrados.length / ITENS_POR_PAGINA_MEMBROS);
  const paginaMembrosSegura = Math.min(paginaMembros, Math.max(totalPaginasMembros, 1));
  const membrosExibidos = membrosFiltrados.slice(
    (paginaMembrosSegura - 1) * ITENS_POR_PAGINA_MEMBROS,
    paginaMembrosSegura * ITENS_POR_PAGINA_MEMBROS,
  );

  const temFiltroMembroAtivo =
    Boolean(buscaMembro.trim()) ||
    filtroCargoMembro !== 'TODOS' ||
    filtroVinculoMembro !== 'TODOS';

  const handleLimparFiltrosMembros = () => {
    setBuscaMembro('');
    setFiltroCargoMembro('TODOS');
    setFiltroVinculoMembro('TODOS');
    setPaginaMembros(1);
  };

  const convitesFiltrados = useMemo(() => {
    const termo = normalizarTexto(buscaConvite);

    return invites.filter((invite) => {
      if (filtroStatusConvite === 'DISPONIVEL' && invite.isUsed) return false;
      if (filtroStatusConvite === 'UTILIZADO' && !invite.isUsed) return false;

      if (filtroRoleConvite !== 'TODOS') {
        const roleAtual = invite.role === 'ADMIN' ? 'ADMIN' : 'MEMBER';
        if (roleAtual !== filtroRoleConvite) return false;
      }

      if (!termo) return true;
      return normalizarTexto(invite.code).includes(termo);
    });
  }, [invites, buscaConvite, filtroStatusConvite, filtroRoleConvite]);

  const totalPaginasConvites = Math.ceil(convitesFiltrados.length / ITENS_POR_PAGINA_CONVITES);
  const paginaConvitesSegura = Math.min(paginaConvites, Math.max(totalPaginasConvites, 1));
  const convitesExibidos = convitesFiltrados.slice(
    (paginaConvitesSegura - 1) * ITENS_POR_PAGINA_CONVITES,
    paginaConvitesSegura * ITENS_POR_PAGINA_CONVITES,
  );

  const temFiltroConviteAtivo =
    Boolean(buscaConvite.trim()) ||
    filtroStatusConvite !== 'TODOS' ||
    filtroRoleConvite !== 'TODOS';

  const handleLimparFiltrosConvites = () => {
    setBuscaConvite('');
    setFiltroStatusConvite('TODOS');
    setFiltroRoleConvite('TODOS');
    setPaginaConvites(1);
  };

  // =========================================================================
  // RENDER: PAINEL DO MEMBRO COMUM
  // =========================================================================
  if (!adm) {
    return (
      <div className='gestao-conteudo'>
        <DashboardHeader />

        <section className='gestao-conteudo-content'>
          <div className='gestao-conteudo-content-title-adm'>
            <h1
              onClick={() => setAbaMembro('BLOG')}
              className={`gestao-conteudo-content-title-adm-h1 ${
                abaMembro === 'BLOG' ? 'Active' : 'Inactive'
              }`}
            >
              MEU BLOG
            </h1>

            <h1
              onClick={() => setAbaMembro('ARTIGO')}
              className={`gestao-conteudo-content-title-adm-h1 ${
                abaMembro === 'ARTIGO' ? 'Active' : 'Inactive'
              }`}
            >
              MEUS ARTIGOS
            </h1>
          </div>

          <hr className='linha-divisoria' />

          {abaMembro === 'BLOG' && (
            <GestaoBlogMember
              handleCriarPost={handleCriarPost}
              handleEditarPost={handleEditarPost}
            />
          )}

          {abaMembro === 'ARTIGO' && (
            <GestaoArtigosMember
              handleCriarArtigo={handleCriarArtigo}
              handleEditarArtigo={handleEditarArtigo}
            />
          )}
        </section>
      </div>
    );
  }

  // =========================================================================
  // RENDER: PAINEL DO ADMINISTRADOR
  // =========================================================================
  return (
    <div className='gestao-conteudo'>
      <DashboardHeader />

      <section className='gestao-conteudo-content'>
        {/* Navegação de Abas do Admin */}
        <div className='gestao-conteudo-content-title-adm'>
          {ABAS_ADMIN.map((aba) => (
            <h1
              key={aba.key}
              onClick={() => handleTrocarAbaAdmin(aba.key)}
              className={`gestao-conteudo-content-title-adm-h1 ${
                abaAdmin === aba.key ? 'Active' : 'Inactive'
              }`}
            >
              {aba.label}
            </h1>
          ))}
        </div>

        <hr className='linha-divisoria' />

        {/* ================= ABA: MEMBROS ================= */}
        {abaAdmin === 'MEMBROS' && (
          editandoMembroId ? (
            <FormEditarMembro
              membroId={editandoMembroId}
              onVoltar={handleVoltarListaMembros}
            />
          ) : criandoMembro ? (
            <FormCriarMembro onVoltar={handleVoltarListaMembros} />
          ) : (
            <>
              {/* Cabeçalho e Ações de Membros */}
              <div className='gestao-conteudo-content-addvlog'>
                <h2>GESTÃO DE MEMBROS</h2>

                <div className='addvlog-acoes-wrapper'>
                  <a
                    href='#'
                    onClick={(e) => {
                      e.preventDefault();
                      setCriandoMembro(true);
                    }}
                  >
                    <span>+</span>Novo Membro
                  </a>

                  {/* Menu Suspenso: Criar Convite */}
                  <div className='invite-dropdown-wrapper' ref={inviteDropdownRef}>
                    <a
                      href='#'
                      className='invite-dropdown-trigger'
                      onClick={(e) => {
                        e.preventDefault();
                        setInviteMenuOpen((prev) => !prev);
                      }}
                      aria-expanded={inviteMenuOpen}
                      aria-haspopup='true'
                    >
                      <span>+</span>Novo Código de Convite
                      <span
                        className={`invite-dropdown-seta ${
                          inviteMenuOpen ? 'aberta' : ''
                        }`}
                      >
                        ▾
                      </span>
                    </a>

                    {inviteMenuOpen && (
                      <div className='invite-dropdown-menu'>
                        <button
                          type='button'
                          className='invite-dropdown-item'
                          onClick={() => handleGeneratedCode('MEMBER')}
                        >
                          <strong>Convite de Membro</strong>
                          <small>Acesso ao portal e blog de acadêmico</small>
                        </button>

                        <button
                          type='button'
                          className='invite-dropdown-item admin'
                          onClick={() => handleGeneratedCode('ADMIN')}
                        >
                          <strong>Convite de Administrador</strong>
                          <small>Acesso total ao painel de gestão</small>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Sub-abas: Membros Registrados vs Códigos de Convite */}
              <div
                className='gestao-conteudo-content-title-adm'
                style={{ marginTop: '20px', marginBottom: '10px' }}
              >
                <h1
                  onClick={() => setAbaMembrosAdmin('REGISTRADOS')}
                  className={`gestao-conteudo-content-title-adm-h1 ${
                    abaMembrosAdmin === 'REGISTRADOS' ? 'Active' : 'Inactive'
                  }`}
                  style={{ fontSize: '15px' }}
                >
                  MEMBROS REGISTRADOS
                </h1>

                <h1
                  onClick={() => setAbaMembrosAdmin('CODIGOS')}
                  className={`gestao-conteudo-content-title-adm-h1 ${
                    abaMembrosAdmin === 'CODIGOS' ? 'Active' : 'Inactive'
                  }`}
                  style={{ fontSize: '15px' }}
                >
                  CÓDIGOS DE CONVITE
                </h1>
              </div>

              {/* Tabela: Membros Registrados */}
              {abaMembrosAdmin === 'REGISTRADOS' && (
                <div className='invites'>
                  <div className='invites-topo-bar'>
                    <h3 className='invites-title'>Lista de Membros Atuais</h3>
                    <span className='membros-filtros-resumo'>
                      {temFiltroMembroAtivo
                        ? `Exibindo ${membrosFiltrados.length} de ${membrosLista.length} membros`
                        : `${membrosLista.length} ${membrosLista.length === 1 ? 'membro cadastrado' : 'membros cadastrados'}`}
                    </span>
                  </div>

                  {/* Barra de Pesquisa e Filtros */}
                  <div className='membros-filtros-toolbar'>
                    <div className='membros-busca-box'>
                      <Search size={17} className='membros-busca-icone' />
                      <input
                        type='text'
                        className='membros-busca-input'
                        placeholder='Buscar por nome, e-mail, cargo ou cadeira...'
                        value={buscaMembro}
                        onChange={(e) => {
                          setBuscaMembro(e.target.value);
                          setPaginaMembros(1);
                        }}
                      />
                      {buscaMembro && (
                        <button
                          type='button'
                          className='membros-busca-limpar'
                          aria-label='Limpar pesquisa'
                          onClick={() => {
                            setBuscaMembro('');
                            setPaginaMembros(1);
                          }}
                        >
                          <X size={15} />
                        </button>
                      )}
                    </div>

                    <select
                      className='membros-filtro-select'
                      aria-label='Filtrar por cargo'
                      value={filtroCargoMembro}
                      onChange={(e) => {
                        setFiltroCargoMembro(e.target.value);
                        setPaginaMembros(1);
                      }}
                    >
                      <option value='TODOS'>Todos os cargos</option>
                      {cargosDisponiveis.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>

                    <select
                      className='membros-filtro-select'
                      aria-label='Filtrar por vínculo de conta'
                      value={filtroVinculoMembro}
                      onChange={(e) => {
                        setFiltroVinculoMembro(e.target.value);
                        setPaginaMembros(1);
                      }}
                    >
                      <option value='TODOS'>Todos os vínculos</option>
                      <option value='COM_CONTA'>Com conta no portal</option>
                      <option value='SEM_CONTA'>Sem conta vinculada</option>
                    </select>

                    {temFiltroMembroAtivo && (
                      <button
                        type='button'
                        className='btn-limpar-filtros'
                        onClick={handleLimparFiltrosMembros}
                      >
                        Limpar filtros
                      </button>
                    )}
                  </div>

                  <div
                    className='invites-table-header'
                    style={{ gridTemplateColumns: '2fr 2fr 2fr 1fr' }}
                  >
                    <span>NOME / DR(A).</span>
                    <span>CARGO / POSIÇÃO</span>
                    <span>E-MAIL</span>
                    <span>AÇÕES</span>
                  </div>

                  <div className='invites-table'>
                    {membrosExibidos.length === 0 ? (
                      <p style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
                        {membrosLista.length === 0
                          ? 'Nenhum membro encontrado.'
                          : 'Nenhum membro corresponde aos filtros informados.'}
                      </p>
                    ) : (
                      membrosExibidos.map((membro) => (
                        <div
                          className='invites-table-content'
                          key={membro.id}
                          style={{ gridTemplateColumns: '2fr 2fr 2fr 1fr' }}
                        >
                          <div className='invites-table-content-nome'>
                            <span>{membro.name}</span>
                            {membro.cadeiraOcupacao && (
                              <small className='membro-cadeira-sub'>
                                Cadeira nº {membro.cadeiraOcupacao}
                              </small>
                            )}
                          </div>

                          <div
                            className='invites-table-content-status'
                            style={{ color: '#475569' }}
                          >
                            {membro.cargo || 'Membro'}
                          </div>

                          <div
                            style={{
                              fontSize: '14px',
                              color: '#64748b',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {membro.email || membro.user?.email || 'Sem e-mail'}
                          </div>

                          <div className='invites-table-content-actions'>
                            <button
                              type='button'
                              className='btn-membro-editar'
                              onClick={() => setEditandoMembroId(membro.id)}
                            >
                              EDITAR
                            </button>
                            <button
                              type='button'
                              className='btn-membro-excluir'
                              onClick={() => handleDeleteMember(membro.id)}
                            >
                              EXCLUIR
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <Paginacao
                    paginaAtual={paginaMembrosSegura}
                    totalPaginas={totalPaginasMembros}
                    onMudarPagina={setPaginaMembros}
                  />
                </div>
              )}

              {/* Tabela: Códigos de Convite */}
              {abaMembrosAdmin === 'CODIGOS' && (
                <div className='invites'>
                  <div className='invites-topo-bar'>
                    <h3 className='invites-title'>Códigos de Convite</h3>
                    <span className='membros-filtros-resumo'>
                      {temFiltroConviteAtivo
                        ? `Exibindo ${convitesFiltrados.length} de ${invites.length} códigos`
                        : `${invites.length} ${invites.length === 1 ? 'código gerado' : 'códigos gerados'}`}
                    </span>
                  </div>

                  <div className='membros-filtros-toolbar'>
                    <div className='membros-busca-box'>
                      <Search size={17} className='membros-busca-icone' />
                      <input
                        type='text'
                        className='membros-busca-input'
                        placeholder='Buscar por código de convite...'
                        value={buscaConvite}
                        onChange={(e) => {
                          setBuscaConvite(e.target.value);
                          setPaginaConvites(1);
                        }}
                      />
                      {buscaConvite && (
                        <button
                          type='button'
                          className='membros-busca-limpar'
                          aria-label='Limpar pesquisa de código'
                          onClick={() => {
                            setBuscaConvite('');
                            setPaginaConvites(1);
                          }}
                        >
                          <X size={15} />
                        </button>
                      )}
                    </div>

                    <select
                      className='membros-filtro-select'
                      aria-label='Filtrar por autoridade'
                      value={filtroRoleConvite}
                      onChange={(e) => {
                        setFiltroRoleConvite(e.target.value);
                        setPaginaConvites(1);
                      }}
                    >
                      <option value='TODOS'>Todas as autoridades</option>
                      <option value='MEMBER'>Membro</option>
                      <option value='ADMIN'>Administrador</option>
                    </select>

                    <select
                      className='membros-filtro-select'
                      aria-label='Filtrar por status do código'
                      value={filtroStatusConvite}
                      onChange={(e) => {
                        setFiltroStatusConvite(e.target.value);
                        setPaginaConvites(1);
                      }}
                    >
                      <option value='TODOS'>Todos os status</option>
                      <option value='DISPONIVEL'>Disponíveis</option>
                      <option value='UTILIZADO'>Utilizados</option>
                    </select>

                    {temFiltroConviteAtivo && (
                      <button
                        type='button'
                        className='btn-limpar-filtros'
                        onClick={handleLimparFiltrosConvites}
                      >
                        Limpar filtros
                      </button>
                    )}
                  </div>

                  <div
                    className='invites-table-header'
                    style={{ gridTemplateColumns: '2fr 1.5fr 1.5fr 1fr' }}
                  >
                    <span>CÓDIGO</span>
                    <span>AUTORIDADE</span>
                    <span>STATUS</span>
                    <span>AÇÃO</span>
                  </div>

                  <div className='invites-table'>
                    {convitesExibidos.length === 0 ? (
                      <p style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
                        {invites.length === 0
                          ? 'Nenhum código gerado ainda.'
                          : 'Nenhum código corresponde aos filtros informados.'}
                      </p>
                    ) : (
                      convitesExibidos.map((invite) => {
                        const ehAdmin = invite.role === 'ADMIN';

                        return (
                          <div
                            className='invites-table-content'
                            key={invite.id}
                            style={{ gridTemplateColumns: '2fr 1.5fr 1.5fr 1fr' }}
                          >
                            <div className='invites-table-content-code'>
                              {invite.code}
                            </div>

                            <div className='invites-table-content-role'>
                              <span
                                className={`role-badge ${
                                  ehAdmin ? 'role-admin' : 'role-member'
                                }`}
                              >
                                {ehAdmin ? 'ADMINISTRADOR' : 'MEMBRO'}
                              </span>
                            </div>

                            <div className='invites-table-content-status'>
                              <span
                                className={
                                  invite.isUsed
                                    ? 'status-utilizado'
                                    : 'status-disponivel'
                                }
                              >
                                {invite.isUsed ? 'UTILIZADO' : 'DISPONÍVEL'}
                              </span>
                            </div>

                            <div className='invites-table-content-actions'>
                              <button type='button' onClick={() => handleDeleteCode(invite.id)}>
                                EXCLUIR
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <Paginacao
                    paginaAtual={paginaConvitesSegura}
                    totalPaginas={totalPaginasConvites}
                    onMudarPagina={setPaginaConvites}
                  />
                </div>
              )}

              {/* Popup de Código Gerado */}
              {invitePopup && (
                <div className='popup-container'>
                  <div className='popup-content'>
                    <h2>Código Gerado!</h2>
                    <p>
                      Envie o código abaixo para o novo{' '}
                      <strong>
                        {roleGenerated === 'ADMIN' ? 'Administrador' : 'Membro'}
                      </strong>{' '}
                      se cadastrar:
                    </p>
                    <div className='popup-content-code'>{codeGenerated}</div>
                    <button
                      className='popup-content-buttonClose'
                      onClick={() => setInvitePopup(false)}
                    >
                      X
                    </button>
                    <button
                      className={`popup-content-buttonCopy ${copy ? 'copiado' : ''}`}
                      onClick={handleCopiarCodigo}
                    >
                      {copy ? 'COPIADO!' : 'COPIAR CÓDIGO'}
                    </button>
                  </div>
                </div>
              )}
            </>
          )
        )}

        {/* ================= DEMAIS ABAS DO ADMIN ================= */}
        {abaAdmin === 'NOTICIAS' && <GestaoNoticias />}
        {abaAdmin === 'EVENTOS' && <GestaoEventos />}
        {abaAdmin === 'REVISTAS' && <GestaoRevista />}
        {abaAdmin === 'DOCUMENTOS' && <GestaoDocumentos />}
        {abaAdmin === 'BLOG' && <GestaoBlogAdmin />}
        {abaAdmin === 'SOBRE' && <GestaoAbout />}
      </section>
    </div>
  );
}