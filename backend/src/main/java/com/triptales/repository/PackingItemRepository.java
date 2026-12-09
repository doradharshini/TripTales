package com.triptales.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.triptales.entity.PackingItem;

public interface PackingItemRepository extends JpaRepository<PackingItem, Long> {

    List<PackingItem> findByTripIdOrderByIdAsc(Long tripId);

    void deleteByTripId(Long tripId);
}
