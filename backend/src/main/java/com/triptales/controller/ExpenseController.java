package com.triptales.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.triptales.entity.Expense;
import com.triptales.service.ExpenseService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/trips/{tripId}/expenses")
public class ExpenseController {

    private final ExpenseService expenseService;

    public ExpenseController(ExpenseService expenseService) {
        this.expenseService = expenseService;
    }

    @GetMapping
    public ResponseEntity<List<Expense>> getExpenses(@PathVariable Long tripId) {
        return ResponseEntity.ok(expenseService.getExpenses(tripId));
    }

    @PostMapping
    public ResponseEntity<Expense> createExpense(
            @PathVariable Long tripId,
            @Valid @RequestBody Expense expense
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(expenseService.createExpense(tripId, expense));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteExpense(@PathVariable Long tripId, @PathVariable Long id) {
        expenseService.deleteExpense(tripId, id);
        return ResponseEntity.noContent().build();
    }
}
