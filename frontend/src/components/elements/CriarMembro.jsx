import React, { useState, useEffect } from 'react';
import './CriarMembro.css';

const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function FormCriarMembro({ onVoltar }) {
  const [name, setNome] = useState('');
  const [cargo, setCargo] = useState('Membro Efetivo');
  const [cadeiraOcupacao, setCadeiraOcupacao] = useState('');
  const [linkLattes, setLinkLattes] = useState('');
  const [linkORCID, setLinkORCID] = useState('');
  const [bio, setBio] = useState('');
  const [email, setEmail] = useState('');
  const [patronoId, setPatronoId] = useState('');

  const [patronos, setPatronos] = useState([]);
  const [carregandoPatronos, setCarregandoPatronos] = useState(true);

  const [fotoFile, setFotoFile] = useState(null);
  const [fotoPreview, setFotoPreview] = useState('');
  const [mensagem, setMensagem] = useState({ texto: '', tipo: '' });

  // Busca todos os membros e filtra apenas Patronos e Patronesses
  useEffect(() => {
    let ativo = true;

    const carregarPatronos = async () => {
      try {
        const response = await fetch(`${apiURL}/api/auth/members`);
        if (!ativo) return;

        if (response.ok) {
          const dados = await response.json();
          const lista = Array.isArray(dados) ? dados : dados.members || [];

          const apenasPatronos = lista
            .filter((m) => {
              const cargoNormalizado = (m.cargo || '').trim().toLowerCase();
              return (
                cargoNormalizado === 'patrono' ||
                cargoNormalizado === 'patronesse'
              );
            })
            .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR'));

          setPatronos(apenasPatronos);
        }
      } catch (error) {
        console.error('Erro ao carregar lista de patronos:', error);
      } finally {
        if (ativo) setCarregandoPatronos(false);
      }
    };

    carregarPatronos();

    return () => {
      ativo = false;
    };
  }, []);

  const ehPatrono = cargo === 'Patrono' || cargo === 'Patronesse';

  const handleCargoChange = (novoCargo) => {
    setCargo(novoCargo);
    // Se o próprio membro cadastrado for Patrono/Patronesse, limpa o vínculo
    if (novoCargo === 'Patrono' || novoCargo === 'Patronesse') {
      setPatronoId('');
    }
  };

  const handleUploadFoto = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFotoFile(file);
      setFotoPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMensagem({ texto: 'Salvando...', tipo: 'loading' });

    // const cadeiraFormatada = cadeiraOcupacao
    //   ? `Cadeira n° ${cadeiraOcupacao.padStart(2, '0')}`
    //   : null;

    try {
      const formData = new FormData();
      formData.append('name', name);
      if (cargo) formData.append('cargo', cargo);
      if (cadeiraOcupacao) formData.append('cadeiraOcupacao', cadeiraOcupacao);
      if (linkLattes) formData.append('linkLattes', linkLattes);
      if (linkORCID) formData.append('linkORCID', linkORCID);
      if (bio) formData.append('bio', bio);
      if (fotoFile) formData.append('foto', fotoFile);
      if (email) formData.append('email', email);
      if (patronoId) formData.append('patrono', !ehPatrono && patronoId ? patronoId : null)

      const response = await fetch(`${apiURL}/api/admin/members`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: formData,
      });

      if (response.ok) {
        setMensagem({ texto: 'Membro cadastrado com sucesso!', tipo: 'sucesso' });
        setTimeout(() => onVoltar(), 1000);
      } else {
        const erroData = await response.json().catch(() => ({}));
        setMensagem({ texto: erroData.error || 'Erro ao cadastrar.', tipo: 'erro' });
      }
    } catch (error) {
      console.error('Erro ao cadastrar membro:', error);
      setMensagem({ texto: 'Erro de conexão com o servidor.', tipo: 'erro' });
    }
  };

  return (
    <div className="form-admin-interno">
      <div className="form-admin-header">
        <h2>CRIAR MEMBRO</h2>
        <button type="button" className="btn-voltar" onClick={onVoltar}>
          ← Voltar para Gestão
        </button>
      </div>

      {mensagem.texto && (
        <div className={`mensagem-alerta ${mensagem.tipo}`}>{mensagem.texto}</div>
      )}

      <form onSubmit={handleSubmit} className="admin-form">
        {/* ÁREA DA FOTO DE PERFIL */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '20px' }}>
          <div
            style={{
              width: '100px',
              height: '100px',
              borderRadius: '50%',
              backgroundColor: '#eaeaea',
              overflow: 'hidden',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              border: '2px solid #ccc',
              marginBottom: '10px',
            }}
          >
            {fotoPreview ? (
              <img
                src={fotoPreview}
                alt="Preview"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <span style={{ fontSize: '30px', color: '#888' }}>
                {name ? name.charAt(0).toUpperCase() : '👤'}
              </span>
            )}
          </div>
          <label style={{ cursor: 'pointer', color: '#0056b3', fontSize: '13px', fontWeight: 'bold' }}>
            📎 Alterar Foto do Membro
            <input
              type="file"
              accept="image/*"
              onChange={handleUploadFoto}
              style={{ display: 'none' }}
            />
          </label>
        </div>

        {/* CAMPOS DE TEXTO */}
        <div className="form-grupo">
          <label>Nome Completo *</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setNome(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="email">E-mail</label>
          <input
            id="email"
            type="email"
            className="input-form"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="exemplo@amc-ma.org"
            required
          />
        </div>

        <div className="form-grupo-duplo">
          <div className="form-group">
            <label htmlFor="cargo">Cargo / Categoria</label>
            <select
              id="cargo"
              className="select-form"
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
              <option value="Patrono">Patrono</option>
              <option value="Patronesse">Patronesse</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="cadeira">Cadeira de Ocupação</label>
            <div className="input-prefix-group">
              <span className="input-prefix">Cadeira n°</span>
              <input
                id="cadeira"
                type="text"
                inputMode="numeric"
                className="input-com-prefixo"
                value={cadeiraOcupacao}
                onChange={(e) => {
                  const apenasNumeros = e.target.value.replace(/\D/g, '');
                  setCadeiraOcupacao(apenasNumeros);
                }}
                placeholder="Ex: 15"
                maxLength={3}
              />
            </div>
          </div>
        </div>

        {/* LISTA SUSPENSA DE PATRONO / PATRONESSE */}
        {!ehPatrono && (
          <div className="form-group">
            <label htmlFor="patronoId">Patrono / Patronesse da Cadeira</label>
            <select
              id="patronoId"
              className="select-form"
              value={patronoId}
              onChange={(e) => setPatronoId(e.target.value)}
              disabled={carregandoPatronos}
            >
              <option value="">
                {carregandoPatronos
                  ? 'Carregando patronos...'
                  : patronos.length === 0
                  ? 'Nenhum patrono cadastrado ainda'
                  : 'Selecione o patrono (opcional)...'}
              </option>

              {patronos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.cadeiraOcupacao ? ` — ${p.cadeiraOcupacao}` : ''}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="form-grupo">
          <label>Link do Lattes</label>
          <input
            type="url"
            value={linkLattes}
            onChange={(e) => setLinkLattes(e.target.value)}
          />
        </div>

        <div className="form-grupo">
          <label>Link ORCID</label>
          <input
            type="url"
            value={linkORCID}
            onChange={(e) => setLinkORCID(e.target.value)}
          />
        </div>

        <div className="form-grupo">
          <label>Biografia Curta</label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows="4"
          ></textarea>
        </div>

        <button type="submit" className="admin-btn-salvar">
          Salvar Alterações
        </button>
      </form>
    </div>
  );
}