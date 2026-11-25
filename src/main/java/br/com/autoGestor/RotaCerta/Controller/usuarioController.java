package br.com.autoGestor.RotaCerta.Controller;

import br.com.autoGestor.RotaCerta.Model.usuarioModel;
import br.com.autoGestor.RotaCerta.Services.usuarioServices;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/usuario")
public class usuarioController {

    private final usuarioServices usuarioservices;

    public usuarioController(usuarioServices usuarioservices) {
        this.usuarioservices = usuarioservices;
    }

    // CRIAR CONTA: 201 se criou, 409 se o e-mail já existe
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public usuarioModel cadastrarUsuario(@RequestBody usuarioModel usuariomodel) {
        return usuarioservices.cadastrarUsuario(usuariomodel.getEmail());
    }

    // ENTRAR: 200 se existe, 404 se não existe
    @PostMapping("/entrar")
    public usuarioModel entrar(@RequestBody usuarioModel usuariomodel) {
        return usuarioservices.entrar(usuariomodel.getEmail());
    }
}
