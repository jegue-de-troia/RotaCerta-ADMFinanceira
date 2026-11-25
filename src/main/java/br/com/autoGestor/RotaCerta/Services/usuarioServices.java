package br.com.autoGestor.RotaCerta.Services;

import br.com.autoGestor.RotaCerta.Repository.usuarioRepository;
import br.com.autoGestor.RotaCerta.Model.usuarioModel;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class usuarioServices {

    private final usuarioRepository usuariorepository;

    public usuarioServices(usuarioRepository usuariorepository) {
        this.usuariorepository = usuariorepository;
    }

    // padroniza e valida: "  Ana@X.com " vira "ana@x.com"
    private String normalizar(String emailDigitado) {
        String email = emailDigitado == null ? "" : emailDigitado.trim().toLowerCase();
        if (!email.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "E-mail inválido");
        }
        return email;
    }

    // CRIAR CONTA: recusa se o e-mail já existe
    public usuarioModel cadastrarUsuario(String emailDigitado) {
        String email = normalizar(emailDigitado);

        if (usuariorepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "E-mail já cadastrado");
        }

        usuarioModel usuario = new usuarioModel();
        usuario.setEmail(email);
        usuario.setPlano("FREE");

        try {
            return usuariorepository.save(usuario);
        } catch (DataIntegrityViolationException e) {
            // dois cadastros iguais chegando ao mesmo tempo: o banco barra o segundo
            throw new ResponseStatusException(HttpStatus.CONFLICT, "E-mail já cadastrado");
        }
    }

    // ENTRAR: só deixa entrar quem já tem conta
    public usuarioModel entrar(String emailDigitado) {
        String email = normalizar(emailDigitado);

        // Altere o "findByEmail" para "findFirstByEmail"
        return usuariorepository.findFirstByEmail(email).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "E-mail não cadastrado"));
    }

    // true se o usuário existe e é Premium
    public boolean ehPremium(Long usuarioId) {
        if (usuarioId == null) return false;
        return usuariorepository.findById(usuarioId)
                .map(u -> "PREMIUM".equals(u.getPlano()))
                .orElse(false);
    }

}
