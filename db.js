/**
 * MONITORA VIDA — db.js
 * Banco de dados local (localStorage)
 * Simula um backend com operações CRUD completas.
 * Em produção, substituir as funções por chamadas fetch() à API REST.
 */

const DB = (() => {

  const PREFIX = 'monitora_vida_';

  // ─── Utilitários internos ───────────────────────────────────
  function _get(key) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }

  function _set(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error('[DB] Erro ao salvar:', e);
      return false;
    }
  }

  function _generateId(prefix = 'id') {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function _timestamp() {
    return new Date().toISOString();
  }

  // ─── Tabela: responsaveis ───────────────────────────────────
  const Responsaveis = {

    /** Lista todos os responsáveis */
    listar() {
      return _get('responsaveis') || [];
    },

    /** Busca por ID */
    buscarPorId(id) {
      return this.listar().find(r => r.id === id) || null;
    },

    /** Busca por e-mail */
    buscarPorEmail(email) {
      return this.listar().find(r => r.email === email.toLowerCase()) || null;
    },

    /** Cadastra novo responsável. Retorna { ok, id, erro } */
    cadastrar(dados) {
      const lista = this.listar();

      // Verifica e-mail duplicado
      if (lista.some(r => r.email === dados.email.toLowerCase())) {
        return { ok: false, erro: 'E-mail já cadastrado.' };
      }

      const novo = {
        id:          _generateId('resp'),
        nome:        dados.nome.trim(),
        cpf:         dados.cpf.replace(/\D/g, ''),
        rg:          dados.rg || '',
        nascimento:  dados.nascimento,
        telefone:    dados.telefone.replace(/\D/g, ''),
        email:       dados.email.toLowerCase().trim(),
        parentesco:  dados.parentesco,
        cep:         dados.cep || '',
        endereco:    dados.endereco || '',
        senha_hash:  _hashSenha(dados.senha),
        criado_em:   _timestamp(),
        atualizado_em: _timestamp(),
        ativo:       true,
        pacientes_ids: [],
      };

      lista.push(novo);
      _set('responsaveis', lista);
      return { ok: true, id: novo.id };
    },

    /** Atualiza responsável */
    atualizar(id, dados) {
      const lista = this.listar();
      const idx   = lista.findIndex(r => r.id === id);
      if (idx === -1) return { ok: false, erro: 'Responsável não encontrado.' };

      lista[idx] = { ...lista[idx], ...dados, atualizado_em: _timestamp() };
      _set('responsaveis', lista);
      return { ok: true };
    },

    /** Vincula paciente ao responsável */
    vincularPaciente(respId, pacId) {
      const lista = this.listar();
      const idx   = lista.findIndex(r => r.id === respId);
      if (idx === -1) return false;
      if (!lista[idx].pacientes_ids.includes(pacId)) {
        lista[idx].pacientes_ids.push(pacId);
        lista[idx].atualizado_em = _timestamp();
        _set('responsaveis', lista);
      }
      return true;
    },

    /** Autentica responsável. Retorna { ok, responsavel } ou { ok: false, erro } */
    autenticar(email, senha) {
      const resp = this.buscarPorEmail(email);
      if (!resp)                        return { ok: false, erro: 'E-mail não encontrado.' };
      if (!resp.ativo)                  return { ok: false, erro: 'Conta desativada.' };
      if (resp.senha_hash !== _hashSenha(senha)) return { ok: false, erro: 'Senha incorreta.' };

      // Salva sessão
      Sessao.iniciar(resp.id, 'responsavel');
      return { ok: true, responsavel: _semSenha(resp) };
    },
  };

  // ─── Tabela: pacientes ──────────────────────────────────────
  const Pacientes = {

    listar() {
      return _get('pacientes') || [];
    },

    buscarPorId(id) {
      return this.listar().find(p => p.id === id) || null;
    },

    buscarPorResponsavel(respId) {
      return this.listar().filter(p => p.responsavel_id === respId);
    },

    /** Cadastra novo paciente. Retorna { ok, id, erro } */
    cadastrar(dados, responsavelId) {
      const lista = this.listar();

      const novo = {
        id:              _generateId('pac'),
        responsavel_id:  responsavelId,
        nome:            dados.nome.trim(),
        cpf:             (dados.cpf || '').replace(/\D/g, ''),
        nascimento:      dados.nascimento,
        sexo:            dados.sexo,
        telefone:        (dados.telefone || '').replace(/\D/g, ''),
        tipo_sanguineo:  dados.tipo_sanguineo || '',
        diagnostico:     dados.diagnostico.trim(),
        alergias:        dados.alergias || '',
        observacoes:     dados.observacoes.trim(),
        endereco:        dados.endereco || '',
        cuidador_id:     null,
        medico_id:       null,
        criado_em:       _timestamp(),
        atualizado_em:   _timestamp(),
        ativo:           true,
      };

      lista.push(novo);
      _set('pacientes', lista);
      return { ok: true, id: novo.id };
    },

    atualizar(id, dados) {
      const lista = this.listar();
      const idx   = lista.findIndex(p => p.id === id);
      if (idx === -1) return { ok: false, erro: 'Paciente não encontrado.' };

      lista[idx] = { ...lista[idx], ...dados, atualizado_em: _timestamp() };
      _set('pacientes', lista);
      return { ok: true };
    },
  };

  // ─── Sessão do usuário ──────────────────────────────────────
  const Sessao = {
    iniciar(userId, tipo) {
      _set('sessao', { userId, tipo, inicio: _timestamp() });
    },
    obter() {
      return _get('sessao');
    },
    encerrar() {
      localStorage.removeItem(PREFIX + 'sessao');
    },
    estaLogado() {
      return !!this.obter();
    },
  };

  // ─── Log de auditoria ───────────────────────────────────────
  const Log = {
    registrar(acao, dados = {}) {
      const logs = _get('logs') || [];
      logs.push({
        id:        _generateId('log'),
        acao,
        dados,
        timestamp: _timestamp(),
        sessao:    Sessao.obter(),
      });
      // Mantém no máximo 500 logs
      if (logs.length > 500) logs.splice(0, logs.length - 500);
      _set('logs', logs);
    },
    listar() {
      return _get('logs') || [];
    },
  };

  // ─── Helpers privados ───────────────────────────────────────
  // Hash simples (NÃO usar em produção — usar bcrypt no backend)
  function _hashSenha(senha) {
    let hash = 0;
    const str = senha + 'monitora_vida_salt_2025';
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
      hash |= 0;
    }
    return 'h' + Math.abs(hash).toString(36);
  }

  function _semSenha(obj) {
    const { senha_hash, ...resto } = obj;
    return resto;
  }

 
  return {
    Responsaveis,
    Pacientes,
    Sessao,
    Log,


    resetar() {
      Object.keys(localStorage)
        .filter(k => k.startsWith(PREFIX))
        .forEach(k => localStorage.removeItem(k));
      console.warn('[DB] Banco resetado.');
    },

  
    exportar() {
      return {
        responsaveis: Responsaveis.listar().map(r => {
          const { senha_hash, ...resto } = r;
          return resto;
        }),
        pacientes: Pacientes.listar(),
        logs: Log.listar(),
        exportado_em: new Date().toISOString(),
      };
    },

    stats() {
      return {
        responsaveis: Responsaveis.listar().length,
        pacientes:    Pacientes.listar().length,
        logs:         Log.listar().length,
      };
    },
  };

})();


window.DB = DB;
console.info('[Monitora Vida] Banco de dados inicializado.', DB.stats());