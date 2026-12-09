package com.triptales.controller;

import java.util.List;
import java.util.NoSuchElementException;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.triptales.entity.Trip;
import com.triptales.service.TripService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/trips")
public class TripController {

    public record FavoriteRequest(Boolean favorite) {
    }

    private final TripService tripService;

    public TripController(TripService tripService) {
        this.tripService = tripService;
    }

    @PostMapping
    public ResponseEntity<Trip> createTrip(@Valid @RequestBody Trip trip) {
        return ResponseEntity.status(HttpStatus.CREATED).body(tripService.createTrip(trip));
    }

    /** GET /api/trips?search=goa&status=Upcoming&sort=start */
    @GetMapping
    public ResponseEntity<List<Trip>> getTrips(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false, defaultValue = "false") boolean favorite
    ) {
        return ResponseEntity.ok(tripService.getTrips(search, status, sort, favorite));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Trip> getTripById(@PathVariable Long id) {
        return ResponseEntity.ok(
                tripService.getTripById(id)
                        .orElseThrow(() -> new NoSuchElementException("Trip not found with id: " + id)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Trip> updateTrip(@PathVariable Long id, @Valid @RequestBody Trip trip) {
        return ResponseEntity.ok(tripService.updateTrip(id, trip));
    }

    /** PATCH {"favorite": true} hearts / un-hearts a trip. */
    @PatchMapping("/{id}/favorite")
    public ResponseEntity<Trip> setFavorite(@PathVariable Long id, @RequestBody FavoriteRequest request) {
        return ResponseEntity.ok(tripService.setFavorite(id, Boolean.TRUE.equals(request.favorite())));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTrip(@PathVariable Long id) {
        tripService.deleteTrip(id);
        return ResponseEntity.noContent().build();
    }
}
