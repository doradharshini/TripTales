package com.triptales.service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

import org.springframework.stereotype.Service;

import com.triptales.dto.TimelineEvent;
import com.triptales.entity.ItineraryItem;
import com.triptales.entity.JournalEntry;
import com.triptales.entity.Memory;
import com.triptales.repository.ItineraryItemRepository;
import com.triptales.repository.JournalEntryRepository;
import com.triptales.repository.MemoryRepository;

@Service
public class TimelineService {

    private final ItineraryItemRepository itineraryItemRepository;
    private final JournalEntryRepository journalEntryRepository;
    private final MemoryRepository memoryRepository;

    public TimelineService(
            ItineraryItemRepository itineraryItemRepository,
            JournalEntryRepository journalEntryRepository,
            MemoryRepository memoryRepository
    ) {
        this.itineraryItemRepository = itineraryItemRepository;
        this.journalEntryRepository = journalEntryRepository;
        this.memoryRepository = memoryRepository;
    }

    /** Filters: type (itinerary/journal/memory), free-text search, and an inclusive from/to date (yyyy-MM-dd). */
    public List<TimelineEvent> getEvents(String type, String search, String from, String to) {
        List<TimelineEvent> events = new ArrayList<>();

        for (ItineraryItem item : itineraryItemRepository.findAll()) {
            events.add(new TimelineEvent(
                    item.getId(),
                    item.getTrip().getStartDate()
                        .plusDays(item.getDayNumber() - 1L)
                        .toString(),
                    item.getStartTime() == null ? "00:00" : item.getStartTime(),
                    "itinerary",
                    "🗺️",
                    item.getTitle(),
                    item.getDescription(),
                    null
            ));
        }

        for (JournalEntry entry : journalEntryRepository.findAll()) {
            events.add(new TimelineEvent(
                    entry.getId(),
                    entry.getDate().toString(),
                    "12:00",
                    "journal",
                    "📝",
                    entry.getTitle(),
                    entry.getDescription(),
                    null
            ));
        }

        for (Memory memory : memoryRepository.findAll()) {
            events.add(new TimelineEvent(
                    memory.getId(),
                    memory.getDate().toString(),
                    "12:00",
                    "memory",
                    "📸",
                    memory.getTitle(),
                    memory.getDescription(),
                    null
            ));
        }

        String query = search == null ? "" : search.trim().toLowerCase();
        boolean filterType = type != null && !type.isBlank() && !type.equalsIgnoreCase("all");
        String fromDate = from == null ? "" : from;
        String toDate = to == null ? "" : to;

        return events.stream()
                .filter(e -> !filterType || e.getType().equalsIgnoreCase(type))
                .filter(e -> fromDate.isEmpty() || e.getDate().compareTo(fromDate) >= 0)
                .filter(e -> toDate.isEmpty() || e.getDate().compareTo(toDate) <= 0)
                .filter(e -> query.isEmpty()
                        || ((e.getTitle() == null ? "" : e.getTitle()) + " "
                        + (e.getDescription() == null ? "" : e.getDescription()))
                        .toLowerCase().contains(query))
                .sorted(Comparator.comparing(TimelineEvent::getDate)
                        .thenComparing(TimelineEvent::getTime))
                .toList();
    }

    public void deleteEvent(String type, Long id) {
        switch (type) {
            case "itinerary" -> deleteIfPresent(itineraryItemRepository, id);
            case "journal" -> deleteIfPresent(journalEntryRepository, id);
            case "memory" -> deleteIfPresent(memoryRepository, id);
            default -> throw new IllegalArgumentException(
                    "Unsupported timeline event type: " + type
            );
        }
    }

    private void deleteIfPresent(org.springframework.data.jpa.repository.JpaRepository<?, Long> repository, Long id) {
        if (!repository.existsById(id)) {
            throw new java.util.NoSuchElementException("Timeline event not found with id: " + id);
        }
        repository.deleteById(id);
    }
}
