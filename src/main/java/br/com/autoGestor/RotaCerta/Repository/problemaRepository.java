package br.com.autoGestor.RotaCerta.Repository;

import br.com.autoGestor.RotaCerta.Model.problemaCronico;
import org.hibernate.query.criteria.JpaPath;
import org.springframework.data.jpa.repository.JpaRepository;

public interface problemaRepository extends JpaRepository<problemaCronico, Long> {
}
