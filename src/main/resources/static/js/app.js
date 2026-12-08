const $ = (seletor) => document.querySelector(seletor);

const isoParaBr = (iso) => iso.split('-').reverse().join('/');
const brParaIso = (br) => br.split('/').reverse().join('-');

let toastTimer;
function ocultarToast() {
    const el = $('#toast');
    if (typeof el.hidePopover === 'function') {
        try { el.hidePopover(); } catch (e) {}
    }
    el.hidden = true;
}

function toast(mensagem, ok = false) {
    const el = $('#toast');
    el.textContent = mensagem;
    el.className = ok ? 'toast ok' : 'toast';
    el.hidden = false;
    if (typeof el.showPopover === 'function') {
        try {
            el.hidePopover();
        } catch (e) {}
        try {
            el.showPopover();
        } catch (e) {}
    }
    clearTimeout(toastTimer);
    toastTimer = setTimeout(ocultarToast, 4000);
}

/* ---------- Utilitários de validação ---------- */
function mostrarAlertaFormulario(alertEl, titulo, itens = []) {
    alertEl.replaceChildren();
    const strong = document.createElement('strong');
    strong.textContent = titulo;
    alertEl.append(strong);

    if (itens.length > 0) {
        const ul = document.createElement('ul');
        itens.forEach((texto) => {
            const li = document.createElement('li');
            li.textContent = texto;
            ul.append(li);
        });
        alertEl.append(ul);
    }
    alertEl.hidden = false;
}

function limparErrosFormulario(form, alertEl) {
    form.querySelectorAll('.field.invalid').forEach((f) => f.classList.remove('invalid'));
    if (alertEl) {
        alertEl.hidden = true;
        alertEl.replaceChildren();
    }
}

function validarCamposObrigatorios(form, alertEl) {
    const faltantes = [];
    let primeiroInvalido = null;

    form.querySelectorAll('input[required]').forEach((input) => {
        const field = input.closest('.field');
        const vazio = !input.value.trim();
        if (field) field.classList.toggle('invalid', vazio);
        if (vazio) {
            faltantes.push(input.dataset.label || input.name);
            if (!primeiroInvalido) primeiroInvalido = input;
        }
    });

    if (faltantes.length > 0) {
        mostrarAlertaFormulario(alertEl, 'Preencha os seguintes campos obrigatórios:', faltantes);
        primeiroInvalido.focus();
        return false;
    }

    alertEl.hidden = true;
    return true;
}

function configurarLimpezaAoDigitar(form, alertEl) {
    form.querySelectorAll('input').forEach((input) => {
        input.addEventListener('input', () => {
            const field = input.closest('.field');
            if (field && field.classList.contains('invalid') && input.value.trim()) {
                field.classList.remove('invalid');
            }
            if (!form.querySelector('.field.invalid') && alertEl) {
                alertEl.hidden = true;
            }
        });
    });
}

/* ---------- Mostrar / ocultar senha ---------- */
function definirVisibilidadeSenha(btn, mostrar) {
    const wrap = btn.closest('.input-wrap');
    const input = wrap.querySelector('input');
    const eye = btn.querySelector('.icon-eye');
    const eyeOff = btn.querySelector('.icon-eye-off');

    input.type = mostrar ? 'text' : 'password';
    eye.hidden = mostrar;
    eyeOff.hidden = !mostrar;
    btn.setAttribute('aria-label', mostrar ? 'Ocultar senha' : 'Mostrar senha');
}

function ocultarSenhasDoFormulario(form) {
    form.querySelectorAll('.toggle-password').forEach((btn) => definirVisibilidadeSenha(btn, false));
}

document.querySelectorAll('.toggle-password').forEach((btn) => {
    btn.addEventListener('click', () => {
        const input = btn.closest('.input-wrap').querySelector('input');
        definirVisibilidadeSenha(btn, input.type === 'password');
    });
});

/* ---------- Checklist de requisitos da senha ---------- */
const REGRAS_SENHA = {
    length: (s) => s.length >= 8,
    upper: (s) => /[A-Z]/.test(s),
    lower: (s) => /[a-z]/.test(s),
    alnum: (s) => /[a-zA-Z]/.test(s) && /\d/.test(s),
    special: (s) => /[^a-zA-Z0-9]/.test(s)
};

function atualizarChecklistSenha(senha, checklistEl) {
    let todasOk = true;
    checklistEl.querySelectorAll('li[data-rule]').forEach((li) => {
        const regra = REGRAS_SENHA[li.dataset.rule];
        const ok = regra ? regra(senha) : false;
        li.classList.toggle('met', ok);
        if (!ok) todasOk = false;
    });
    return todasOk;
}

/* ---------- Validação matemática e máscara de CPF ---------- */
function formatarCpf(valor) {
    const digitos = valor.replace(/\D/g, '').slice(0, 11);
    return digitos
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

function cpfValido(cpf) {
    const digitos = (cpf || '').replace(/\D/g, '');
    if (digitos.length !== 11 || /^(\d)\1{10}$/.test(digitos)) return false;

    const calcularDigito = (tamanho, pesoInicial) => {
        let soma = 0;
        for (let i = 0; i < tamanho; i++) {
            soma += Number(digitos[i]) * (pesoInicial - i);
        }
        const resto = (soma * 10) % 11;
        return resto === 10 ? 0 : resto;
    };

    return (
        calcularDigito(9, 10) === Number(digitos[9]) &&
        calcularDigito(10, 11) === Number(digitos[10])
    );
}

/* ---------- Estado de sessão ---------- */
let usuario = null;
try {
    usuario = JSON.parse(sessionStorage.getItem('usuario'));
} catch (e) {
    usuario = null;
}
let estudanteEmEdicao = null;

function definirUsuario(novo) {
    usuario = novo;
    if (novo) sessionStorage.setItem('usuario', JSON.stringify(novo));
    else sessionStorage.removeItem('usuario');
    mostrarTela();
}

function mostrarTela() {
    $('#view-auth').hidden = !!usuario;
    $('#view-app').hidden = !usuario;
    if (usuario) {
        $('#usuario-nome').textContent = usuario.nome;
        carregarEstudantes($('#busca-nome').value);
    }
}

/* ---------- Autenticação (Login e Registro) ---------- */
const formLogin = $('#form-login');
const alertLogin = $('#alert-login');
const formRegistro = $('#form-registro');
const alertRegistro = $('#alert-registro');
const checklistRegistro = $('#senha-checklist');

configurarLimpezaAoDigitar(formLogin, alertLogin);
configurarLimpezaAoDigitar(formRegistro, alertRegistro);

formRegistro.senha.addEventListener('input', () => {
    atualizarChecklistSenha(formRegistro.senha.value, checklistRegistro);
});

document.querySelectorAll('.tab').forEach((aba) => {
    aba.addEventListener('click', () => {
        const ehLogin = aba.dataset.tab === 'login';
        document.querySelectorAll('.tab').forEach((a) => {
            const ativa = a === aba;
            a.classList.toggle('active', ativa);
            a.setAttribute('aria-selected', String(ativa));
        });
        formLogin.hidden = !ehLogin;
        formRegistro.hidden = ehLogin;
        limparErrosFormulario(formLogin, alertLogin);
        limparErrosFormulario(formRegistro, alertRegistro);
        ocultarSenhasDoFormulario(formLogin);
        ocultarSenhasDoFormulario(formRegistro);
    });
});

formLogin.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validarCamposObrigatorios(formLogin, alertLogin)) return;

    const f = new FormData(formLogin);
    try {
        definirUsuario(await Api.login(f.get('login').trim(), f.get('senha')));
        formLogin.reset();
        limparErrosFormulario(formLogin, alertLogin);
        ocultarSenhasDoFormulario(formLogin);
    } catch (erro) {
        limparErrosFormulario(formLogin, alertLogin);
        mostrarAlertaFormulario(alertLogin, erro.message);
        const msg = (erro.message || '').toLowerCase();
        if (msg.includes('login') || msg.includes('usuário')) {
            formLogin.login.closest('.field').classList.add('invalid');
            formLogin.login.focus();
        } else if (msg.includes('senha')) {
            formLogin.senha.closest('.field').classList.add('invalid');
            formLogin.senha.focus();
        }
    }
});

formRegistro.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validarCamposObrigatorios(formRegistro, alertRegistro)) return;

    const senha = formRegistro.senha.value;
    if (!atualizarChecklistSenha(senha, checklistRegistro)) {
        formRegistro.senha.closest('.field').classList.add('invalid');
        mostrarAlertaFormulario(alertRegistro, 'A senha precisa atender a todos os requisitos marcados abaixo.');
        formRegistro.senha.focus();
        return;
    }

    const f = new FormData(formRegistro);
    const novo = {
        nome: f.get('nome').trim(),
        login: f.get('login').trim(),
        senha
    };
    try {
        await Api.cadastrarUsuario(novo);
        definirUsuario(await Api.login(novo.login, novo.senha));
        formRegistro.reset();
        atualizarChecklistSenha('', checklistRegistro);
        limparErrosFormulario(formRegistro, alertRegistro);
        ocultarSenhasDoFormulario(formRegistro);
        toast('Conta criada com sucesso!', true);
    } catch (erro) {
        mostrarAlertaFormulario(alertRegistro, erro.message);
    }
});

$('#btn-sair').addEventListener('click', () => definirUsuario(null));

/* ---------- Estudantes ---------- */
let estudantesAtuais = [];
let filtroOrdem = 'id';
let ordemCrescente = true;

function parseDataBr(str) {
    if (!str) return 0;
    const [d, m, y] = str.split('/').map(Number);
    return new Date(y, m - 1, d).getTime();
}

function parseDataHoraBr(str) {
    if (!str) return 0;
    const [dataParte, horaParte = '00:00:00'] = str.split(' ');
    const [d, m, y] = dataParte.split('/').map(Number);
    const [hh, mm, ss] = horaParte.split(':').map(Number);
    return new Date(y, m - 1, d, hh, mm, ss).getTime();
}

function ordenarEstudantes(lista) {
    const fator = ordemCrescente ? 1 : -1;
    return [...lista].sort((a, b) => {
        if (filtroOrdem === 'dataNascimento') {
            return (parseDataBr(a.dataNascimento) - parseDataBr(b.dataNascimento)) * fator;
        }
        if (filtroOrdem === 'ultimaAlteracao') {
            return (parseDataHoraBr(a.ultimaAlteracao) - parseDataHoraBr(b.ultimaAlteracao)) * fator;
        }
        return ((a.id ?? 0) - (b.id ?? 0)) * fator;
    });
}

async function carregarEstudantes(termoBusca = '') {
    try {
        const termo = termoBusca.trim();
        const lista = termo ? await Api.buscarEstudantes(termo) : await Api.listarEstudantes();
        estudantesAtuais = lista;
        renderizarEstudantes(estudantesAtuais);
    } catch (erro) {
        if (erro.status === 404) {
            estudantesAtuais = [];
            renderizarEstudantes([]);
        } else {
            toast(erro.message);
        }
    }
}

function celula(texto, classeSpan = '') {
    const td = document.createElement('td');
    if (classeSpan) {
        const span = document.createElement('span');
        span.className = classeSpan;
        span.textContent = texto ?? '';
        td.append(span);
    } else {
        td.textContent = texto ?? '';
    }
    return td;
}

function botao(texto, classe, aoClicar) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `btn sm ${classe}`;
    b.textContent = texto;
    b.addEventListener('click', aoClicar);
    return b;
}

function renderizarEstudantes(lista) {
    const corpo = $('#tabela-estudantes');
    corpo.replaceChildren();
    const ordenada = ordenarEstudantes(lista);
    $('#vazio').hidden = ordenada.length > 0;
    $('#total-estudantes').textContent = ordenada.length;

    ordenada.forEach((est) => {
        const tr = document.createElement('tr');
        tr.append(
            celula(`#${est.id}`, 'cell-id'),
            celula(est.nome, 'cell-nome'),
            celula(est.cpf, 'cell-cpf'),
            celula(`${est.idade} anos`, 'cell-idade'),
            celula(est.dataNascimento),
            celula(est.usuario?.nome),
            celula(est.ultimaAlteracao ?? '—')
        );

        const tdAcoes = document.createElement('td');
        const acoes = document.createElement('div');
        acoes.className = 'acoes';
        acoes.append(
            botao('Editar', 'secondary', () => abrirFormEstudante(est)),
            botao('Excluir', 'danger', () => excluirEstudante(est))
        );
        tdAcoes.append(acoes);
        tr.append(tdAcoes);
        corpo.append(tr);
    });
}

$('#form-busca').addEventListener('submit', (e) => {
    e.preventDefault();
    carregarEstudantes($('#busca-nome').value);
});

$('#btn-limpar').addEventListener('click', () => {
    $('#busca-nome').value = '';
    carregarEstudantes();
});

$('#filtro-ordem').addEventListener('change', (e) => {
    filtroOrdem = e.target.value;
    renderizarEstudantes(estudantesAtuais);
});

$('#btn-direcao').addEventListener('click', (e) => {
    ordemCrescente = !ordemCrescente;
    e.currentTarget.textContent = ordemCrescente ? '↑' : '↓';
    e.currentTarget.title = ordemCrescente
        ? 'Ordem crescente (clique para inverter)'
        : 'Ordem decrescente (clique para inverter)';
    renderizarEstudantes(estudantesAtuais);
});

const formEstudante = $('#form-estudante');
const alertEstudante = $('#alert-estudante');
const cpfFeedback = $('#cpf-feedback');

configurarLimpezaAoDigitar(formEstudante, alertEstudante);

function atualizarFeedbackCpf() {
    const valor = formEstudante.cpf.value;
    const digitos = valor.replace(/\D/g, '');
    const field = formEstudante.cpf.closest('.field');

    if (digitos.length === 0) {
        cpfFeedback.textContent = '';
        cpfFeedback.className = 'field-hint';
        return;
    }

    if (digitos.length < 11) {
        cpfFeedback.textContent = `Digite os 11 dígitos do CPF (${digitos.length}/11)`;
        cpfFeedback.className = 'field-hint';
        field.classList.remove('invalid');
        return;
    }

    if (cpfValido(valor)) {
        cpfFeedback.textContent = '✓ CPF matematicamente válido';
        cpfFeedback.className = 'field-hint ok';
        field.classList.remove('invalid');
    } else {
        cpfFeedback.textContent = 'CPF inválido — verifique os dígitos informados.';
        cpfFeedback.className = 'field-hint err';
        field.classList.add('invalid');
    }
}

formEstudante.cpf.addEventListener('input', () => {
    formEstudante.cpf.value = formatarCpf(formEstudante.cpf.value);
    atualizarFeedbackCpf();
});

function abrirFormEstudante(est = null) {
    estudanteEmEdicao = est;
    $('#dlg-estudante-titulo').textContent = est ? `Editar estudante #${est.id}` : 'Novo estudante';
    formEstudante.nome.value = est?.nome ?? '';
    formEstudante.cpf.value = est?.cpf ? formatarCpf(est.cpf) : '';
    formEstudante.dataNascimento.value = est ? brParaIso(est.dataNascimento) : '';
    formEstudante.dataNascimento.max = new Date().toISOString().split('T')[0];
    limparErrosFormulario(formEstudante, alertEstudante);
    atualizarFeedbackCpf();
    $('#dlg-estudante').showModal();
}

$('#btn-novo').addEventListener('click', () => abrirFormEstudante());

formEstudante.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validarCamposObrigatorios(formEstudante, alertEstudante)) return;

    if (!cpfValido(formEstudante.cpf.value)) {
        formEstudante.cpf.closest('.field').classList.add('invalid');
        cpfFeedback.textContent = 'CPF inválido — verifique os dígitos informados.';
        cpfFeedback.className = 'field-hint err';
        mostrarAlertaFormulario(alertEstudante, 'Informe um CPF matematicamente válido.');
        formEstudante.cpf.focus();
        return;
    }

    const cpfDigitadoDigitos = formEstudante.cpf.value.replace(/\D/g, '');
    const cpfJaCadastrado = estudantesAtuais.some((est) => {
        const mesmoCpf = (est.cpf || '').replace(/\D/g, '') === cpfDigitadoDigitos;
        const outroEstudante = !estudanteEmEdicao || est.id !== estudanteEmEdicao.id;
        return mesmoCpf && outroEstudante;
    });
    if (cpfJaCadastrado) {
        formEstudante.cpf.closest('.field').classList.add('invalid');
        cpfFeedback.textContent = 'Este CPF já está cadastrado para outro estudante.';
        cpfFeedback.className = 'field-hint err';
        mostrarAlertaFormulario(alertEstudante, 'Já existe um estudante cadastrado com este CPF!');
        formEstudante.cpf.focus();
        return;
    }

    const f = new FormData(formEstudante);
    const dados = {
        nome: f.get('nome').trim(),
        cpf: formatarCpf(f.get('cpf')),
        dataNascimento: isoParaBr(f.get('dataNascimento')),
        usuarioId: usuario.id
    };

    if (estudanteEmEdicao) {
        const cpfOriginal = (estudanteEmEdicao.cpf || '').replace(/\D/g, '');
        const cpfNovo = dados.cpf.replace(/\D/g, '');
        const semAlteracao =
            dados.nome === estudanteEmEdicao.nome &&
            cpfNovo === cpfOriginal &&
            dados.dataNascimento === estudanteEmEdicao.dataNascimento;
        if (semAlteracao) {
            mostrarAlertaFormulario(alertEstudante, 'Nenhuma alteração foi feita.');
            return;
        }
    }

    try {
        if (estudanteEmEdicao) await Api.editarEstudante(estudanteEmEdicao.id, dados);
        else await Api.cadastrarEstudante(dados);
        $('#dlg-estudante').close();
        toast(estudanteEmEdicao ? 'Estudante atualizado!' : 'Estudante cadastrado!', true);
        carregarEstudantes($('#busca-nome').value);
    } catch (erro) {
        mostrarAlertaFormulario(alertEstudante, erro.message);
        const msg = (erro.message || '').toLowerCase();
        if (msg.includes('nascimento') || msg.includes('anos') || msg.includes('idade')) {
            formEstudante.dataNascimento.closest('.field').classList.add('invalid');
            formEstudante.dataNascimento.focus();
        } else if (msg.includes('cpf')) {
            formEstudante.cpf.closest('.field').classList.add('invalid');
            formEstudante.cpf.focus();
        }
    }
});

async function excluirEstudante(est) {
    if (!confirm(`Excluir o estudante "${est.nome}"?`)) return;
    try {
        await Api.apagarEstudante(est.id);
        toast('Estudante excluído!', true);
        carregarEstudantes($('#busca-nome').value);
    } catch (erro) {
        toast(erro.message);
    }
}

/* ---------- Minha conta ---------- */
const formConta = $('#form-conta');
const alertConta = $('#alert-conta');
const checklistConta = $('#conta-senha-checklist');

configurarLimpezaAoDigitar(formConta, alertConta);

formConta.senha.addEventListener('input', () => {
    const valor = formConta.senha.value;
    checklistConta.hidden = valor.length === 0;
    atualizarChecklistSenha(valor, checklistConta);
});

$('#btn-conta').addEventListener('click', () => {
    $('#conta-perfil-nome').textContent = usuario.nome;
    $('#conta-perfil-login').textContent = `@${usuario.login}`;
    formConta.nome.value = usuario.nome;
    formConta.login.value = usuario.login;
    formConta.senha.value = '';
    checklistConta.hidden = true;
    atualizarChecklistSenha('', checklistConta);
    limparErrosFormulario(formConta, alertConta);
    ocultarSenhasDoFormulario(formConta);
    $('#dlg-conta').showModal();
});

formConta.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validarCamposObrigatorios(formConta, alertConta)) return;

    const novaSenha = formConta.senha.value;
    if (novaSenha && !atualizarChecklistSenha(novaSenha, checklistConta)) {
        formConta.senha.closest('.field').classList.add('invalid');
        checklistConta.hidden = false;
        mostrarAlertaFormulario(alertConta, 'A nova senha precisa atender a todos os requisitos marcados abaixo.');
        formConta.senha.focus();
        return;
    }

    const f = new FormData(formConta);
    const dados = {
        nome: f.get('nome').trim(),
        login: f.get('login').trim(),
        senha: novaSenha || null
    };

    if (dados.nome === usuario.nome && dados.login === usuario.login && !dados.senha) {
        mostrarAlertaFormulario(alertConta, 'Nenhuma alteração foi feita.');
        return;
    }

    try {
        const atualizado = await Api.editarUsuario(usuario.id, dados);
        $('#dlg-conta').close();
        definirUsuario(atualizado);
        toast('Conta atualizada!', true);
    } catch (erro) {
        mostrarAlertaFormulario(alertConta, erro.message);
    }
});

$('#btn-apagar-conta').addEventListener('click', async () => {
    if (!confirm('Apagar sua conta definitivamente?')) return;
    try {
        await Api.apagarUsuario(usuario.id);
        $('#dlg-conta').close();
        definirUsuario(null);
        toast('Conta apagada.', true);
    } catch (erro) {
        mostrarAlertaFormulario(alertConta, erro.message);
    }
});

document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => btn.closest('dialog').close());
});

mostrarTela();
