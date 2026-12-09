package com.triptales.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.NoSuchElementException;

import org.springframework.stereotype.Service;

import com.triptales.entity.WishlistItem;
import com.triptales.repository.WishlistItemRepository;

@Service
public class WishlistService {

    private final WishlistItemRepository wishlistItemRepository;

    public WishlistService(WishlistItemRepository wishlistItemRepository) {
        this.wishlistItemRepository = wishlistItemRepository;
    }

    /** @param search matches destination or note; @param done "true"/"false" (blank = all) */
    public List<WishlistItem> getItems(String search, String done) {
        String query = search == null ? "" : search.trim().toLowerCase();
        boolean filterDone = done != null && !done.isBlank() && !done.equalsIgnoreCase("all");
        boolean wantDone = "true".equalsIgnoreCase(done);

        return wishlistItemRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(w -> !filterDone || w.getDone() == wantDone)
                .filter(w -> query.isEmpty()
                        || (w.getDestination() + " " + (w.getNote() == null ? "" : w.getNote()))
                        .toLowerCase().contains(query))
                .sorted((a, b) -> Boolean.compare(a.getDone(), b.getDone()))
                .toList();
    }

    public WishlistItem add(WishlistItem item) {
        item.setId(null);
        item.setDone(false);
        item.setCreatedAt(LocalDateTime.now());
        return wishlistItemRepository.save(item);
    }

    public WishlistItem setDone(Long id, boolean done) {
        WishlistItem item = wishlistItemRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Wishlist item not found with id: " + id));
        item.setDone(done);
        return wishlistItemRepository.save(item);
    }

    public void delete(Long id) {
        if (!wishlistItemRepository.existsById(id)) {
            throw new NoSuchElementException("Wishlist item not found with id: " + id);
        }
        wishlistItemRepository.deleteById(id);
    }
}
