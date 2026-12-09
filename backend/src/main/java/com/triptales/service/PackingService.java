package com.triptales.service;

import java.util.List;
import java.util.NoSuchElementException;

import org.springframework.stereotype.Service;

import com.triptales.entity.PackingItem;
import com.triptales.entity.Trip;
import com.triptales.repository.PackingItemRepository;
import com.triptales.repository.TripRepository;

@Service
public class PackingService {

    private final PackingItemRepository packingItemRepository;
    private final TripRepository tripRepository;

    public PackingService(PackingItemRepository packingItemRepository, TripRepository tripRepository) {
        this.packingItemRepository = packingItemRepository;
        this.tripRepository = tripRepository;
    }

    public List<PackingItem> getItems(Long tripId) {
        requireTrip(tripId);
        return packingItemRepository.findByTripIdOrderByIdAsc(tripId);
    }

    public PackingItem addItem(Long tripId, PackingItem item) {
        Trip trip = requireTrip(tripId);
        item.setId(null);
        item.setTrip(trip);
        item.setPacked(false);
        if (item.getCategory() == null || item.getCategory().isBlank()) {
            item.setCategory("Other");
        }
        return packingItemRepository.save(item);
    }

    public PackingItem setPacked(Long tripId, Long id, boolean packed) {
        PackingItem item = find(tripId, id);
        item.setPacked(packed);
        return packingItemRepository.save(item);
    }

    public void delete(Long tripId, Long id) {
        packingItemRepository.delete(find(tripId, id));
    }

    private PackingItem find(Long tripId, Long id) {
        PackingItem item = packingItemRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Packing item not found with id: " + id));
        if (!item.getTrip().getId().equals(tripId)) {
            throw new NoSuchElementException("Packing item not found with id: " + id);
        }
        return item;
    }

    private Trip requireTrip(Long tripId) {
        return tripRepository.findById(tripId)
                .orElseThrow(() -> new NoSuchElementException("Trip not found with id: " + tripId));
    }
}
