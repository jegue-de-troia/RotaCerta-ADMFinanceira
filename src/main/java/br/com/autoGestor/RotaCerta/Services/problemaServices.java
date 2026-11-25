package br.com.autoGestor.RotaCerta.Services;

import br.com.autoGestor.RotaCerta.Model.problemaCronico;
import br.com.autoGestor.RotaCerta.Repository.problemaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.text.Normalizer;
import java.util.List;

@Service
public class problemaServices {

    private final problemaRepository problemaRepo;

    public problemaServices(problemaRepository repo) {
        this.problemaRepo = repo;
    }

    public List<problemaCronico> listarTodos() {
        return problemaRepo.findAll();
    }

    // minúsculas, sem acento, sem espaços repetidos; "VW" = Volkswagen e "GM" = Chevrolet
    private String normalizar(String texto) {
        String semAcento = Normalizer.normalize(texto == null ? "" : texto, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "");
        return semAcento.toLowerCase().trim().replaceAll("\\s+", " ")
                .replaceFirst("^vw ", "volkswagen ")
                .replaceFirst("^gm ", "chevrolet ");
    }

    // "Fiat Uno Way" casa com "Fiat Uno", mas "Volkswagen Golf" NÃO casa com "Volkswagen Gol"
    public List<problemaCronico> buscarPorVeiculo(String marca, String modelo) {
        String nome = normalizar(marca + " " + modelo);

        return problemaRepo.findAll().stream()
                .filter(p -> {
                    String chave = normalizar(p.getMarca() + " " + p.getModelo());
                    return nome.equals(chave) || nome.startsWith(chave + " ");
                })
                .toList();
    }

    public problemaCronico cadastrar(problemaCronico problema) {
        problema.setId(null);
        return problemaRepo.save(problema);
    }

    public void deletar(Long id) {
        if (!problemaRepo.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Problema não encontrado");
        }
        problemaRepo.deleteById(id);
    }
}