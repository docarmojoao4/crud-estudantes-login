package br.com.estudantes.dao;

import br.com.estudantes.model.Estudante;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;


@Repository
public interface EstudanteDAO extends JpaRepository<Estudante, Integer> {
    List<Estudante> findByNomeContainingIgnoreCaseOrderByNome(String nome);

    @Query("""
            SELECT e FROM Estudante e
            WHERE REPLACE(REPLACE(TRIM(e.cpf), '.', ''), '-', '') = :digitos
            """)
    List<Estudante> findByCpfNormalizado(@Param("digitos") String digitos);

    @Query("""
            SELECT e FROM Estudante e
            WHERE LOWER(e.nome) LIKE LOWER(CONCAT('%', :termo, '%'))
               OR e.cpf LIKE CONCAT('%', :termo, '%')
               OR (:digitos <> '' AND REPLACE(REPLACE(e.cpf, '.', ''), '-', '') LIKE CONCAT('%', :digitos, '%'))
            ORDER BY e.nome
            """)
    List<Estudante> buscarPorNomeOuCpf(@Param("termo") String termo, @Param("digitos") String digitos);
}
