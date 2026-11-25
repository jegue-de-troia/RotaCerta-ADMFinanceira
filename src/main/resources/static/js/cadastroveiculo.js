const formulario = document.getElementById("FormCadastro");
const mensagem = document.getElementById("mensagemCadastro");

function mostrar(texto, cor) {
    mensagem.textContent = texto;
    mensagem.style.color = cor;
}

function validarEmail(email) {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return emailRegex.test(email);
}

formulario.addEventListener("submit", async function (evt) {
    evt.preventDefault();

    // trim() tira espaços e toLowerCase() padroniza: "Ana@X.com " vira "ana@x.com"
    const email = document.getElementById("email").value.trim().toLowerCase();
    const confirmar = document.getElementById("confirmarEmail").value.trim().toLowerCase();

    if (!validarEmail(email)) {
        mostrar("Por favor, insira um e-mail válido", "red");
        return;
    }
    if (email !== confirmar) {
        mostrar("Os e-mails não são iguais", "red");
        return;
    }

    const resposta = await fetch("/api/usuario", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email })
    });

    if (resposta.ok) {
        // conta criada: segue para o login (sem entrar automaticamente)
        window.location.href = "Login.html?cadastrado=1";
    } else if (resposta.status === 409) {
        mostrar("Este e-mail já está cadastrado. Volte e clique em ENTRAR.", "red");
    } else {
        mostrar("Erro ao criar a conta. Tente novamente.", "red");
    }
});