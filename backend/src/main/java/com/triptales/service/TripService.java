package com.triptales.service;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.triptales.entity.Trip;
import com.triptales.repository.ExpenseRepository;
import com.triptales.repository.DayOutfitRepository;
import com.triptales.repository.ItineraryItemRepository;
import com.triptales.repository.PackingItemRepository;
import com.triptales.repository.TripRepository;

@Service
public class TripService {

    private final TripRepository tripRepository;
    private final ItineraryItemRepository itineraryItemRepository;
    private final ExpenseRepository expenseRepository;
    private final PackingItemRepository packingItemRepository;
    private final DayOutfitRepository dayOutfitRepository;

    public TripService(
            TripRepository tripRepository,
            ItineraryItemRepository itineraryItemRepository,
            ExpenseRepository expenseRepository,
            PackingItemRepository packingItemRepository,
            DayOutfitRepository dayOutfitRepository
    ) {
        this.tripRepository = tripRepository;
        this.itineraryItemRepository = itineraryItemRepository;
        this.expenseRepository = expenseRepository;
        this.packingItemRepository = packingItemRepository;
        this.dayOutfitRepository = dayOutfitRepository;
    }

    public Trip createTrip(Trip trip) {
        validateDates(trip);
        trip.setId(null);
        trip.setFavorite(false);
        trip.setCreatedAt(LocalDateTime.now());
        return tripRepository.save(trip);
    }

    /**
     * @param search matches trip name, destination or description (case-insensitive)
     * @param status Upcoming / Ongoing / Completed (blank or "All" = no filter)
     * @param sort   "newest" (default), "oldest", "start" (soonest start) or "name"
     */
    public List<Trip> getTrips(String search, String status, String sort, boolean favoritesOnly) {
        String query = search == null ? "" : search.trim().toLowerCase();
        boolean filterStatus = status != null && !status.isBlank() && !status.equalsIgnoreCase("all");

        Comparator<Trip> order = switch (sort == null ? "" : sort) {
            case "oldest" -> Comparator.comparing(Trip::getCreatedAt);
            case "start" -> Comparator.comparing(Trip::getStartDate);
            case "name" -> Comparator.comparing(t -> t.getTripName().toLowerCase());
            default -> Comparator.comparing(Trip::getCreatedAt).reversed();
        };

        return tripRepository.findAll().stream()
                .filter(t -> !favoritesOnly || t.getFavorite())
                .filter(t -> !filterStatus || t.getStatus().equalsIgnoreCase(status))
                .filter(t -> query.isEmpty()
                        || (t.getTripName() + " " + t.getDestination() + " "
                        + (t.getDescription() == null ? "" : t.getDescription()))
                        .toLowerCase().contains(query))
                .sorted(order)
                .toList();
    }

    public Optional<Trip> getTripById(Long id) {
        return tripRepository.findById(id);
    }

    public Trip updateTrip(Long id, Trip updatedTrip) {
        validateDates(updatedTrip);

        Trip existingTrip = tripRepository
                .findById(id)
                .orElseThrow(() -> new NoSuchElementException("Trip not found with id: " + id));

        existingTrip.setTripName(updatedTrip.getTripName());
        existingTrip.setDestination(updatedTrip.getDestination());
        existingTrip.setStartDate(updatedTrip.getStartDate());
        existingTrip.setEndDate(updatedTrip.getEndDate());
        existingTrip.setBudget(updatedTrip.getBudget());
        existingTrip.setDescription(updatedTrip.getDescription());

        return tripRepository.save(existingTrip);
    }

    public Trip setFavorite(Long id, boolean favorite) {
        Trip trip = tripRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Trip not found with id: " + id));
        trip.setFavorite(favorite);
        return tripRepository.save(trip);
    }

    @Transactional
    public void deleteTrip(Long id) {
        if (!tripRepository.existsById(id)) {
            throw new NoSuchElementException("Trip not found with id: " + id);
        }
        // children first, otherwise the foreign keys block the delete
        itineraryItemRepository.deleteByTripId(id);
        expenseRepository.deleteByTripId(id);
        packingItemRepository.deleteByTripId(id);
        dayOutfitRepository.deleteByTripId(id);
        tripRepository.deleteById(id);
    }

    private void validateDates(Trip trip) {
        if (trip.getStartDate() != null && trip.getEndDate() != null
                && trip.getEndDate().isBefore(trip.getStartDate())) {
            throw new IllegalArgumentException("End date cannot be before the start date");
        }
    }
}
