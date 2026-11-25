const API = "/api/VeiculoModel";

const usuarioId = localStorage.getItem("usuarioId");
if (!usuarioId) {
    window.location.href = "Login.html";
}

const usuarioPlano = localStorage.getItem("usuarioPlano") || "FREE";
const ehPremium = usuarioPlano === "PREMIUM";

// Impede que texto digitado vire código HTML (falha de segurança "XSS").
function esc(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
}

// chave onde o painel guarda os gastos digitados de cada veículo
function chaveDados(idVeiculo) {
    return `rotacerta_${usuarioId}_${idVeiculo}`;
}

const formulario = document.getElementById("formVeiculo");
const lista = document.getElementById("listaVeiculos");

if (formulario) {
    formulario.addEventListener("submit", async function (evt) {
        evt.preventDefault();

        const tipo = document.getElementById("tipo").value;

        const veiculo = {
            marca: document.getElementById("marca").value,
            modelo: document.getElementById("modelo").value,
            anoFabricacao: Number(document.getElementById("anoFabricacao").value),
            anoModelo: Number(document.getElementById("anoModelo").value),
            versao: document.getElementById("versao").value,
            motorizacao: document.getElementById("motorizacao").value,
            combustivel: document.getElementById("combustivel").value,
            quilometragem: Number(document.getElementById("quilometragem").value),
            estadoUF: document.getElementById("estadoUF").value,
            tipo: tipo,
            potenciaCv: tipo === "CARRO" ? Number(document.getElementById("potenciaCv").value) : null,
            cilindradas: tipo === "MOTO" ? Number(document.getElementById("cilindradas").value) : null,
            usuarioId: Number(usuarioId)
        };

        const resposta = await fetch(API, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(veiculo)
        });

        const mensagem = document.getElementById("mensagem");
        if (resposta.ok) {
            mensagem.textContent = "Veículo cadastrado com sucesso!";
            mensagem.style.color = "green";
            formulario.reset();
            if (typeof ajustarCamposTipo === "function") ajustarCamposTipo();
            listarVeiculos();
        } else {
            // mostra o motivo que o back-end informou (ex.: "Ano de fabricação inválido")
            let motivo = "Erro ao cadastrar veículo";
            try {
                const erro = await resposta.json();
                if (erro && erro.message) motivo = erro.message;
            } catch (e) { /* sem corpo JSON */ }
            mensagem.textContent = motivo;
            mensagem.style.color = "red";
        }
    });
}

async function listarVeiculos() {
    if (!lista) return;

    const resposta = await fetch(`${API}?usuarioId=${usuarioId}`);
    if (!resposta.ok) {
        console.log("Erro ao carregar lista");
        return;
    }

    const veiculos = await resposta.json();
    lista.innerHTML = "";

    veiculos.forEach(function (v) {
        const detalheTecnico = v.tipo === "MOTO"
            ? `Moto de ${esc(v.cilindradas)} cc`
            : (v.potenciaCv ? `Carro de ${esc(v.potenciaCv)} cv` : "Tipo/potência não informados");

        const botaoProblemas = ehPremium
            ? `<button onclick="verProblemas(${Number(v.id)})">Problemas crônicos</button>`
            : "";

        const item = document.createElement("div");
        item.innerHTML = `
            <h3>${esc(v.marca)} ${esc(v.modelo)}</h3>
            <p>Ano: ${esc(v.anoFabricacao)}/${esc(v.anoModelo)}</p>
            <p>Versão: ${esc(v.versao)}</p>
            <p>Motorização: ${esc(v.motorizacao)}</p>
            <p>${detalheTecnico}</p>
            <p>Combustível: ${esc(v.combustivel)}</p>
            <p>Quilometragem: ${esc(v.quilometragem)} km</p>
            <p>Estado: ${esc(v.estadoUF)}</p>
            <button onclick="deletarVeiculo(${Number(v.id)})">Excluir</button>
            <button onclick="verProblemas(${Number(v.id)})">Problemas crônicos</button>
            <div id="problemas-${Number(v.id)}"></div>
            <hr>
        `;
        lista.appendChild(item);
    });

    // avisa o painel para atualizar o seletor da aba "Mensurar gastos"
    if (typeof carregarSelect === "function") {
        carregarSelect();
    }
}

async function deletarVeiculo(id) {
    if (!confirm("Excluir este veículo?")) return;

    const resposta = await fetch(`${API}/${id}`, { method: "DELETE" });
    if (resposta.ok) {
        localStorage.removeItem(chaveDados(id));   // apaga também os gastos digitados dele
        listarVeiculos();
    } else {
        console.log("Erro ao excluir o veículo");
    }
}

const botaoAtualizar = document.getElementById("atualizarButton");
if (botaoAtualizar) {
    botaoAtualizar.addEventListener("click", listarVeiculos);
}

async function verProblemas(id) {
    if (!ehPremium) return;
    const caixa = document.getElementById(`problemas-${id}`);

    const respostaVeiculo = await fetch(`${API}/${id}`);
    const v = await respostaVeiculo.json();

    const resposta = await fetch(
        `/api/problemas?marca=${encodeURIComponent(v.marca)}&modelo=${encodeURIComponent(v.modelo)}`);

    if (!resposta.ok) {
        caixa.textContent = "Erro ao buscar problemas.";
        return;
    }

    const problemas = await resposta.json();
    const doAno = problemas.filter(function (p) {
        return v.anoFabricacao >= p.anoInicio && v.anoFabricacao <= p.anoFim;
    });

    if (doAno.length === 0) {
        caixa.textContent = "Nenhum problema crônico cadastrado para este modelo/ano (sem dados).";
        return;
    }

    caixa.innerHTML = "<ul>" + doAno.map(function (p) {
        const porAno = Math.round(p.custoReparo * p.probabilidade);
        const origem = p.custoPublicado ? "preço de peça publicado" : "custo estimado";
        return `<li>${esc(p.descricao)} <small>(~R$ ${porAno}/ano, ${origem})</small></li>`;
    }).join("") + "</ul>";
}

listarVeiculos();