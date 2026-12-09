package com.triptales.service;

import java.util.List;
import java.util.NoSuchElementException;

import org.springframework.stereotype.Service;

import com.triptales.entity.DayOutfit;
import com.triptales.entity.Trip;
import com.triptales.repository.DayOutfitRepository;
import com.triptales.repository.TripRepository;

@Service
public class OutfitService {

    private final DayOutfitRepository dayOutfitRepository;
    private final TripRepository tripRepository;

    public OutfitService(DayOutfitRepository dayOutfitRepository, TripRepository tripRepository) {
        this.dayOutfitRepository = dayOutfitRepository;
        this.tripRepository = tripRepository;
    }

    public List<DayOutfit> getOutfits(Long tripId) {
        requireTrip(tripId);
        return dayOutfitRepository.findByTripIdOrderByDayNumberAsc(tripId);
    }

    /** Creates or replaces the outfit for a day. */
    public DayOutfit saveOutfit(Long tripId, Integer day, DayOutfit input) {
        Trip trip = requireTrip(tripId);
        if (day == null || day < 1) {
            throw new IllegalArgumentException("Day must be 1 or more");
        }
        boolean empty = (input.getDescription() == null || input.getDescription().isBlank())
                && (input.getImage() == null || input.getImage().isBlank());
        if (empty) {
            throw new IllegalArgumentException("Add a note or a photo for the outfit");
        }
        DayOutfit outfit = dayOutfitRepository.findByTripIdAndDayNumber(tripId, day).orElseGet(DayOutfit::new);
        outfit.setTrip(trip);
        outfit.setDayNumber(day);
        outfit.setDescription(input.getDescription());
        outfit.setImage(input.getImage());
        return dayOutfitRepository.save(outfit);
    }

    public void deleteOutfit(Long tripId, Integer day) {
        requireTrip(tripId);
        DayOutfit outfit = dayOutfitRepository.findByTripIdAndDayNumber(tripId, day)
                .orElseThrow(() -> new NoSuchElementException("No outfit planned for day " + day));
        dayOutfitRepository.delete(outfit);
    }

    private Trip requireTrip(Long tripId) {
        return tripRepository.findById(tripId)
                .orElseThrow(() -> new NoSuchElementException("Trip not found with id: " + tripId));
    }
}
