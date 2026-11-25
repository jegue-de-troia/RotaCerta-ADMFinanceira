const formulario = document.getElementById("FormLogin");
const mensagem = document.getElementById("mensagemLogin");

function mostrar(texto, cor) {
    mensagem.textContent = texto;
    mensagem.style.color = cor;
}

function validarEmail(email) {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return emailRegex.test(email);
}

// Verifica se veio da tela de cadastro
if (new URLSearchParams(window.location.search).get("cadastrado") === "1") {
    mostrar("Conta criada com sucesso! Agora entre com o seu e-mail.", "green");
}

formulario.addEventListener("submit", async function (evt){
    evt.preventDefault()

    // CORREÇÃO 1: Adicionado o .toLowerCase() para evitar erros de maiúsculas
    const email = document.getElementById("email").value.trim().toLowerCase();

    if(!validarEmail(email)){
        mostrar("Por Favor, insira um Email válido", "red");
        return;
    }

    mostrar("Carregando...", "blue");

    try {
        // CORREÇÃO 2: Rota alterada de /api/usuario para /api/usuario/entrar
        const resposta = await fetch("/api/usuario/entrar", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({email: email})
        });

        if(resposta.ok){
            const usuario = await resposta.json();
            localStorage.setItem("usuarioId", usuario.id);
            localStorage.setItem("usuarioEmail", usuario.email);
            localStorage.setItem("usuarioPlano", usuario.plano || "FREE");
            window.location.replace("painel.html");
        } else if (resposta.status === 404) {
            mostrar("E-mail não cadastrado. Clique em CRIAR CONTA.", "red");
        } else {
            mostrar("Erro ao entrar. Tente Novamente", "red");
        }
    } catch (erro) {
        mostrar("Erro de conexão com o servidor.", "red");
    }
});