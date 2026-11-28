package br.com.autoGestor.RotaCerta.Services;

import br.com.autoGestor.RotaCerta.Model.VeiculoModel;
import br.com.autoGestor.RotaCerta.Repository.VeiculoRepository;
import br.com.autoGestor.RotaCerta.Repository.usuarioRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import br.com.autoGestor.RotaCerta.Model.usuarioModel;

import java.time.Year;
import java.util.List;

@Service
public class VeiculoServices {

    private final VeiculoRepository veiculorepository;
    private final usuarioRepository usuariorepository;

    public VeiculoServices(VeiculoRepository veiculorepository, usuarioRepository usuariorepository) {
        this.veiculorepository = veiculorepository;
        this.usuariorepository = usuariorepository;
    }

    private ResponseStatusException erro(String mensagem) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, mensagem);
    }

    // confere se os dados fazem sentido e padroniza (trim, maiúsculas)
    private void validar(VeiculoModel v) {
        int anoAtual = Year.now().getValue();

        if (v.getMarca() == null || v.getMarca().isBlank()
                || v.getModelo() == null || v.getModelo().isBlank()) {
            throw erro("Informe marca e modelo");
        }
        v.setMarca(v.getMarca().trim());
        v.setModelo(v.getModelo().trim());

        if (v.getAnoFabricacao() == null || v.getAnoFabricacao() < 1950 || v.getAnoFabricacao() > anoAtual) {
            throw erro("Ano de fabricação inválido (entre 1950 e " + anoAtual + ")");
        }
        if (v.getAnoModelo() == null || v.getAnoModelo() < v.getAnoFabricacao()
                || v.getAnoModelo() > v.getAnoFabricacao() + 1) {
            throw erro("O ano do modelo deve ser igual ao de fabricação ou o ano seguinte");
        }
        if (v.getCombustivel() == null) {
            throw erro("Informe o combustível");
        }
        if (v.getQuilometragem() == null || v.getQuilometragem() < 0) {
            throw erro("Quilometragem inválida");
        }

        String uf = v.getEstadoUF() == null ? "" : v.getEstadoUF().trim().toUpperCase();
        if (!uf.equals("PE") && !uf.equals("CE")) {
            throw erro("Por enquanto o sistema atende apenas PE e CE");
        }
        v.setEstadoUF(uf);

        String tipo = v.getTipo() == null ? "" : v.getTipo().trim().toUpperCase();
        if (tipo.equals("MOTO")) {
            if (v.getCilindradas() == null || v.getCilindradas() < 50 || v.getCilindradas() > 2000) {
                throw erro("Informe as cilindradas da moto (de 50 a 2000)");
            }
            v.setPotenciaCv(null);
        } else if (tipo.equals("CARRO")) {
            if (v.getPotenciaCv() == null || v.getPotenciaCv() < 30 || v.getPotenciaCv() > 1000) {
                throw erro("Informe a potência do carro em cv (de 30 a 1000)");
            }
            v.setCilindradas(null);
        } else {
            throw erro("O tipo deve ser CARRO ou MOTO");
        }
        v.setTipo(tipo);
    }

    public VeiculoModel cadastrarVeiculo(VeiculoModel veiculosmodel) {

        veiculosmodel.setId(null);

        if (veiculosmodel.getUsuarioId() == null) {
            throw erro("Usuário inválido");
        }

        usuarioModel usuario = usuariorepository.findById(veiculosmodel.getUsuarioId())
                .orElseThrow(() -> erro("Usuário não encontrado"));

        // Verifica o plano do usuário
        boolean premium = "PREMIUM".equals(usuario.getPlano());

        // Define o limite de veículos
        // Somente usuários FREE possuem limite de veículos
        if (!premium) {

            long quantidade = veiculorepository.countByUsuarioId(usuario.getId());

            if (quantidade >= 2) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "O plano gratuito permite cadastrar apenas 2 veículos."
                );
            }
        }

        validar(veiculosmodel);

        return veiculorepository.save(veiculosmodel);
    }

    public List<VeiculoModel> listarTodosVeiculos() {
        return veiculorepository.findAll();
    }

    public List<VeiculoModel> listarporUsuario(Long usuarioid) {
        return veiculorepository.findByUsuarioId(usuarioid);
    }

    public VeiculoModel buscarPorId(Long id) {
        return veiculorepository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Veículo não encontrado"));
    }

    public VeiculoModel atualizarVeiculo(Long id, VeiculoModel novo) {
        VeiculoModel veiculo = buscarPorId(id);

        validar(novo);
        if (novo.getQuilometragem() < veiculo.getQuilometragem()) {
            throw erro("A quilometragem não pode ser menor que a atual");
        }

        veiculo.setMarca(novo.getMarca());
        veiculo.setModelo(novo.getModelo());
        veiculo.setAnoFabricacao(novo.getAnoFabricacao());
        veiculo.setAnoModelo(novo.getAnoModelo());
        veiculo.setVersao(novo.getVersao());
        veiculo.setMotorizacao(novo.getMotorizacao());
        veiculo.setCombustivel(novo.getCombustivel());
        veiculo.setQuilometragem(novo.getQuilometragem());
        veiculo.setEstadoUF(novo.getEstadoUF());
        veiculo.setTipo(novo.getTipo());
        veiculo.setPotenciaCv(novo.getPotenciaCv());
        veiculo.setCilindradas(novo.getCilindradas());
        return veiculorepository.save(veiculo);
    }

    public void deletarVeiculo(Long id) {
        buscarPorId(id);
        veiculorepository.deleteById(id);
    }
}