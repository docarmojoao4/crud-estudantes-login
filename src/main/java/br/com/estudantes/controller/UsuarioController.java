package br.com.estudantes.controller;

import br.com.estudantes.exception.RegraNegocioException;
import br.com.estudantes.model.Usuario;
import br.com.estudantes.service.UsuarioService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;


@RestController
@RequestMapping("/api/usuarios")
public class UsuarioController {

    private final UsuarioService usuarioService;

    public UsuarioController(UsuarioService usuarioService) {
        this.usuarioService = usuarioService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Usuario cadastrar(@Valid @RequestBody Usuario usuario) {
        return usuarioService.cadastrar(usuario);
    }

    @GetMapping("/{id}")
    public Usuario buscarPorId(@PathVariable int id) {
        return usuarioService.buscarPorId(id);
    }

    @PutMapping("/{id}")
    public Usuario editar(@PathVariable int id, @Valid @RequestBody Usuario dados) {
        Usuario usuario = usuarioService.buscarPorId(id);
        String nomeNovo = dados.getNome().trim();
        String loginNovo = dados.getLogin().trim();
        boolean temNovaSenha = dados.getSenha() != null && !dados.getSenha().isBlank();

        if (nomeNovo.equals(usuario.getNome()) && loginNovo.equals(usuario.getLogin()) && !temNovaSenha) {
            throw new RegraNegocioException("Nenhuma alteração foi feita.");
        }

        usuario.setNome(nomeNovo);
        usuario.setLogin(loginNovo);

        if (temNovaSenha) {
            usuarioService.verificarSenha(dados.getSenha());
            usuario.setSenha(dados.getSenha());
        }
        return usuarioService.editar(usuario);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void apagar(@PathVariable int id) {
        usuarioService.apagar(id);
    }
}
