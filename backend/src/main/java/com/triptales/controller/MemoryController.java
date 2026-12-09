package com.triptales.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.triptales.entity.Memory;
import com.triptales.service.MemoryService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/memories")
public class MemoryController {

    public record FavoriteRequest(Boolean favorite) {
    }

    private final MemoryService memoryService;

    public MemoryController(MemoryService memoryService) {
        this.memoryService = memoryService;
    }

    /** GET /api/memories?search=sunset */
    @GetMapping
    public ResponseEntity<List<Memory>> getMemories(
            @RequestParam(required = false) String search,
            @RequestParam(required = false, defaultValue = "false") boolean favorite) {
        return ResponseEntity.ok(memoryService.getMemories(search, favorite));
    }

    @PostMapping
    public ResponseEntity<Memory> createMemory(@Valid @RequestBody Memory memory) {
        return ResponseEntity.status(HttpStatus.CREATED).body(memoryService.createMemory(memory));
    }

    @PatchMapping("/{id}/favorite")
    public ResponseEntity<Memory> setFavorite(@PathVariable Long id, @RequestBody FavoriteRequest request) {
        return ResponseEntity.ok(memoryService.setFavorite(id, Boolean.TRUE.equals(request.favorite())));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMemory(@PathVariable Long id) {
        memoryService.deleteMemory(id);
        return ResponseEntity.noContent().build();
    }
}
