package com.triptales.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.triptales.entity.DayOutfit;
import com.triptales.service.OutfitService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/trips/{tripId}/outfits")
public class OutfitController {

    private final OutfitService outfitService;

    public OutfitController(OutfitService outfitService) {
        this.outfitService = outfitService;
    }

    @GetMapping
    public ResponseEntity<List<DayOutfit>> getOutfits(@PathVariable Long tripId) {
        return ResponseEntity.ok(outfitService.getOutfits(tripId));
    }

    @PutMapping("/{day}")
    public ResponseEntity<DayOutfit> saveOutfit(
            @PathVariable Long tripId, @PathVariable Integer day, @Valid @RequestBody DayOutfit outfit) {
        return ResponseEntity.ok(outfitService.saveOutfit(tripId, day, outfit));
    }

    @DeleteMapping("/{day}")
    public ResponseEntity<Void> deleteOutfit(@PathVariable Long tripId, @PathVariable Integer day) {
        outfitService.deleteOutfit(tripId, day);
        return ResponseEntity.noContent().build();
    }
}
