package com.triptales.service;

import java.time.LocalDate;
import java.util.List;
import java.util.NoSuchElementException;

import org.springframework.stereotype.Service;

import com.triptales.entity.Expense;
import com.triptales.entity.Trip;
import com.triptales.repository.ExpenseRepository;
import com.triptales.repository.TripRepository;

@Service
public class ExpenseService {

    private final ExpenseRepository expenseRepository;
    private final TripRepository tripRepository;

    public ExpenseService(ExpenseRepository expenseRepository, TripRepository tripRepository) {
        this.expenseRepository = expenseRepository;
        this.tripRepository = tripRepository;
    }

    public List<Expense> getExpenses(Long tripId) {
        requireTrip(tripId);
        return expenseRepository.findByTripIdOrderByDateDescIdDesc(tripId);
    }

    public Expense createExpense(Long tripId, Expense expense) {
        Trip trip = requireTrip(tripId);
        expense.setId(null);
        expense.setTrip(trip);
        if (expense.getDate() == null) {
            expense.setDate(LocalDate.now());
        }
        return expenseRepository.save(expense);
    }

    public void deleteExpense(Long tripId, Long id) {
        Expense expense = expenseRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Expense not found with id: " + id));
        if (!expense.getTrip().getId().equals(tripId)) {
            throw new NoSuchElementException("Expense not found with id: " + id);
        }
        expenseRepository.delete(expense);
    }

    private Trip requireTrip(Long tripId) {
        return tripRepository.findById(tripId)
                .orElseThrow(() -> new NoSuchElementException("Trip not found with id: " + tripId));
    }
}
