import React, { useState, useEffect, useRef, useCallback } from 'react';
import './GestaoConteudo.css';

import DashboardHeader from '../utils/DashboardHeader';
import GestaoNoticias from '../utils/GestaoNoticias';
import GestaoBlogMember from '../utils/GestaoBlogMember.jsx';
import GestaoEventos from '../utils/GestaoEventos.jsx';
import GestaoBlogAdmin from '../utils/GestaoBlogAdm.jsx';
import GestaoArtigosMember from '../utils/GestaoArtigoMember.jsx';
import GestaoDocumentos from '../utils/GestaoDocs.jsx';
import GestaoAbout from '../utils/GestaoAbout.jsx';
import FormCriarMembro from './CriarMembro.jsx';
import FormEditarMembro from './EditarMembro.jsx';

const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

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
                  <h3 className='invites-title'>Lista de Membros Atuais</h3>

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
                    {membrosLista.length === 0 ? (
                      <p style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
                        Nenhum membro encontrado.
                      </p>
                    ) : (
                      membrosLista.map((membro) => (
                        <div
                          className='invites-table-content'
                          key={membro.id}
                          style={{ gridTemplateColumns: '2fr 2fr 2fr 1fr' }}
                        >
                          <div
                            className='invites-table-content-code'
                            style={{ fontWeight: 'bold' }}
                          >
                            {membro.name}
                          </div>

                          <div
                            className='invites-table-content-status'
                            style={{ color: '#555' }}
                          >
                            {membro.cargo || 'Membro'}
                          </div>

                          <div
                            style={{
                              fontSize: '14px',
                              color: '#666',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {membro.email || membro.user?.email || 'Sem e-mail'}
                          </div>

                          <div className='invites-table-content-actions'>
                            <button
                              style={{ backgroundColor: '#0056b3', display: 'flex' }}
                              onClick={() => setEditandoMembroId(membro.id)}
                            >
                              EDITAR
                            </button>
                            <button
                              style={{
                                backgroundColor: '#f9003b',
                                color: '#ffff',
                                display: 'flex',
                              }}
                              onClick={() => handleDeleteMember(membro.id)}
                            >
                              EXCLUIR
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Tabela: Códigos de Convite */}
              {abaMembrosAdmin === 'CODIGOS' && (
                <div className='invites'>
                  <h3 className='invites-title'>Códigos de Convite</h3>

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
                    {invites.length === 0 ? (
                      <p style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
                        Nenhum código gerado ainda.
                      </p>
                    ) : (
                      invites.map((invite) => {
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
                              <button onClick={() => handleDeleteCode(invite.id)}>
                                EXCLUIR
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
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
        {abaAdmin === 'REVISTAS' && (
          <p style={{ padding: '20px' }}>
            Gestão de Revistas/Ebooks - Em construção...
          </p>
        )}
        {abaAdmin === 'DOCUMENTOS' && <GestaoDocumentos />}
        {abaAdmin === 'BLOG' && <GestaoBlogAdmin />}
        {abaAdmin === 'SOBRE' && <GestaoAbout />}
      </section>
    </div>
  );
}