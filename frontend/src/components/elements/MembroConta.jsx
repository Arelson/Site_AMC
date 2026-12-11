import { useState, useEffect } from 'react';
import './MinhaConta.css';

const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function MeuPerfil() {
  // Estados do perfil de membro e conta
  const [nome, setNome] = useState('');
  const [cargo, setCargo] = useState('Membro Efetivo');
  const [cadeiraOcupacao, setCadeiraOcupacao] = useState('');
  const [patronoId, setPatronoId] = useState('');
  const [patronos, setPatronos] = useState([]);
  const [carregandoPatronos, setCarregandoPatronos] = useState(true);

  const [linkLattes, setLinkLattes] = useState('');
  const [linkORCID, setLinkORCID] = useState('');
  const [bio, setBio] = useState('');

  const [fotoFile, setFotoFile] = useState(null);
  const [fotoPreview, setFotoPreview] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [salvandoPerfil, setSalvandoPerfil] = useState(false);
  const [salvandoConta, setSalvandoConta] = useState(false);

  useEffect(() => {
    let ativo = true;

    const carregarDados = async () => {
      try {
        const [resPerfil, resMembros] = await Promise.all([
          fetch(`${apiURL}/api/auth/profile`, {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${localStorage.getItem('token')}`,
            },
          }),
          fetch(`${apiURL}/api/auth/members`),
        ]);

        if (!ativo) return;

        let meuMembroId = null;

        if (resPerfil.ok) {
          const dadosDoBanco = await resPerfil.json();
          meuMembroId = dadosDoBanco.id ?? null;

          setNome(dadosDoBanco.name || '');
          setCargo(dadosDoBanco.cargo || 'Membro Efetivo');
          setCadeiraOcupacao(
            dadosDoBanco.cadeiraOcupacao
              ? String(dadosDoBanco.cadeiraOcupacao).replace(/\D/g, '')
              : ''
          );

          const idPatronoSalvo =
            dadosDoBanco.patronoId ?? dadosDoBanco.patrono?.id ?? '';
          setPatronoId(idPatronoSalvo ? String(idPatronoSalvo) : '');

          setLinkLattes(dadosDoBanco.linkLattes || '');
          setLinkORCID(dadosDoBanco.linkORCID || '');
          setLinkORCID(dadosDoBanco.linkORCID || '');
          setBio(dadosDoBanco.bio || '');
          setEmail(dadosDoBanco.email || dadosDoBanco.user?.email || '');

          const avatar = dadosDoBanco.avatarUrl || dadosDoBanco.user?.avatarUrl;
          if (avatar && avatar !== 'default.png') {
            setFotoPreview(avatar.startsWith('http') ? avatar : `${apiURL}${avatar}`);
          }
        }

        if (resMembros.ok) {
          const dadosMembros = await resMembros.json();
          const lista = Array.isArray(dadosMembros)
            ? dadosMembros
            : dadosMembros.members || [];

          const apenasPatronos = lista
            .filter((m) => {
              const cargoNormalizado = (m.cargo || '').trim().toLowerCase();
              const ehCargoPatrono =
                cargoNormalizado === 'patrono' ||
                cargoNormalizado === 'patronesse';

              // Evita auto-vínculo caso o próprio usuário tenha esse cargo
              return (
                ehCargoPatrono &&
                (meuMembroId === null || String(m.id) !== String(meuMembroId))
              );
            })
            .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR'));

          setPatronos(apenasPatronos);
        }
      } catch (error) {
        console.error('Erro ao buscar os dados do perfil:', error);
      } finally {
        if (ativo) setCarregandoPatronos(false);
      }
    };

    carregarDados();

    return () => {
      ativo = false;
    };
  }, []);

  const ehPatrono = cargo === 'Patrono' || cargo === 'Patronesse';

  const handleCargoChange = (novoCargo) => {
    setCargo(novoCargo);
    if (novoCargo === 'Patrono' || novoCargo === 'Patronesse') {
      setPatronoId('');
    }
  };

  const handleFotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFotoFile(file);
      setFotoPreview(URL.createObjectURL(file));
    }
  };

  // =========================================================================
  // SUBMIT 1: PERFIL PÚBLICO (Member) -> /api/auth/profile (JSON)
  // =========================================================================
  const handleSubmitPerfil = async (e) => {
    e.preventDefault();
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

      if (response.ok) {
        if (nome.trim()) localStorage.setItem('nomeCompleto', nome.trim());
        alert('Perfil público atualizado com sucesso!');
      } else {
        const errorData = await response.json().catch(() => ({}));
        alert(`Erro: ${errorData.error || 'Não foi possível atualizar o perfil.'}`);
      }
    } catch (error) {
      console.error('Erro ao atualizar perfil:', error);
      alert('Erro de conexão com o servidor.');
    } finally {
      setSalvandoPerfil(false);
    }
  };

  // =========================================================================
  // SUBMIT 2: DADOS DA CONTA (User) -> /api/auth/account (FormData)
  // =========================================================================
  const handleSubmitConta = async (e) => {
    e.preventDefault();

    if (senha || confirmPassword) {
      if (senha !== confirmPassword) {
        alert('As senhas não coincidem. Tente novamente!');
        return;
      }
    }

    const formData = new FormData();
    if (nome.trim()) formData.append('name', nome.trim());
    if (email.trim()) formData.append('email', email.trim());
    if (senha) formData.append('password', senha);
    if (fotoFile) formData.append('foto', fotoFile);

    setSalvandoConta(true);
    try {
      const response = await fetch(`${apiURL}/api/auth/account`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: formData,
      });

      if (response.ok) {
        if (nome.trim()) localStorage.setItem('nomeCompleto', nome.trim());
        alert('Dados da conta atualizados com sucesso!');
        setSenha('');
        setConfirmPassword('');
        setFotoFile(null);
      } else {
        const errorData = await response.json().catch(() => ({}));
        alert(`Erro: ${errorData.error || 'Não foi possível atualizar a conta.'}`);
      }
    } catch (error) {
      console.error('Erro ao atualizar conta:', error);
      alert('Erro de conexão com o servidor.');
    } finally {
      setSalvandoConta(false);
    }
  };

  return (
    <>
      {/* CARD 1: PERFIL PÚBLICO */}
      <div className='conta-container'>
        <div className='conta-content'>
          <h2 className='conta-content-title'>Perfil Público (Membros)</h2>
          <form onSubmit={handleSubmitPerfil} className='conta-content-form'>

            <div className='conta-content-form-item'>
              <label htmlFor="nome-perfil">NOME DE EXIBIÇÃO</label>
              <div className='conta-content-form-input'>
                <span className='conta-content-form-input-icon'>👤</span>
                <input
                  type="text"
                  id='nome-perfil'
                  placeholder='Como seu nome deve aparecer no site'
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                />
              </div>
            </div>

            <div className='conta-content-form-password'>
              {/* SELECT DE CARGO */}
              <div className='conta-content-form-item'>
                <label htmlFor="cargo">CARGO / CATEGORIA</label>
                <div className='conta-content-form-input'>
                  <span className='conta-content-form-input-icon'>💼</span>
                  <select
                    id='cargo'
                    className='conta-select-input'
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

              {/* CADEIRA COM PREFIXO FIXO */}
              <div className='conta-content-form-item'>
                <label htmlFor="cadeiraOcupacao">CADEIRA DE OCUPAÇÃO</label>
                <div className='conta-content-form-input conta-input-prefix-wrapper'>
                  <span className='conta-content-form-input-icon'>🪑</span>
                  <span className='conta-input-prefix'>Cadeira n°</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    id='cadeiraOcupacao'
                    placeholder='Ex: 05'
                    maxLength={3}
                    value={cadeiraOcupacao}
                    onChange={(e) => {
                      const apenasNumeros = e.target.value.replace(/\D/g, '');
                      setCadeiraOcupacao(apenasNumeros);
                    }}
                  />
                </div>
              </div>
            </div>

            {/* PATRONO / PATRONESSE (LISTA SUSPENSA) */}
            {!ehPatrono && (
              <div className='conta-content-form-item'>
                <label htmlFor="patronoId">PATRONO / PATRONESSE DA CADEIRA</label>
                <div className='conta-content-form-input'>
                  <span className='conta-content-form-input-icon'>🏛️</span>
                  <select
                    id='patronoId'
                    className='conta-select-input'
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
                        {p.cadeiraOcupacao ? ` — ${p.cadeiraOcupacao}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div className='conta-content-form-item'>
              <label htmlFor="linkLattes">LINK DO CURRÍCULO LATTES</label>
              <div className='conta-content-form-input'>
                <span className='conta-content-form-input-icon'>🔗</span>
                <input
                  type="url"
                  id='linkLattes'
                  placeholder='https://lattes.cnpq.br/...'
                  value={linkLattes}
                  onChange={(e) => setLinkLattes(e.target.value)}
                />
              </div>
            </div>

            <div className='conta-content-form-item'>
              <label htmlFor="linkORCID">LINK DO CURRÍCULO ORCID</label>
              <div className='conta-content-form-input'>
                <span className='conta-content-form-input-icon'>🔗</span>
                <input
                  type="url"
                  id='linkORCID'
                  placeholder='https://orcid.org/0000-0000-0000-0000'
                  value={linkORCID}
                  onChange={(e) => setLinkORCID(e.target.value)}
                />
              </div>
            </div>

            <div className='conta-content-form-item'>
              <label htmlFor="linkORCID">LINK DO CURRÍCULO ORCID</label>
              <div className='conta-content-form-input'>
                <span className='conta-content-form-input-icon'>🔗</span>
                <input
                  type="url"
                  id='linkORCID'
                  placeholder='https://orcid.org/0000-0000-0000-0000'
                  value={linkORCID}
                  onChange={(e) => setLinkORCID(e.target.value)}
                />
              </div>
            </div>

            <div className='conta-content-form-item'>
              <label htmlFor="bio">BIOGRAFIA</label>
              <div className='conta-content-form-input' style={{ height: 'auto', padding: '10px' }}>
                <span className='conta-content-form-input-icon' style={{ alignSelf: 'flex-start' }}>📝</span>
                <textarea
                  id='bio'
                  placeholder='Escreva um breve resumo sobre você e sua trajetória...'
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  style={{
                    width: '100%',
                    border: 'none',
                    outline: 'none',
                    background: 'transparent',
                    minHeight: '100px',
                    resize: 'vertical',
                    marginLeft: '10px',
                    color: 'inherit',
                  }}
                />
              </div>
            </div>

            <button
              type='submit'
              className='conta-content-form-button'
              disabled={salvandoPerfil}
            >
              {salvandoPerfil ? 'SALVANDO PERFIL...' : 'SALVAR PERFIL'}
            </button>
          </form>
        </div>
      </div>

      {/* CARD 2: CONFIGURAÇÕES DA CONTA */}
      <div className='conta-container'>
        <div className='conta-content'>
          <h2 className='conta-content-title'>Configurações da Conta</h2>

          <form onSubmit={handleSubmitConta} className='conta-content-form'>
            {/* ÁREA DA FOTO DE PERFIL */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '30px' }}>
              <div
                style={{
                  width: '120px', height: '120px', borderRadius: '50%',
                  backgroundColor: '#eaeaea', overflow: 'hidden',
                  display: 'flex', justifyContent: 'center', alignItems: 'center',
                  border: '3px solid #0056b3', marginBottom: '10px',
                }}
              >
                {fotoPreview ? (
                  <img src={fotoPreview} alt="Preview do Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <span style={{ fontSize: '40px', color: '#888' }}>
                    {nome ? nome.charAt(0).toUpperCase() : '👤'}
                  </span>
                )}
              </div>

              <label style={{ cursor: 'pointer', color: '#0056b3', fontWeight: 'bold', fontSize: '14px' }}>
                ✏️ Alterar Foto de Perfil
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFotoChange}
                  style={{ display: 'none' }}
                />
              </label>
            </div>

            <div className='conta-content-form-item'>
              <label htmlFor="nome-conta">NOME COMPLETO</label>
              <div className='conta-content-form-input'>
                <span className='conta-content-form-input-icon'>👤</span>
                <input
                  type="text"
                  id='nome-conta'
                  placeholder='Seu nome completo'
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className='conta-content-form-item'>
              <label htmlFor="email">E-MAIL DE ACESSO</label>
              <div className='conta-content-form-input'>
                <span className='conta-content-form-input-icon'>✉️</span>
                <input
                  type="email"
                  id='email'
                  placeholder='exemplo@amc-ma.org'
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className='conta-content-form-item'>
              <label htmlFor="senha">NOVA SENHA (OPCIONAL)</label>
              <div className='conta-content-form-input'>
                <span className='conta-content-form-input-icon'>🔒</span>
                <input
                  type="password"
                  id='senha'
                  placeholder='Digite apenas se quiser alterar a atual'
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                />
              </div>
              <small style={{ color: '#888', marginTop: '5px', display: 'block' }}>
                Deixe em branco para manter a senha atual. Se for alterar, use no mínimo 8 caracteres com letras, números e símbolos.
              </small>
            </div>

            <div className='conta-content-form-item'>
              <label htmlFor="confirmPassword">CONFIRMAR SENHA</label>
              <div className='conta-content-form-input'>
                <span className='conta-content-form-input-icon'>🔐</span>
                <input
                  type="password"
                  id='confirmPassword'
                  placeholder='Repita a senha'
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            </div>

            <button
              type='submit'
              className='conta-content-form-button'
              style={{ marginTop: '20px' }}
              disabled={salvandoConta}
            >
              {salvandoConta ? 'SALVANDO CONTA...' : 'SALVAR ALTERAÇÕES DA CONTA'}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}