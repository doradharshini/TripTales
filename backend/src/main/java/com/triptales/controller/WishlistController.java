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

import com.triptales.entity.WishlistItem;
import com.triptales.service.WishlistService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/wishlist")
public class WishlistController {

    public record DoneRequest(Boolean done) {
    }

    private final WishlistService wishlistService;

    public WishlistController(WishlistService wishlistService) {
        this.wishlistService = wishlistService;
    }

    /** GET /api/wishlist?search=bali&done=false */
    @GetMapping
    public ResponseEntity<List<WishlistItem>> getItems(
            @RequestParam(required = false) String search, @RequestParam(required = false) String done) {
        return ResponseEntity.ok(wishlistService.getItems(search, done));
    }

    @PostMapping
    public ResponseEntity<WishlistItem> add(@Valid @RequestBody WishlistItem item) {
        return ResponseEntity.status(HttpStatus.CREATED).body(wishlistService.add(item));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<WishlistItem> setDone(@PathVariable Long id, @RequestBody DoneRequest request) {
        return ResponseEntity.ok(wishlistService.setDone(id, Boolean.TRUE.equals(request.done())));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        wishlistService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
