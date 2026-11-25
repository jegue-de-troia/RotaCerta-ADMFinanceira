package br.com.autoGestor.RotaCerta.Model;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

@Entity
public class problemaCronico {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String marca;
    private String modelo;
    private String tipo;
    private Integer cilindradas;
    private String descricao;
    private Double custoReparo;
    private Double probabilidade;
    private Integer anoInicio;
    private Integer anoFim;
    private Boolean custoPublicado;
    private String fonte;

    public problemaCronico(Long id, String marca, String modelo, String tipo, Integer cilindradas,
                           String descricao, Double custoReparo,
                           Double probabilidade, Integer anoInicio, Integer anoFim,
                           Boolean custoPublicado, String fonte) {
        this.id = id;
        this.marca = marca;
        this.modelo = modelo;
        this.tipo = tipo;
        this.cilindradas = cilindradas;
        this.descricao = descricao;
        this.custoReparo = custoReparo;
        this.probabilidade = probabilidade;
        this.anoInicio = anoInicio;
        this.anoFim = anoFim;
        this.custoPublicado = custoPublicado;
        this.fonte = fonte;


    }

    public problemaCronico() {
    }

    public String getMarca() {
        return marca;
    }

    public void setMarca(String marca) {
        this.marca = marca;
    }

    public String getModelo() {
        return modelo;
    }

    public void setModelo(String modelo) {
        this.modelo = modelo;
    }

    public String getTipo() {
        return tipo;
    }

    public void setTipo(String tipo) {
        this.tipo = tipo;
    }

    public Integer getCilindradas() {
        return cilindradas;
    }

    public void setCilindradas(Integer cilindradas) {
        this.cilindradas = cilindradas;
    }

    public String getDescricao() {
        return descricao;
    }

    public void setDescricao(String descricao) {
        this.descricao = descricao;
    }

    public Double getCustoReparo() {
        return custoReparo;
    }

    public void setCustoReparo(Double custoReparo) {
        this.custoReparo = custoReparo;
    }

    public Double getProbabilidade() {
        return probabilidade;
    }

    public void setProbabilidade(Double probabilidade) {
        this.probabilidade = probabilidade;
    }

    public Integer getAnoInicio() {
        return anoInicio;
    }

    public void setAnoInicio(Integer anoInicio) {
        this.anoInicio = anoInicio;
    }

    public Integer getAnoFim() {
        return anoFim;
    }

    public void setAnoFim(Integer anoFim) {
        this.anoFim = anoFim;
    }

    public Boolean getCustoPublicado() {
        return custoPublicado;
    }

    public void setCustoPublicado(Boolean custoPublicado) {
        this.custoPublicado = custoPublicado;
    }

    public String getFonte() {
        return fonte;
    }

    public void setFonte(String fonte) {
        this.fonte = fonte;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }
}
