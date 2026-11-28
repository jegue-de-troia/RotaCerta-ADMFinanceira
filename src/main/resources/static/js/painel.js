console.log("painel.js v2 carregado");

// =====================================================
// painel.js: menu, cadastro (tipo), mensuração e apoio à decisão
// Usa API, usuarioId, ehPremium, esc() e chaveDados(), do Veiculos.js (carregado antes)
// =====================================================

// ---------- AUTO-DIAGNÓSTICO: confere se o painel.html tem os ids usados aqui ----------
const IDS_OBRIGATORIOS = [
    "corpoGastos", "selectVeiculo", "ufAvaliacao", "resultadoGastos",
    "resultadoAvaliacao", "apoioDecisao", "usuarioLogado", "valorVeiculo", "kmPorMes",
    "depreciacaoAnual", "custoAlternativa", "manutencaoJaInclui", "estConsumo", "estPreco",
    "estimarCombustivel", "avisoEstimativa", "formMensuracao", "avisoSemVeiculo", "tipo",
    "campoPotencia", "campoCilindradas", "potenciaCv", "cilindradas", "sairButton"
];
const idsFaltando = IDS_OBRIGATORIOS.filter(function (id) { return !document.getElementById(id); });
if (idsFaltando.length > 0) {
    console.error("Faltam estes ids no painel.html: " + idsFaltando.join(", "));
    alert("Faltam estes ids no painel.html: " + idsFaltando.join(", "));
}
if (!document.querySelector('#formMensuracao button[type="submit"]')) {
    console.error("O botão Calcular não está dentro do <form id=\"formMensuracao\">.");
    alert("O botão Calcular precisa estar DENTRO do <form id=\"formMensuracao\"> no painel.html.");
}

// ---------- tabela de gastos: linhas geradas aqui ----------
const GASTOS = [
    ["combustivel", "Combustível"],
    ["manutencao", "Revisões e manutenção de rotina"],
    ["seguro", "Seguro"],
    ["estacionamento", "Estacionamento e pedágio"],
    ["outros", "Lavagem e outros"]
];

const corpoGastos = document.getElementById("corpoGastos");

GASTOS.forEach(function (g) {
    const tr = document.createElement("tr");
    tr.dataset.gasto = g[0];
    tr.innerHTML = `
        <td>${g[1]}</td>
        <td><input type="number" min="0" step="0.01" value="0"></td>
        <td>
            <select>
                <option value="52">Semanal</option>
                <option value="12" selected>Mensal</option>
                <option value="1">Anual</option>
            </select>
        </td>`;
    corpoGastos.appendChild(tr);
});

// ---------- elementos da página ----------
const selectVeiculo = document.getElementById("selectVeiculo");
const ufAvaliacao = document.getElementById("ufAvaliacao");
const resultadoGastos = document.getElementById("resultadoGastos");
const resultadoAvaliacao = document.getElementById("resultadoAvaliacao");
const apoioDecisao = document.getElementById("apoioDecisao");
const linhasGastos = document.querySelectorAll("#corpoGastos tr");
const UFS = ["PE", "CE"];

// se o painel.html não tem a div do convite Premium, cria uma
let avisoPremium = document.getElementById("avisoPremium");
if (!avisoPremium) {
    avisoPremium = document.createElement("div");
    avisoPremium.id = "avisoPremium";
    (document.getElementById("abaMensuracao") || document.body).appendChild(avisoPremium);
}

let veiculos = [];

document.getElementById("usuarioLogado").textContent =
    localStorage.getItem("usuarioEmail") || "";

// ---------- PLANO (gratuito x Premium) ----------
const rotuloPlano = document.getElementById("planoLogado");
if (rotuloPlano) rotuloPlano.textContent = ehPremium ? "Plano Premium" : "Plano Gratuito";

const camposPremium = document.getElementById("camposPremium");
if (camposPremium) camposPremium.classList.toggle("escondida", !ehPremium);

function htmlConvitePremium() {
    return `
        <div class="convite-premium">
            <h3>Quer saber se vale a pena manter este veículo?</h3>
            <p>No plano Premium você tem:</p>
            <ul>
                <li>IPVA e licenciamento calculados por estado (PE e CE)</li>
                <li>Problemas crônicos do modelo e o custo esperado por ano</li>
                <li>Comparação com a faixa típica de mercado e entre estados</li>
                <li>Comparação com uma alternativa e recomendações</li>
            </ul>
        </div>`;
}

// ---------- MENU: trocar de aba ----------
document.querySelectorAll(".menu-item[data-aba]").forEach(function (botao) {
    botao.addEventListener("click", function () {
        const abaAlvo = document.getElementById(botao.dataset.aba);
        if (!abaAlvo) {
            console.log("Aba não encontrada: " + botao.dataset.aba);
            return;
        }
        document.querySelectorAll(".aba").forEach(function (aba) {
            aba.classList.add("escondida");
        });
        abaAlvo.classList.remove("escondida");

        document.querySelectorAll(".menu-item").forEach(function (b) {
            b.classList.remove("ativo");
        });
        botao.classList.add("ativo");
    });
});

// ---------- MENU: sair ----------
document.getElementById("sairButton").addEventListener("click", function () {
    localStorage.removeItem("usuarioId");
    localStorage.removeItem("usuarioEmail");
    localStorage.removeItem("usuarioPlano");
    window.location.href = "Login.html";
});

// ---------- CADASTRO: campos conforme o tipo (carro pede cv, moto pede cc) ----------
function ajustarCamposTipo() {
    const moto = document.getElementById("tipo").value === "MOTO";
    document.getElementById("campoPotencia").classList.toggle("escondida", moto);
    document.getElementById("campoCilindradas").classList.toggle("escondida", !moto);
    document.getElementById("potenciaCv").required = !moto;
    document.getElementById("cilindradas").required = moto;
}
document.getElementById("tipo").addEventListener("change", ajustarCamposTipo);
ajustarCamposTipo();

// ---------- utilitários ----------
function moeda(n) {
    return Number(n || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// ---------- carregar os veículos no seletor ----------
async function carregarSelect() {
    const resposta = await fetch(`${API}?usuarioId=${usuarioId}`);
    if (!resposta.ok) return;

    const atual = selectVeiculo.value;
    veiculos = await resposta.json();

    selectVeiculo.innerHTML = "";
    veiculos.forEach(function (v) {
        const op = document.createElement("option");
        op.value = v.id;
        op.textContent = `${v.marca} ${v.modelo} ${v.anoFabricacao}`;
        selectVeiculo.appendChild(op);
    });

    if (atual && veiculos.some(function (v) { return String(v.id) === atual; })) {
        selectVeiculo.value = atual;
    }

    const semVeiculos = veiculos.length === 0;
    document.getElementById("avisoSemVeiculo").classList.toggle("escondida", !semVeiculos);
    document.getElementById("formMensuracao").classList.toggle("escondida", semVeiculos);

    aoTrocarVeiculo();
}

function aoTrocarVeiculo() {
    const v = veiculos.find(function (x) { return String(x.id) === selectVeiculo.value; });

    if (v) {
        const existe = Array.from(ufAvaliacao.options).some(function (o) { return o.value === v.estadoUF; });
        if (existe) ufAvaliacao.value = v.estadoUF;
    }

    const rotulo = document.querySelector('#corpoGastos tr[data-gasto="combustivel"] td');
    rotulo.textContent = (v && v.combustivel === "ELETRICO") ? "Recarga (energia)" : "Combustível";

    carregarDados();
}
selectVeiculo.addEventListener("change", aoTrocarVeiculo);

// ---------- guardar/recuperar o que foi digitado (por veículo, só neste navegador) ----------
const PADROES = { valorVeiculo: "", kmPorMes: "0", depreciacaoAnual: "0", custoAlternativa: "0" };

function salvarDados() {
    const dados = {
        gastos: [],
        campos: {},
        jaInclui: document.getElementById("manutencaoJaInclui").checked
    };
    linhasGastos.forEach(function (linha) {
        dados.gastos.push({
            valor: linha.querySelector("input").value,
            periodo: linha.querySelector("select").value
        });
    });
    Object.keys(PADROES).forEach(function (id) {
        dados.campos[id] = document.getElementById(id).value;
    });
    localStorage.setItem(chaveDados(selectVeiculo.value), JSON.stringify(dados));
}

function carregarDados() {
    let dados = null;
    try {
        const texto = localStorage.getItem(chaveDados(selectVeiculo.value));
        dados = texto ? JSON.parse(texto) : null;
    } catch (e) {
        dados = null;
    }

    linhasGastos.forEach(function (linha, i) {
        const g = dados && dados.gastos && dados.gastos[i];
        linha.querySelector("input").value = g ? g.valor : 0;
        linha.querySelector("select").value = g ? g.periodo : "12";
    });
    Object.keys(PADROES).forEach(function (id) {
        const salvo = dados && dados.campos ? dados.campos[id] : undefined;
        document.getElementById(id).value = salvo !== undefined ? salvo : PADROES[id];
    });
    document.getElementById("manutencaoJaInclui").checked = !!(dados && dados.jaInclui);
}

// ---------- estimar combustível: km ÷ consumo × preço ----------
document.getElementById("estimarCombustivel").addEventListener("click", function () {
    const aviso = document.getElementById("avisoEstimativa");
    const km = Number(document.getElementById("kmPorMes").value);
    const consumo = Number(document.getElementById("estConsumo").value);
    const preco = Number(document.getElementById("estPreco").value);

    if (km <= 0 || consumo <= 0 || preco <= 0) {
        aviso.textContent = "Preencha os km rodados por mês, o consumo e o preço do litro.";
        return;
    }

    const mensal = km / consumo * preco;
    const linha = document.querySelector('#corpoGastos tr[data-gasto="combustivel"]');
    linha.querySelector("input").value = mensal.toFixed(2);
    linha.querySelector("select").value = "12";
    aviso.textContent = `Estimativa: ${moeda(mensal)} por mês. Ajuste se quiser.`;
});

// ---------- CALCULAR ----------
async function buscarAvaliacao(uf, anual) {
    const parametros = new URLSearchParams({
        usuarioId: usuarioId,
        uf: uf,
        valorVeiculo: document.getElementById("valorVeiculo").value,
        gastosAnuais: anual,
        depreciacaoAnual: document.getElementById("depreciacaoAnual").value || 0,
        kmPorMes: document.getElementById("kmPorMes").value || 0,
        incluirProblemas: !document.getElementById("manutencaoJaInclui").checked
    });
    const resposta = await fetch(`${API}/${selectVeiculo.value}/avaliacao?${parametros}`);
    if (resposta.status === 403) return { bloqueado: true };   // sem permissão (não é Premium)
    if (!resposta.ok) return null;
    return resposta.json();
}

const formMensuracao = document.getElementById("formMensuracao");
formMensuracao.noValidate = true;   // a validação é feita no código, para nada travar em silêncio

async function calcularMensuracao() {
    if (!selectVeiculo.value) {
        resultadoGastos.innerHTML = "<p style='color:red'>Cadastre um veículo primeiro.</p>";
        return;
    }

    // 1) converte cada gasto para valor ANUAL (valor x 52, 12 ou 1) e soma
    let anual = 0;
    linhasGastos.forEach(function (linha) {
        const valor = Math.max(0, Number(linha.querySelector("input").value) || 0);
        const vezesPorAno = Number(linha.querySelector("select").value);
        anual += valor * vezesPorAno;
    });
    salvarDados();

    // totais: valem para qualquer plano
    resultadoGastos.innerHTML = `
        <h3>Seus gastos</h3>
        <table>
            <tr><th>Período</th><th>Total</th></tr>
            <tr><td>Semanal</td><td>${moeda(anual / 52)}</td></tr>
            <tr><td>Mensal</td><td>${moeda(anual / 12)}</td></tr>
            <tr><td>Anual</td><td>${moeda(anual)}</td></tr>
        </table>`;

    const kmInformado = Number(document.getElementById("kmPorMes").value) || 0;
    if (kmInformado > 0) {
        resultadoGastos.innerHTML +=
            `<p>Custo por km: <strong>${moeda(anual / 12 / kmInformado)}</strong></p>`;
    }

    // plano gratuito: termina aqui
    if (!ehPremium) {
        resultadoAvaliacao.innerHTML = "";
        apoioDecisao.innerHTML = "";
        avisoPremium.innerHTML = htmlConvitePremium();
        return;
    }

    // Premium: o valor do veículo é obrigatório
    const valorVeiculo = Number(document.getElementById("valorVeiculo").value);
    if (!(valorVeiculo > 0)) {
        resultadoAvaliacao.innerHTML =
            "<p style='color:red'>Para a avaliação, informe o valor do veículo (tabela FIPE).</p>";
        apoioDecisao.innerHTML = "";
        avisoPremium.innerHTML = "";
        return;
    }

    // Premium: avalia PE e CE ao mesmo tempo
    const respostas = await Promise.all(UFS.map(function (uf) {
        return buscarAvaliacao(uf, anual);
    }));
    const porUf = {};
    UFS.forEach(function (uf, i) { porUf[uf] = respostas[i]; });

    if (respostas.some(function (r) { return r && r.bloqueado; })) {
        resultadoAvaliacao.innerHTML = "";
        apoioDecisao.innerHTML = "";
        avisoPremium.innerHTML = htmlConvitePremium();
        return;
    }

    const a = porUf[ufAvaliacao.value];
    if (!a) {
        resultadoAvaliacao.innerHTML =
            "<p style='color:red'>Não foi possível avaliar. Confira o valor do veículo e o estado.</p>";
        apoioDecisao.innerHTML = "";
        return;
    }

    avisoPremium.innerHTML = "";
    resultadoAvaliacao.innerHTML = montarResultado(a);
    apoioDecisao.innerHTML = montarApoio(a, porUf);
}

formMensuracao.addEventListener("submit", async function (evt) {
    evt.preventDefault();
    try {
        await calcularMensuracao();
    } catch (erro) {
        console.error(erro);
        resultadoGastos.innerHTML =
            `<p style="color:red">Não foi possível calcular: ${esc(erro.message)}</p>`;
    }
});

function rotuloPosicao(a) {
    if (a.posicaoFaixa === "ABAIXO") return "ABAIXO DA FAIXA TÍPICA";
    if (a.posicaoFaixa === "DENTRO") return "DENTRO DA FAIXA TÍPICA";
    return "ACIMA DA FAIXA TÍPICA";
}

function montarResultado(a) {
    let html = `
        <h3>Custo por ano (${ufAvaliacao.value})</h3>
        <table>
            <tr><td>Seus gastos informados</td><td>${moeda(a.gastosInformados)}</td></tr>
            <tr><td>IPVA</td><td>${moeda(a.ipva)}</td></tr>
            <tr><td>Licenciamento</td><td>${moeda(a.licenciamento)}</td></tr>
            <tr><td>Problemas crônicos (estimativa)</td><td>${moeda(a.problemasCronicos)}</td></tr>
            <tr><td>Perda de valor informada</td><td>${moeda(a.depreciacao)}</td></tr>
            <tr><th>Total por ano</th><th>${moeda(a.custoAnualTotal)}</th></tr>
            <tr><td>Total por mês</td><td>${moeda(a.custoMensal)}</td></tr>`;

    if (a.custoPorKm !== null && a.custoPorKm !== undefined) {
        html += `<tr><td>Custo por km</td><td>${moeda(a.custoPorKm)}</td></tr>`;
    }

    html += `
            <tr><td>Comparação com a referência</td><td><strong>${rotuloPosicao(a)}</strong></td></tr>
        </table>
        <p><small>Referência (${a.tipo === "MOTO" ? "moto" : "carro popular"}, sem depreciação):
            ${moeda(a.faixaMin)} a ${moeda(a.faixaMax)} por mês.</small></p>`;

    if (a.problemas.length > 0) {
        html += "<p>Problemas considerados:</p><ul>" +
            a.problemas.map(function (p) { return `<li>${esc(p)}</li>`; }).join("") + "</ul>";
    }
    a.observacoes.forEach(function (o) { html += `<p><small>${esc(o)}</small></p>`; });

    return html;
}

function montarApoio(a, porUf) {
    const total = a.custoAnualTotal;
    const pct = function (parte) { return total > 0 ? parte / total * 100 : 0; };

    // ---- de onde vem o custo ----
    const partes = [
        ["Seus gastos informados", a.gastosInformados],
        ["IPVA + licenciamento", a.documentacao],
        ["Problemas crônicos (estimativa)", a.problemasCronicos],
        ["Perda de valor informada", a.depreciacao]
    ];
    let html = "<h3>Apoio à decisão</h3><h4>De onde vem o custo</h4>";
    partes.forEach(function (p) {
        const percentual = pct(p[1]);
        html += `<p>${p[0]}: ${moeda(p[1])} (${percentual.toFixed(0)}%)</p>
                 <div class="barra"><div style="width:${percentual}%"></div></div>`;
    });

    // ---- em números ----
    html += "<h4>Em números</h4><ul>";
    html += `<li>Por mês: ${moeda(a.custoMensal)}</li>`;
    html += `<li>Por semana: ${moeda(total / 52)}</li>`;
    if (a.custoPorKm !== null && a.custoPorKm !== undefined) {
        html += `<li>Por km: ${moeda(a.custoPorKm)}</li>`;
    }
    html += `<li>Em 3 anos (sem inflação): ${moeda(total * 3)}</li></ul>`;

    // ---- comparação entre estados ----
    html += "<h4>Comparando os estados</h4><table><tr><th>UF</th><th>IPVA + licenc.</th><th>Problemas</th><th>Total/mês</th><th>Referência</th></tr>";
    UFS.forEach(function (uf) {
        const r = porUf[uf];
        if (!r) return;
        html += `<tr>
            <td>${uf}${uf === ufAvaliacao.value ? " (escolhido)" : ""}</td>
            <td>${moeda(r.documentacao)}</td>
            <td>${moeda(r.problemasCronicos)}</td>
            <td>${moeda(r.custoMensal)}</td>
            <td>${rotuloPosicao(r)}</td></tr>`;
    });
    html += "</table>";

    // ---- alternativa informada pelo usuário ----
    const alternativa = Number(document.getElementById("custoAlternativa").value) || 0;
    const dicas = [];

    if (alternativa > 0) {
        const diferenca = a.custoMensal - alternativa;
        if (diferenca < 0) {
            dicas.push(`Manter este veículo custa ${moeda(-diferenca)} por mês A MENOS que a alternativa informada (${moeda(alternativa)}).`);
        } else if (diferenca > 0) {
            dicas.push(`Manter este veículo custa ${moeda(diferenca)} por mês A MAIS que a alternativa informada (${moeda(alternativa)}).`);
        } else {
            dicas.push("Manter este veículo custa o mesmo que a alternativa informada.");
        }
    }

    // ---- recomendações ----
    if (a.posicaoFaixa === "ABAIXO") {
        dicas.push("Seu custo mensal está abaixo da faixa típica: bom sinal. Confira se todos os gastos (como seguro) foram informados.");
    } else if (a.posicaoFaixa === "DENTRO") {
        dicas.push("Seu custo mensal está dentro da faixa típica para este tipo de veículo.");
    } else {
        dicas.push("Seu custo mensal está acima da faixa típica: veja na lista acima qual parte mais pesa e se dá para reduzi-la.");
    }

    if (a.problemasCronicos > 0 && pct(a.problemasCronicos) >= 10) {
        dicas.push("Os problemas crônicos pesam parte relevante do custo: uma revisão preventiva nos itens listados pode evitar reparos maiores.");
    }
    if (a.problemas.some(function (p) { return p.toLowerCase().includes("recall"); })) {
        dicas.push("Há recall para este modelo/ano: confira pelo chassi; o reparo é gratuito.");
    }
    if (a.problemas.some(function (p) { return p.includes("custo estimado"); })) {
        dicas.push("Parte dos custos de problemas crônicos é estimativa: peça orçamentos para ficar mais preciso.");
    }
    if (a.depreciacao === 0) {
        dicas.push("A perda de valor (depreciação) não entrou na conta e pode ser um dos maiores custos de ter um veículo. Preencha o campo opcional para incluí-la.");
    }

    const validos = UFS.filter(function (uf) { return porUf[uf]; });
    if (validos.length === 2) {
        validos.sort(function (x, y) { return porUf[x].custoAnualTotal - porUf[y].custoAnualTotal; });
        const barato = validos[0];
        const diferenca = porUf[validos[1]].custoAnualTotal - porUf[barato].custoAnualTotal;
        if (diferenca > 0 && barato !== ufAvaliacao.value) {
            dicas.push(`Em ${barato} o custo anual seria ${moeda(diferenca)} menor, mas isso só vale se o veículo puder ser emplacado lá.`);
        }
    }

    html += "<h4>Recomendações</h4><ul>" +
        dicas.map(function (d) { return `<li>${esc(d)}</li>`; }).join("") + "</ul>";

    // ---- de onde vêm os números ----
    html += "<h4>De onde vêm os números</h4><ul>" +
        a.fontes.map(function (f) { return `<li><small>${esc(f)}</small></li>`; }).join("") + "</ul>";

    return html;
}

// ---------- ao abrir a página ----------
carregarSelect();