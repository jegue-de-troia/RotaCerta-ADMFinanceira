package br.com.autoGestor.RotaCerta.Model;

import jakarta.persistence.*;

@Entity
@Table(name = "usuario")
public class usuarioModel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String email;

    private String plano;


    public usuarioModel(){}

    public usuarioModel(Long id, String email, String plano) {
        this.id = id;
        this.email = email;
        this.plano = plano;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getEmail() {
        return email;
    }

    public String getPlano() {
        return plano;
    }

    public void setPlano(String plano) {
        this.plano = plano;
    }

    public void setEmail(String email) {
        this.email = email;
    }
}
