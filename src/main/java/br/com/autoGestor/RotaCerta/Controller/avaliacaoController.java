package br.com.autoGestor.RotaCerta.Controller;

import br.com.autoGestor.RotaCerta.Model.Combustivel;
import br.com.autoGestor.RotaCerta.Model.VeiculoModel;
import br.com.autoGestor.RotaCerta.Model.problemaCronico;
import br.com.autoGestor.RotaCerta.Services.VeiculoServices;
import br.com.autoGestor.RotaCerta.Services.problemaServices;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import br.com.autoGestor.RotaCerta.Services.usuarioServices;

import java.time.Year;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
public class avaliacaoController {

    record Estado(double licenciamento, String fonte) {}


    // Licenciamento (R$/ano).
    private static final Map<String, Estado> ESTADOS = Map.of(
            "PE", new Estado(158.00,
                    "Licenciamento de PE: valor ESTIMADO (R$ 158,00); confirme no Detran-PE."),
            "CE", new Estado(220.46,
                    "Licenciamento do CE: Detran-CE, carros (R$ 188,96 de taxa + R$ 31,49 do CRLV); para moto o valor não foi confirmado.")
    );

    // Faixas de referência de custo MENSAL (sem depreciação), simulações de 2026
    // para cerca de 1.000 a 1.200 km por mês.
    private static final double CARRO_MIN = 1050, CARRO_MAX = 1500;   // carros populares
    private static final double MOTO_MIN = 510, MOTO_MAX = 630;       // moto CG 160

    private final VeiculoServices veiculoServices;
    private final problemaServices problemaservices;
    private final usuarioServices usuarioservices;

    public avaliacaoController(VeiculoServices veiculoServices, problemaServices problemaservices,
                               usuarioServices usuarioservices) {
        this.veiculoServices = veiculoServices;
        this.problemaservices = problemaservices;
        this.usuarioservices = usuarioservices;
    }



    private ResponseStatusException erro(HttpStatus status, String mensagem) {
        return new ResponseStatusException(status, mensagem);
    }

    // IPVA 2026 de PE e CE (regras da Sefaz segundo notícias e páginas oficiais)
    private double calcularIpva(String uf, VeiculoModel v, boolean moto, int cilindradas,
                                int cv, double valor, List<String> obs) {

        int idade = Year.now().getValue() - v.getAnoFabricacao();
        Combustivel comb = v.getCombustivel();

        if (uf.equals("PE")) {
            if (idade >= 20) {
                obs.add("IPVA isento em PE (20 anos ou mais de fabricação). As fontes divergem no ano exato de corte.");
                return 0;
            }
            if (moto) {
                return valor * 0.02;                    // moto de 50 cm³ ou mais
            }
            if (comb == Combustivel.ELETRICO) {
                obs.add("IPVA isento em PE (100% elétrico).");
                return 0;
            }
            if (comb == Combustivel.GNV && valor <= 100000) {
                return valor * 0.015;
            }
            return valor * 0.024;
        }

        // CE
        if (idade > 15) {
            obs.add("IPVA isento no CE (mais de 15 anos de fabricação).");
            return 0;
        }
        if (moto) {
            if (cilindradas <= 125) {
                obs.add("IPVA de moto até 125 cc no CE: pode ser 1% (sem infrações) ou 2%; usando 2%.");
                return valor * 0.02;
            }
            if (cilindradas <= 300) {
                obs.add("IPVA de moto de 126 a 300 cc no CE: as fontes divergem (2% ou 3%); usando 2%. Confirme na Sefaz-CE.");
                return valor * 0.02;
            }
            obs.add("IPVA de moto acima de 300 cc no CE: usando 3,5%. Confirme na Sefaz-CE.");
            return valor * 0.035;
        }
        if (comb == Combustivel.ELETRICO) {
            obs.add("IPVA de elétricos no CE: regra não confirmada; aplicada a alíquota por potência.");
        }
        double aliquota = cv <= 100 ? 0.025 : cv <= 180 ? 0.03 : 0.035;
        return valor * aliquota;
    }

    @GetMapping("/api/VeiculoModel/{id}/avaliacao")
    public Map<String, Object> avaliar(@PathVariable Long id,
                                       @RequestParam Long usuarioId,
                                       @RequestParam String uf,
                                       @RequestParam double valorVeiculo,
                                       @RequestParam double gastosAnuais,
                                       @RequestParam(defaultValue = "0") double depreciacaoAnual,
                                       @RequestParam(defaultValue = "0") double kmPorMes,
                                       @RequestParam(defaultValue = "true") boolean incluirProblemas) {

        // recurso exclusivo do plano Premium
        if (!usuarioservices.ehPremium(usuarioId)) {
            throw erro(HttpStatus.FORBIDDEN, "Recurso exclusivo do plano Premium");
        }

        if (valorVeiculo <= 0) {
            throw erro(HttpStatus.BAD_REQUEST, "O valor do veículo deve ser maior que zero");
        }
        if (gastosAnuais < 0 || depreciacaoAnual < 0 || kmPorMes < 0) {
            throw erro(HttpStatus.BAD_REQUEST, "Os valores não podem ser negativos");
        }

        uf = uf.trim().toUpperCase();
        Estado e = ESTADOS.get(uf);
        if (e == null) {
            throw erro(HttpStatus.NOT_FOUND, "UF sem dados cadastrados");
        }

        VeiculoModel v = veiculoServices.buscarPorId(id);

        if (!usuarioId.equals(v.getUsuarioId())) {
            throw erro(HttpStatus.FORBIDDEN, "Este veículo não pertence ao usuário");
        }

        if (v.getAnoFabricacao() == null || v.getCombustivel() == null) {
            throw erro(HttpStatus.BAD_REQUEST, "Cadastro do veículo incompleto");
        }

        List<problemaCronico> encontrados =
                problemaservices.buscarPorVeiculo(v.getMarca(), v.getModelo());
        problemaCronico ref = encontrados.isEmpty() ? null : encontrados.get(0);
        List<String> observacoes = new ArrayList<>();

        // tipo, cilindradas e potência: do cadastro; se faltar (veículo antigo), usa o catálogo
        String tipo = v.getTipo();
        Integer cc = v.getCilindradas();
        Integer cv = v.getPotenciaCv();

        if (tipo == null) {
            tipo = (ref != null && "MOTO".equals(ref.getTipo())) ? "MOTO" : "CARRO";
            observacoes.add("Tipo do veículo não informado no cadastro: considerado " + tipo
                    + ". Cadastre o veículo novamente para corrigir.");
        }
        boolean moto = tipo.equals("MOTO");

        if (moto && cc == null) {
            cc = (ref != null && ref.getCilindradas() != null) ? ref.getCilindradas() : 150;
            observacoes.add("Cilindradas não informadas: considerado " + cc + " cc.");
        }
        if (!moto && cv == null) {
            cv = 100;
            observacoes.add("Potência não informada: considerada até 100 cv (menor faixa de IPVA no CE).");
        }

        // 1) documentação = IPVA + licenciamento
        double ipva = calcularIpva(uf, v, moto, moto ? cc : 0, moto ? 0 : cv, valorVeiculo, observacoes);
        double documentacao = ipva + e.licenciamento();

        // 2) problemas crônicos (da nossa API), só os que valem para o ano de fabricação
        double custoProblemas = 0;
        List<String> descricoes = new ArrayList<>();

        if (!incluirProblemas) {
            observacoes.add("Problemas crônicos não somados: você informou que sua manutenção já inclui consertos de defeitos.");
        } else if (encontrados.isEmpty()) {
            observacoes.add("Não há problemas crônicos cadastrados para este modelo: custo zero significa \"sem dados\", e não \"sem defeitos\".");
        } else {
            int ano = v.getAnoFabricacao();
            for (problemaCronico p : encontrados) {
                if (p.getAnoInicio() == null || p.getAnoFim() == null
                        || p.getCustoReparo() == null || p.getProbabilidade() == null) {
                    continue;
                }
                if (ano >= p.getAnoInicio() && ano <= p.getAnoFim()) {
                    double custoAnual = p.getCustoReparo() * p.getProbabilidade();
                    custoProblemas += custoAnual;
                    String origem = Boolean.TRUE.equals(p.getCustoPublicado())
                            ? "com preço de peça publicado" : "custo estimado";
                    descricoes.add(p.getDescricao() + " (~R$ " + Math.round(custoAnual) + "/ano, " + origem + ")");
                }
            }
        }

        // 3) total e comparação com a faixa de referência
        double total = gastosAnuais + documentacao + custoProblemas + depreciacaoAnual;
        double custoMensal = total / 12;
        double comparavel = (total - depreciacaoAnual) / 12;   // as faixas não incluem depreciação

        double faixaMin = moto ? MOTO_MIN : CARRO_MIN;
        double faixaMax = moto ? MOTO_MAX : CARRO_MAX;
        String posicao = comparavel < faixaMin ? "ABAIXO" : comparavel <= faixaMax ? "DENTRO" : "ACIMA";

        Double custoPorKm = kmPorMes > 0 ? total / (kmPorMes * 12) : null;

        List<String> fontes = List.of(
                "IPVA 2026 de PE e CE: regras da Sefaz segundo notícias e páginas oficiais; calculado sobre o valor informado (a Sefaz usa o valor venal da sua própria tabela).",
                e.fonte(),
                "Problemas crônicos: relatos de donos e matérias; custos de reparo e frequências são estimativas, exceto os itens marcados com preço de peça publicado.",
                "Faixa de referência: simulações de 2026 para cerca de 1.000 a 1.200 km por mês, sem depreciação (carros populares R$ 1.050 a R$ 1.500; moto CG 160 R$ 510 a R$ 630)."
        );

        Map<String, Object> resposta = new LinkedHashMap<>();
        resposta.put("tipo", tipo);
        resposta.put("gastosInformados", gastosAnuais);
        resposta.put("ipva", ipva);
        resposta.put("licenciamento", e.licenciamento());
        resposta.put("documentacao", documentacao);
        resposta.put("problemasCronicos", custoProblemas);
        resposta.put("depreciacao", depreciacaoAnual);
        resposta.put("custoAnualTotal", total);
        resposta.put("custoMensal", custoMensal);
        resposta.put("custoPorKm", custoPorKm);
        resposta.put("faixaMin", faixaMin);
        resposta.put("faixaMax", faixaMax);
        resposta.put("posicaoFaixa", posicao);
        resposta.put("problemas", descricoes);
        resposta.put("observacoes", observacoes);
        resposta.put("fontes", fontes);
        return resposta;
    }
}