package br.com.autoGestor.RotaCerta.Controller;

import br.com.autoGestor.RotaCerta.Model.problemaCronico;
import br.com.autoGestor.RotaCerta.Services.problemaServices;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/problemas")
public class problemaController {

    private final problemaServices problemaservices;

    public problemaController(problemaServices problemaServices) {
        this.problemaservices = problemaServices;
    }

    // GET /api/problemas                          → todos
    // GET /api/problemas?marca=Fiat&modelo=Uno    → só os do veículo
    @GetMapping
    public List<problemaCronico> listar(@RequestParam(required = false) String marca,
                                        @RequestParam(required = false) String modelo) {
        if (marca != null && modelo != null) {
            return problemaservices.buscarPorVeiculo(marca, modelo);
        }
        return problemaservices.listarTodos();
    }

    // POST /api/problemas  (corpo em JSON)
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public problemaCronico cadastrar(@RequestBody problemaCronico problema) {
        return problemaservices.cadastrar(problema);
    }

    // DELETE /api/problemas/5
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletar(@PathVariable Long id) {
        problemaservices.deletar(id);
    }
}