package com.triptales.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.NoSuchElementException;

import org.springframework.stereotype.Service;

import com.triptales.entity.JournalEntry;
import com.triptales.repository.JournalEntryRepository;

@Service
public class JournalEntryService {

    private final JournalEntryRepository journalEntryRepository;

    public JournalEntryService(JournalEntryRepository journalEntryRepository) {
        this.journalEntryRepository = journalEntryRepository;
    }

    /** @param search matches title, location or story; @param mood exact mood text (blank = all) */
    public List<JournalEntry> getEntries(String search, String mood) {
        String query = search == null ? "" : search.trim().toLowerCase();
        boolean filterMood = mood != null && !mood.isBlank() && !mood.equalsIgnoreCase("all");

        return journalEntryRepository.findAllByOrderByDateDescCreatedAtDesc().stream()
                .filter(e -> !filterMood || mood.equals(e.getMood()))
                .filter(e -> query.isEmpty()
                        || (e.getTitle() + " " + e.getLocation() + " " + e.getDescription())
                        .toLowerCase().contains(query))
                .toList();
    }

    public JournalEntry createEntry(JournalEntry entry) {
        entry.setId(null);
        entry.setCreatedAt(LocalDateTime.now());
        return journalEntryRepository.save(entry);
    }

    public void deleteEntry(Long id) {
        if (!journalEntryRepository.existsById(id)) {
            throw new NoSuchElementException("Journal entry not found with id: " + id);
        }
        journalEntryRepository.deleteById(id);
    }
}
