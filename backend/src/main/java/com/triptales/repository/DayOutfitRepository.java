package com.triptales.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.triptales.entity.DayOutfit;

public interface DayOutfitRepository extends JpaRepository<DayOutfit, Long> {

    List<DayOutfit> findByTripIdOrderByDayNumberAsc(Long tripId);

    Optional<DayOutfit> findByTripIdAndDayNumber(Long tripId, Integer dayNumber);

    void deleteByTripId(Long tripId);
}
