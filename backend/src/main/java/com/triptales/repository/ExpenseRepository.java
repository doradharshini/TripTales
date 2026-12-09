package com.triptales.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.triptales.entity.Expense;

public interface ExpenseRepository extends JpaRepository<Expense, Long> {

    List<Expense> findByTripIdOrderByDateDescIdDesc(Long tripId);

    void deleteByTripId(Long tripId);
}
