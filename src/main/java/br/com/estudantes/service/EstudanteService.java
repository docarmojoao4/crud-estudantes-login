package br.com.estudantes.service;

import br.com.estudantes.dao.EstudanteDAO;
import br.com.estudantes.exception.RecursoNaoEncontradoException;
import br.com.estudantes.exception.RegraNegocioException;
import br.com.estudantes.model.Estudante;
import br.com.estudantes.model.Usuario;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Period;
import java.time.ZoneId;
import java.util.List;

@Service
public class EstudanteService {

    private final EstudanteDAO estudanteDAO;

    public EstudanteService(EstudanteDAO estudanteDAO) {
        this.estudanteDAO = estudanteDAO;
    }

    @Transactional
    public Estudante cadastrar(Estudante estudante, Usuario usuario) {
        estudante.setId(null);
        String cpfFormatado = validarEFormatarCpf(estudante.getCpf());
        verificarCpfDuplicado(cpfFormatado, null);
        estudante.setCpf(cpfFormatado);
        estudante.setIdade(calcularIdade(estudante.getDataNascimento()));
        estudante.setUsuario(usuario);
        estudante.setUltimaAlteracao(LocalDateTime.now());
        return estudanteDAO.save(estudante);
    }

    @Transactional
    public Estudante editar(Estudante estudante, Usuario usuario) {
        String cpfFormatado = validarEFormatarCpf(estudante.getCpf());
        verificarCpfDuplicado(cpfFormatado, estudante.getId());
        estudante.setCpf(cpfFormatado);
        estudante.setIdade(calcularIdade(estudante.getDataNascimento()));
        estudante.setUsuario(usuario);
        estudante.setUltimaAlteracao(LocalDateTime.now());
        return estudanteDAO.save(estudante);
    }

    @Transactional
    public void apagar(int id) {
        buscarPorId(id);
        estudanteDAO.deleteById(id);
    }

    @Transactional(readOnly = true)
    public Estudante buscarPorId(int id) {
        return estudanteDAO.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("ID não encontrado!"));
    }

    @Transactional(readOnly = true)
    public List<Estudante> buscarPorNome(String termo) {
        String termoLimpo = termo == null ? "" : termo.trim();
        String digitos = termoLimpo.replaceAll("\\D", "");
        List<Estudante> estudantes = estudanteDAO.buscarPorNomeOuCpf(termoLimpo, digitos);
        if (estudantes.isEmpty()) {
            throw new RecursoNaoEncontradoException("Nenhum estudante encontrado!");
        }
        return estudantes;
    }

    @Transactional(readOnly = true)
    public List<Estudante> listar() {
        return estudanteDAO.findAll();
    }


    private int calcularIdade(LocalDate dataNasc) {
        LocalDate hoje = LocalDate.now(ZoneId.of("America/Sao_Paulo"));
        if (dataNasc.isAfter(hoje)) {
            throw new RegraNegocioException("A data de nascimento do estudante não pode ser futura!");
        }
        int idade = Period.between(dataNasc, hoje).getYears();
        if (idade < 6) {
            throw new RegraNegocioException("O estudante deve ter no mínimo 6 anos para que possa ser matriculado!");
        }
        return idade;
    }

    private void verificarCpfDuplicado(String cpfFormatado, Integer idIgnorar) {
        String somenteDigitos = cpfFormatado.replaceAll("\\D", "");
        boolean duplicado = estudanteDAO.findByCpfNormalizado(somenteDigitos).stream()
                .anyMatch(existente -> idIgnorar == null || !existente.getId().equals(idIgnorar));
        if (duplicado) {
            throw new RegraNegocioException("Já existe um estudante cadastrado com este CPF!");
        }
    }

    private String validarEFormatarCpf(String cpf) {
        if (cpf == null) {
            throw new RegraNegocioException("CPF inválido! Informe um CPF matematicamente válido.");
        }
        String digitos = cpf.replaceAll("\\D", "");
        if (digitos.length() != 11 || digitos.matches("(\\d)\\1{10}")) {
            throw new RegraNegocioException("CPF inválido! Informe um CPF matematicamente válido.");
        }

        int primeiroDigito = calcularDigitoVerificador(digitos, 9, 10);
        int segundoDigito = calcularDigitoVerificador(digitos, 10, 11);

        if (primeiroDigito != (digitos.charAt(9) - '0') || segundoDigito != (digitos.charAt(10) - '0')) {
            throw new RegraNegocioException("CPF inválido! Os dígitos verificadores não conferem.");
        }

        return digitos.substring(0, 3) + "." +
                digitos.substring(3, 6) + "." +
                digitos.substring(6, 9) + "-" +
                digitos.substring(9, 11);
    }

    private int calcularDigitoVerificador(String digitos, int tamanho, int pesoInicial) {
        int soma = 0;
        for (int i = 0; i < tamanho; i++) {
            soma += (digitos.charAt(i) - '0') * (pesoInicial - i);
        }
        int resto = (soma * 10) % 11;
        return resto == 10 ? 0 : resto;
    }
}
