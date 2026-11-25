package br.com.autoGestor.RotaCerta.Repository;

import br.com.autoGestor.RotaCerta.Model.usuarioModel;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface usuarioRepository extends JpaRepository<usuarioModel, Long> {
    // Mude de Optional para buscar apenas o primeiro (Top 1)
    Optional<usuarioModel> findFirstByEmail(String email);
    boolean existsByEmail(String email);
}
