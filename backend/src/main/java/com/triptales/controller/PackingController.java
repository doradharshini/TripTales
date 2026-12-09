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
import org.springframework.web.bind.annotation.RestController;

import com.triptales.entity.PackingItem;
import com.triptales.service.PackingService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/trips/{tripId}/packing")
public class PackingController {

    public record PackedRequest(Boolean packed) {
    }

    private final PackingService packingService;

    public PackingController(PackingService packingService) {
        this.packingService = packingService;
    }

    @GetMapping
    public ResponseEntity<List<PackingItem>> getItems(@PathVariable Long tripId) {
        return ResponseEntity.ok(packingService.getItems(tripId));
    }

    @PostMapping
    public ResponseEntity<PackingItem> addItem(@PathVariable Long tripId, @Valid @RequestBody PackingItem item) {
        return ResponseEntity.status(HttpStatus.CREATED).body(packingService.addItem(tripId, item));
    }

    /** PATCH {"packed": true} ticks / unticks an item. */
    @PatchMapping("/{id}")
    public ResponseEntity<PackingItem> setPacked(
            @PathVariable Long tripId, @PathVariable Long id, @RequestBody PackedRequest request) {
        return ResponseEntity.ok(packingService.setPacked(tripId, id, Boolean.TRUE.equals(request.packed())));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long tripId, @PathVariable Long id) {
        packingService.delete(tripId, id);
        return ResponseEntity.noContent().build();
    }
}
