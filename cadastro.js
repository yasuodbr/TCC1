
let currentStep = 1;
const TOTAL_STEPS = 3;


document.addEventListener('DOMContentLoaded', () => {
  initMasks();
  initPasswordStrength();
  initFormSubmit();
  updateNavbar();
});


function nextStep(from) {
  if (!validateStep(from)) return;
  goToStep(from + 1);
}

function prevStep(from) {
  goToStep(from - 1);
}

function goToStep(step) {

  document.getElementById(`step${currentStep}`).classList.remove('active');
  document.getElementById(`step-ind-${currentStep}`).classList.remove('active');
  document.getElementById(`step-ind-${currentStep}`).classList.add('done');

 
  currentStep = step;
  document.getElementById(`step${currentStep}`).classList.add('active');


  document.getElementById(`step-ind-${currentStep}`).classList.add('active');
  document.getElementById(`step-ind-${currentStep}`).classList.remove('done');

  
  const pct = Math.round((currentStep / TOTAL_STEPS) * 100);
  document.getElementById('progressFill').style.width = `${pct}%`;
  document.getElementById('progressLabel').textContent = `Passo ${currentStep} de ${TOTAL_STEPS}`;

 
  document.querySelector('.cadastro-form-area').scrollTo({ top: 0, behavior: 'smooth' });
}

// ─── Validação por step ──────────────────────────────────────
function validateStep(step) {
  const rules = {
    1: [
      { id: 'resp_nome',        msg: 'Nome completo é obrigatório.',       check: v => v.trim().split(' ').length >= 2 },
      { id: 'resp_cpf',         msg: 'CPF inválido.',                       check: v => validarCPF(v) },
      { id: 'resp_nascimento',  msg: 'Data de nascimento é obrigatória.',   check: v => !!v },
      { id: 'resp_telefone',    msg: 'Telefone inválido.',                  check: v => v.replace(/\D/g,'').length >= 10 },
      { id: 'resp_email',       msg: 'E-mail inválido.',                    check: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) },
      { id: 'resp_parentesco',  msg: 'Selecione o grau de parentesco.',     check: v => !!v },
    ],
    2: [
      { id: 'pac_nome',         msg: 'Nome do paciente é obrigatório.',     check: v => v.trim().split(' ').length >= 2 },
      { id: 'pac_nascimento',   msg: 'Data de nascimento é obrigatória.',   check: v => !!v },
      { id: 'pac_sexo',         msg: 'Selecione o sexo.',                   check: v => !!v },
      { id: 'pac_diagnostico',  msg: 'Diagnóstico é obrigatório.',          check: v => v.trim().length >= 3 },
      { id: 'pac_observacoes',  msg: 'Observações são obrigatórias.',       check: v => v.trim().length >= 10 },
    ],
    3: [
      { id: 'login_email',      msg: 'E-mail inválido.',                    check: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) },
      { id: 'login_senha',      msg: 'Senha deve ter ao menos 8 caracteres.', check: v => v.length >= 8 },
      {
        id: 'login_confirma',
        msg: 'As senhas não coincidem.',
        check: v => v === document.getElementById('login_senha').value,
      },
    ],
  };

  let valid = true;


  clearErrors();

  (rules[step] || []).forEach(rule => {
    const el  = document.getElementById(rule.id);
    const val = el ? el.value : '';
    if (!rule.check(val)) {
      showError(rule.id, rule.msg);
      if (valid) el?.focus();
      valid = false;
    } else {
      el?.classList.add('valid');
    }
  });

  if (step === 3) {
    const cb = document.getElementById('aceite_termos');
    if (!cb.checked) {
      showError('aceite_termos', 'Você deve aceitar os termos para continuar.');
      valid = false;
    }
  }

  return valid;
}

function showError(fieldId, msg) {
  const el  = document.getElementById(fieldId);
  const err = document.getElementById(`err_${fieldId}`);
  if (el)  el.classList.add('error');
  if (err) err.textContent = msg;
}

function clearErrors() {
  document.querySelectorAll('.error-msg').forEach(e => e.textContent = '');
  document.querySelectorAll('.error').forEach(e => e.classList.remove('error'));
}


function initFormSubmit() {
  document.getElementById('cadastroForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateStep(3)) return;

    const btn = document.getElementById('submitBtn');
    btn.disabled    = true;
    btn.textContent = '⏳ Salvando...';

    try {
   
      const dadosResp = {
        nome:        val('resp_nome'),
        cpf:         val('resp_cpf'),
        rg:          val('resp_rg'),
        nascimento:  val('resp_nascimento'),
        telefone:    val('resp_telefone'),
        email:       val('login_email'),          // e-mail de login
        parentesco:  val('resp_parentesco'),
        cep:         val('resp_cep'),
        endereco:    val('resp_endereco'),
        senha:       val('login_senha'),
      };

      const dadosPac = {
        nome:           val('pac_nome'),
        cpf:            val('pac_cpf'),
        nascimento:     val('pac_nascimento'),
        sexo:           val('pac_sexo'),
        telefone:       val('pac_telefone'),
        tipo_sanguineo: val('pac_tipo_sanguineo'),
        diagnostico:    val('pac_diagnostico'),
        alergias:       val('pac_alergias'),
        observacoes:    val('pac_observacoes'),
        endereco:       val('pac_endereco'),
      };

      
      await sleep(800);

    
      const resultResp = DB.Responsaveis.cadastrar(dadosResp);

      if (!resultResp.ok) {
        alert(`Erro: ${resultResp.erro}`);
        btn.disabled    = false;
        btn.innerHTML   = '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg> Criar Conta';
        return;
      }

      const resultPac = DB.Pacientes.cadastrar(dadosPac, resultResp.id);

      if (resultPac.ok) {
        DB.Responsaveis.vincularPaciente(resultResp.id, resultPac.id);
      }

      
      DB.Log.registrar('CADASTRO_COMPLETO', {
        responsavel_id: resultResp.id,
        paciente_id:    resultPac.id,
      });

  
      document.getElementById('cadastroForm').style.display = 'none';
      const s = document.getElementById('successScreen');
      s.style.display = 'flex';
      document.getElementById('successMsg').textContent =
        `Bem-vindo(a), ${dadosResp.nome.split(' ')[0]}! Sua conta foi criada com sucesso.`;

      console.info('[Monitora Vida] Cadastro salvo:', DB.stats());

    } catch (err) {
      console.error('[Cadastro] Erro inesperado:', err);
      alert('Ocorreu um erro inesperado. Tente novamente.');
      btn.disabled = false;
    }
  });
}


function initMasks() {

  maskCPF('resp_cpf');
  maskCPF('pac_cpf');

 
  maskTel('resp_telefone');
  maskTel('pac_telefone');


  const cepEl = document.getElementById('resp_cep');
  if (cepEl) {
    cepEl.addEventListener('input', () => {
      let v = cepEl.value.replace(/\D/g, '').slice(0, 8);
      if (v.length > 5) v = v.slice(0,5) + '-' + v.slice(5);
      cepEl.value = v;
    });
   
    cepEl.addEventListener('blur', buscarCEP);
  }

 
  const rgEl = document.getElementById('resp_rg');
  if (rgEl) {
    rgEl.addEventListener('input', () => {
      let v = rgEl.value.replace(/\D/g, '').slice(0, 9);
      if (v.length > 8)      v = v.slice(0,2) + '.' + v.slice(2,5) + '.' + v.slice(5,8) + '-' + v.slice(8);
      else if (v.length > 5) v = v.slice(0,2) + '.' + v.slice(2,5) + '.' + v.slice(5);
      else if (v.length > 2) v = v.slice(0,2) + '.' + v.slice(2);
      rgEl.value = v;
    });
  }
}

function maskCPF(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener('input', () => {
    let v = el.value.replace(/\D/g, '').slice(0, 11);
    if (v.length > 9)      v = v.slice(0,3)+'.'+v.slice(3,6)+'.'+v.slice(6,9)+'-'+v.slice(9);
    else if (v.length > 6) v = v.slice(0,3)+'.'+v.slice(3,6)+'.'+v.slice(6);
    else if (v.length > 3) v = v.slice(0,3)+'.'+v.slice(3);
    el.value = v;
  });
}

function maskTel(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener('input', () => {
    let v = el.value.replace(/\D/g, '').slice(0, 11);
    if (v.length > 6)      v = '('+v.slice(0,2)+') '+v.slice(2,7)+'-'+v.slice(7);
    else if (v.length > 2) v = '('+v.slice(0,2)+') '+v.slice(2);
    el.value = v;
  });
}


async function buscarCEP() {
  const cep = document.getElementById('resp_cep').value.replace(/\D/g,'');
  if (cep.length !== 8) return;

  try {
    const res  = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
    const data = await res.json();
    if (!data.erro) {
      const endEl = document.getElementById('resp_endereco');
      if (endEl && !endEl.value) {
        endEl.value = `${data.logradouro}, ${data.bairro}, ${data.localidade} — ${data.uf}`;
      }
    }
  } catch { /* silencioso — usuário preenche manualmente */ }
}


function initPasswordStrength() {
  const el = document.getElementById('login_senha');
  if (!el) return;

  el.addEventListener('input', () => {
    const v      = el.value;
    const fill   = document.getElementById('strengthFill');
    const label  = document.getElementById('strengthLabel');
    const strength = calcStrength(v);

    const levels = [
      { pct: '0%',   color: 'transparent',  text: '' },
      { pct: '25%',  color: '#E53E3E',      text: 'Fraca' },
      { pct: '50%',  color: '#E67E22',      text: 'Regular' },
      { pct: '75%',  color: '#ECC94B',      text: 'Boa' },
      { pct: '100%', color: '#2E8B57',      text: 'Forte' },
    ];

    fill.style.width      = levels[strength].pct;
    fill.style.background = levels[strength].color;
    label.textContent     = levels[strength].text;
    label.style.color     = levels[strength].color;
  });
}

function calcStrength(senha) {
  if (!senha) return 0;
  let score = 0;
  if (senha.length >= 8)  score++;
  if (senha.length >= 12) score++;
  if (/[A-Z]/.test(senha) && /[a-z]/.test(senha)) score++;
  if (/[0-9]/.test(senha)) score++;
  if (/[^A-Za-z0-9]/.test(senha)) score++;
  return Math.min(4, score);
}


function togglePass(fieldId, btn) {
  const el = document.getElementById(fieldId);
  if (!el) return;
  const show = el.type === 'password';
  el.type = show ? 'text' : 'password';
  btn.style.color = show ? 'var(--blue-deep)' : 'var(--gray-500)';
}

─
function updateNavbar() {
  const nav = document.getElementById('navbar');
  window.addEventListener('scroll', () => {
    nav?.classList.toggle('scrolled', window.scrollY > 10);
  }, { passive: true });
}


function validarCPF(cpf) {
  const nums = cpf.replace(/\D/g, '');
  if (nums.length !== 11 || /^(\d)\1+$/.test(nums)) return false;

  let soma = 0;
  for (let i = 0; i < 9; i++) soma += +nums[i] * (10 - i);
  let r = (soma * 10) % 11;
  if (r === 10 || r === 11) r = 0;
  if (r !== +nums[9]) return false;

  soma = 0;
  for (let i = 0; i < 10; i++) soma += +nums[i] * (11 - i);
  r = (soma * 10) % 11;
  if (r === 10 || r === 11) r = 0;
  return r === +nums[10];
}


const val  = id => (document.getElementById(id)?.value || '').trim();
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));